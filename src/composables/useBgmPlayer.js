import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { BGM_TRACKS } from '../data/bgmTracks'

/**
 * Dual-mode Persona 5 BGM player composable:
 * 1. Plays local user-selected audio files (object URLs) or MP3 files in /public/audio/ when available.
 * 2. Falls back to a built-in Web Audio API acid-jazz synth loop when no MP3 is present.
 */
export function useBgmPlayer() {
  const currentIndex = ref(0)
  const isPlaying = ref(false)
  const volume = ref(0.45)
  const isMuted = ref(false)
  const playbackMode = ref('synth') // 'local' | 'mp3' | 'synth'
  const customFiles = ref({}) // { [trackId]: { url, name } }
  const serverAudioMap = ref({}) // { [trackId]: boolean }

  const currentTrack = computed(() => BGM_TRACKS[currentIndex.value] ?? BGM_TRACKS[0])

  const effectiveVolume = computed(() => (isMuted.value ? 0 : volume.value))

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
  const audioAvailabilityCache = new Map()

  function getAudioElement() {
    if (!audioEl && typeof Audio !== 'undefined') {
      audioEl = new Audio()
      audioEl.loop = true
      audioEl.preload = 'none'
    }
    return audioEl
  }

  function stopAudioElement() {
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

  async function startTrackPlayback(track) {
    const token = ++playGeneration
    const custom = customFiles.value[track.id]

    if (custom?.url) {
      stopSynth()
      const el = getAudioElement()
      if (!el || token !== playGeneration) return
      el.src = custom.url
      el.volume = effectiveVolume.value
      try {
        await el.play()
        if (token !== playGeneration) return
        playbackMode.value = 'local'
        return
      } catch {
        if (token !== playGeneration) return
      }
    }

    const serverOk = await hasServerAudio(track.audioUrl)
    if (token !== playGeneration || !isPlaying.value) return

    if (serverOk) {
      stopSynth()
      const el = getAudioElement()
      if (!el) return
      el.src = track.audioUrl
      el.volume = effectiveVolume.value
      try {
        await el.play()
        if (token !== playGeneration) return
        playbackMode.value = 'mp3'
        return
      } catch {
        if (token !== playGeneration) return
      }
    }

    startSynth(track)
  }

  async function play() {
    isPlaying.value = true
    await startTrackPlayback(currentTrack.value)
  }

  function pause() {
    playGeneration++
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

  watch(effectiveVolume, (val) => {
    if (audioEl) {
      audioEl.volume = val
    }
    if (masterGain && audioCtx && isPlaying.value && playbackMode.value === 'synth') {
      masterGain.gain.setTargetAtTime(val * 0.32, audioCtx.currentTime, 0.04)
    }
  })

  onMounted(async () => {
    const entries = await Promise.all(
      BGM_TRACKS.map(async (track) => [track.id, await hasServerAudio(track.audioUrl)])
    )
    serverAudioMap.value = Object.fromEntries(entries)
    if (!isPlaying.value && !customFiles.value[currentTrack.value.id]) {
      playbackMode.value = serverAudioMap.value[currentTrack.value.id] ? 'mp3' : 'synth'
    }
  })

  onUnmounted(() => {
    playGeneration++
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
