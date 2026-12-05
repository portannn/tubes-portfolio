import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { BGM_TARGET_LUFS, BGM_TRACKS, DEFAULT_TRACK_ID, UNMEASURED_LUFS } from '../data/bgmTracks'

// music fades in over this long instead of starting at full level
const FADE_IN_MS = 2500

/**
 * Dual-mode Persona 5 BGM player composable:
 * 1. Plays local user-selected audio files (object URLs) or MP3 files in /public/audio/ when available.
 * 2. Falls back to a built-in Web Audio API acid-jazz synth loop when no MP3 is present.
 */
export function useBgmPlayer() {
  const currentIndex = ref(Math.max(0, BGM_TRACKS.findIndex((track) => track.id === DEFAULT_TRACK_ID)))
  const isPlaying = ref(false)
  const volume = ref(0.35)
  const isMuted = ref(false)
  const playbackMode = ref('synth') // 'local' | 'mp3' | 'synth'
  const customFiles = ref({}) // { [trackId]: { url, name } }
  const serverAudioMap = ref({}) // { [trackId]: boolean }

  const currentTrack = computed(() => BGM_TRACKS[currentIndex.value] ?? BGM_TRACKS[0])

  const effectiveVolume = computed(() => (isMuted.value ? 0 : volume.value))

  // the slider times the gain that brings the file to BGM_TARGET_LUFS (see bgmTracks.js)
  function outputVolume(track = currentTrack.value) {
    const loudness = customFiles.value[track?.id] ? UNMEASURED_LUFS : track?.loudness ?? UNMEASURED_LUFS
    const gain = Math.min(1, 10 ** ((BGM_TARGET_LUFS - loudness) / 20))
    return effectiveVolume.value * gain
  }

  const activeSourceLabel = computed(() => {
    if (playbackMode.value === 'local') return 'LOCAL'
    if (playbackMode.value === 'mp3') return 'MP3'
    return 'SYNTH'
  })

  let audioEl = null
  let audioCtx = null
  let masterGain = null
  let synthTimer = null
  let synthStep = 0
  let noiseBuffer = null
  let playGeneration = 0
  let pendingAutoUnlock = true
  let unlockListenersAttached = false
  const audioAvailabilityCache = new Map()
  let fadeTimer = null

  function cancelFade() {
    if (fadeTimer !== null) {
      clearInterval(fadeTimer)
      fadeTimer = null
    }
  }

  // call before el.play(): playback starts silent and fadeIn() raises it once it is running
  function muteForFadeIn(el) {
    cancelFade()
    el.volume = 0
  }

  // ramps from silence to outputVolume(); reads it every step, so slider moves during the fade count
  function fadeIn() {
    const el = audioEl
    if (!el) return
    cancelFade()
    const start = performance.now()
    fadeTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / FADE_IN_MS)
      el.volume = outputVolume() * t * t
      if (t >= 1) cancelFade()
    }, 40)
  }

  function getAudioElement() {
    if (!audioEl && typeof Audio !== 'undefined') {
      audioEl = new Audio()
      audioEl.loop = true
      audioEl.preload = 'auto'
    }
    return audioEl
  }

  function stopAudioElement() {
    cancelFade()
    if (!audioEl) return
    audioEl.pause()
    audioEl.removeAttribute('src')
    audioEl.load()
  }

  function stopSynth() {
    if (synthTimer !== null) {
      clearInterval(synthTimer)
      synthTimer = null
    }
    if (masterGain && audioCtx) {
      const now = audioCtx.currentTime
      masterGain.gain.cancelScheduledValues(now)
      masterGain.gain.setTargetAtTime(0.0001, now, 0.04)
    }
  }

  function ensureAudioContext() {
    if (typeof window === 'undefined') return null
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return null
    if (!audioCtx) {
      audioCtx = new Ctx()
      masterGain = audioCtx.createGain()
      masterGain.gain.value = effectiveVolume.value * 0.32
      masterGain.connect(audioCtx.destination)

      // Pre-build short white-noise buffer for brushed hi-hat groove
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.08)
      noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate)
      const data = noiseBuffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
    return audioCtx
  }

  function triggerNote(ctx, freq, startTime, duration, wave, gainPeak, filterHz = 1800) {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const env = ctx.createGain()

    osc.type = wave
    osc.frequency.setValueAtTime(freq, startTime)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(filterHz, startTime)

    env.gain.setValueAtTime(0.0001, startTime)
    env.gain.linearRampToValueAtTime(gainPeak, startTime + 0.025)
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    osc.connect(filter)
    filter.connect(env)
    env.connect(masterGain)

    osc.start(startTime)
    osc.stop(startTime + duration + 0.03)
  }

  function triggerHiHat(ctx, startTime, accent = false) {
    if (!noiseBuffer) return
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer

    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.setValueAtTime(6500, startTime)

    const env = ctx.createGain()
    const peak = accent ? 0.075 : 0.035
    env.gain.setValueAtTime(peak, startTime)
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.045)

    src.connect(hp)
    hp.connect(env)
    env.connect(masterGain)

    src.start(startTime)
    src.stop(startTime + 0.06)
  }

  function startSynth(track) {
    stopAudioElement()
    const ctx = ensureAudioContext()
    if (!ctx || !masterGain) return

    stopSynth()
    const now = ctx.currentTime
    masterGain.gain.cancelScheduledValues(now)
    masterGain.gain.setTargetAtTime(effectiveVolume.value * 0.32, now, 0.05)

    const synth = track.synth
    const eighthMs = (60 / track.bpm / 2) * 1000
    synthStep = 0

    const tick = () => {
      if (!isPlaying.value || !audioCtx || !masterGain) return
      const t = audioCtx.currentTime + 0.02
      const barIdx = Math.floor(synthStep / 8) % synth.chords.length
      const stepInBar = synthStep % 8

      // Soft electric-piano chord stab on beat 1 and syncopated beat 2-and
      if (stepInBar === 0 || stepInBar === 3) {
        const chord = synth.chords[barIdx]
        const dur = stepInBar === 0 ? (eighthMs * 2.6) / 1000 : (eighthMs * 3.8) / 1000
        for (const freq of chord) {
          triggerNote(audioCtx, freq, t, dur, synth.padWave, 0.07, 1300)
        }
      }

      // Walking acid-jazz bassline on beats 1, 2, 3, 4-and
      if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 7) {
        const root = synth.bass[barIdx]
        const bassFreq = stepInBar === 4 ? root * 1.498 : stepInBar === 7 ? root * 1.122 : root
        triggerNote(audioCtx, bassFreq, t, (eighthMs * 1.7) / 1000, 'triangle', 0.22, 520)
      }

      // Expressive lead melody phrase on alternating steps
      if (stepInBar % 2 === 0 || stepInBar === 5) {
        const note = synth.melody[(barIdx * 2 + stepInBar) % synth.melody.length]
        triggerNote(audioCtx, note, t, (eighthMs * 1.8) / 1000, synth.leadWave, 0.065, 1900)
      }

      // Brushed jazz hi-hat pulse
      triggerHiHat(audioCtx, t, stepInBar % 2 === 1)

      synthStep++
    }

    tick()
    synthTimer = setInterval(tick, eighthMs)
    playbackMode.value = 'synth'
  }

  async function hasServerAudio(url) {
    if (!url) return false
    if (audioAvailabilityCache.has(url)) return audioAvailabilityCache.get(url)
    try {
      const res = await fetch(url, { method: 'HEAD' })
      const contentType = res.headers.get('content-type') || ''
      const available = res.ok && contentType.startsWith('audio/')
      audioAvailabilityCache.set(url, available)
      return available
    } catch {
      audioAvailabilityCache.set(url, false)
      return false
    }
  }

  function removeUnlockListeners() {
    if (!unlockListenersAttached || typeof window === 'undefined') return
    unlockListenersAttached = false
    window.removeEventListener('pointerdown', handleFirstGesture, true)
    window.removeEventListener('keydown', handleFirstGesture, true)
    window.removeEventListener('touchstart', handleFirstGesture, true)
  }

  function handleFirstGesture() {
    if (!pendingAutoUnlock) {
      removeUnlockListeners()
      return
    }
    const track = currentTrack.value
    const el = getAudioElement()
    if (!el || !track?.audioUrl) return

    // Synchronously start playback inside the user gesture so browser autoplay policy unlocks immediately
    if (!el.src || !el.src.endsWith(track.audioUrl)) {
      el.src = track.audioUrl
    }
    el.loop = true
    muteForFadeIn(el)
    const p = el.play()
    if (p && typeof p.then === 'function') {
      p.then(() => {
        fadeIn()
        pendingAutoUnlock = false
        isPlaying.value = true
        playbackMode.value = customFiles.value[track.id] ? 'local' : 'mp3'
        removeUnlockListeners()
      }).catch(() => {
        // Keep listener armed until a trusted interaction succeeds
      })
    } else {
      fadeIn()
      pendingAutoUnlock = false
      isPlaying.value = true
      playbackMode.value = 'mp3'
      removeUnlockListeners()
    }
  }

  function attachUnlockListeners() {
    if (unlockListenersAttached || typeof window === 'undefined') return
    unlockListenersAttached = true
    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true })
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true })
    window.addEventListener('touchstart', handleFirstGesture, { capture: true, passive: true })
  }

  async function startTrackPlayback(track, { isAuto = false } = {}) {
    const token = ++playGeneration
    const custom = customFiles.value[track.id]

    if (custom?.url) {
      stopSynth()
      const el = getAudioElement()
      if (!el || token !== playGeneration) return
      if (el.src !== custom.url) {
        el.src = custom.url
      }
      el.loop = true
      muteForFadeIn(el)
      try {
        await el.play()
        if (token !== playGeneration) return
        fadeIn()
        pendingAutoUnlock = false
        removeUnlockListeners()
        playbackMode.value = 'local'
        return
      } catch {
        if (token !== playGeneration) return
      }
    }

    const serverOk = await hasServerAudio(track.audioUrl)
    if (token !== playGeneration) return

    if (serverOk) {
      stopSynth()
      const el = getAudioElement()
      if (!el) return
      if (!el.src || !el.src.endsWith(track.audioUrl)) {
        el.src = track.audioUrl
      }
      el.loop = true
      muteForFadeIn(el)
      playbackMode.value = 'mp3'
      if (!isPlaying.value && !isAuto) return
      try {
        await el.play()
        if (token !== playGeneration) return
        fadeIn()
        pendingAutoUnlock = false
        isPlaying.value = true
        removeUnlockListeners()
        return
      } catch {
        if (token !== playGeneration) return
        // Browser blocked unmuted autoplay before first gesture — wait cleanly to unlock real MP3 (do NOT fall back to synth!)
        isPlaying.value = false
        if (isAuto) {
          pendingAutoUnlock = true
          attachUnlockListeners()
        }
        return
      }
    }

    if (!isPlaying.value) return
    startSynth(track)
  }

  async function play() {
    pendingAutoUnlock = false
    removeUnlockListeners()
    isPlaying.value = true
    await startTrackPlayback(currentTrack.value)
  }

  function pause() {
    playGeneration++
    pendingAutoUnlock = false
    removeUnlockListeners()
    isPlaying.value = false
    stopAudioElement()
    stopSynth()
  }

  function togglePlay() {
    if (isPlaying.value) {
      pause()
    } else {
      play()
    }
  }

  async function selectTrack(index, autoPlay = true) {
    const safeIdx = ((index % BGM_TRACKS.length) + BGM_TRACKS.length) % BGM_TRACKS.length
    currentIndex.value = safeIdx
    if (autoPlay) {
      await play()
    } else if (isPlaying.value) {
      await startTrackPlayback(BGM_TRACKS[safeIdx])
    } else {
      const t = BGM_TRACKS[safeIdx]
      if (customFiles.value[t.id]) {
        playbackMode.value = 'local'
      } else {
        playbackMode.value = (await hasServerAudio(t.audioUrl)) ? 'mp3' : 'synth'
      }
    }
  }

  function nextTrack() {
    selectTrack(currentIndex.value + 1, isPlaying.value)
  }

  function prevTrack() {
    selectTrack(currentIndex.value - 1, isPlaying.value)
  }

  function toggleMute() {
    isMuted.value = !isMuted.value
  }

  async function attachLocalFile(file) {
    if (!file) return
    const track = currentTrack.value
    const prev = customFiles.value[track.id]
    if (prev?.url) {
      URL.revokeObjectURL(prev.url)
    }
    const url = URL.createObjectURL(file)
    customFiles.value = {
      ...customFiles.value,
      [track.id]: { url, name: file.name },
    }
    await play()
  }

  watch([effectiveVolume, currentTrack, customFiles], () => {
    // while fading in, the fade picks up the new level by itself
    if (audioEl && fadeTimer === null && !audioEl.paused) {
      audioEl.volume = outputVolume()
    }
    const val = effectiveVolume.value
    if (masterGain && audioCtx && isPlaying.value && playbackMode.value === 'synth') {
      masterGain.gain.setTargetAtTime(val * 0.32, audioCtx.currentTime, 0.04)
    }
  })

  onMounted(async () => {
    // Immediately attempt auto-start of the default track (DEFAULT_TRACK_ID) right from the Intro!
    // Attach gesture unlock right away so even a click during HEAD check starts the MP3 instantly.
    attachUnlockListeners()
    const entries = await Promise.all(
      BGM_TRACKS.map(async (track) => [track.id, await hasServerAudio(track.audioUrl)])
    )
    serverAudioMap.value = Object.fromEntries(entries)
    if (pendingAutoUnlock && !isPlaying.value) {
      await startTrackPlayback(currentTrack.value, { isAuto: true })
    }
  })

  onUnmounted(() => {
    playGeneration++
    pendingAutoUnlock = false
    removeUnlockListeners()
    stopAudioElement()
    stopSynth()
    if (audioCtx) {
      audioCtx.close().catch(() => {})
      audioCtx = null
    }
    for (const item of Object.values(customFiles.value)) {
      if (item?.url) URL.revokeObjectURL(item.url)
    }
  })

  return {
    tracks: BGM_TRACKS,
    currentIndex,
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    effectiveVolume,
    playbackMode,
    activeSourceLabel,
    customFiles,
    serverAudioMap,
    play,
    pause,
    togglePlay,
    selectTrack,
    nextTrack,
    prevTrack,
    toggleMute,
    attachLocalFile,
  }
}
