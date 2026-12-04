import { readonly, ref } from 'vue'
import { prewarmElementalFoley } from '../utils/elementalFoley'
import {
  playBack,
  playConfirm,
  playElementBlackFire,
  playElementDarkLight,
  playElementLightning,
  playElementWater,
  playFlip,
  playHover,
  playReveal,
  playStart,
  playTab,
} from '../utils/sfxSounds'

/**
 * UI sound effects, shared by the whole app (module-level state).
 *
 * The effects are synthesised in utils/sfxSounds.js, so no files are needed. To use your own
 * sound instead, put `<name>.mp3` in public/audio/sfx/ (names = the keys of SOUNDS below).
 *
 * Browsers only allow audio after a click, tap or key press, so nothing is heard before the
 * visitor's first one (hovering alone does not count).
 */

const STORAGE_KEY = 'tubes-portfolio:sfx'
const FILE_VOLUME = 0.35 // custom MP3s only; the synth sounds set their own levels
const HOVER_GAP_MS = 60
// a sound that had to wait this long for the audio engine is stale and gets dropped
const MAX_DELAY_MS = 250

const SOUNDS = {
  hover: playHover, // pointer moves onto a button
  reveal: playReveal, // a mystery shard / column opens on the welcome screen
  start: playStart, // leave the welcome screen
  flip: playFlip, // a character card is picked (impact lands with its 230 ms burst)
  confirm: playConfirm, // open a portfolio or a detail page
  tab: playTab, // move between sections, members or detail pages
  back: playBack, // go back / flip a card back
  'element-black-fire': playElementBlackFire,
  'element-lightning': playElementLightning,
  'element-dark-light': playElementDarkLight,
  'element-water': playElementWater,
}

let ctx = null
let lastHoverAt = 0
const customBuffers = new Map()

function readEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off'
  } catch {
    return true // storage blocked: default to on
  }
}

const enabled = ref(readEnabled())

// ---- engine -------------------------------------------------------------------------

/** Replace synth sounds with files from public/audio/sfx/ where they exist. */
async function loadCustomSounds() {
  await Promise.all(
    Object.keys(SOUNDS).map(async (name) => {
      try {
        const res = await fetch(`/audio/sfx/${name}.mp3`)
        // a missing file can come back as the HTML page, so check the type too
        if (!res.ok || !(res.headers.get('content-type') || '').startsWith('audio/')) return
        customBuffers.set(name, await ctx.decodeAudioData(await res.arrayBuffer()))
      } catch {
        // unreadable file: keep the synth sound
      }
    })
  )
}

/** Creates / resumes the audio engine. Only does anything once the browser allows audio. */
function unlock() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return

  if (!ctx) {
    ctx = new Ctx()
    loadCustomSounds()
    prewarmElementalFoley(ctx)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
}

function render(name) {
  const buffer = customBuffers.get(name)
  if (buffer) {
    const src = ctx.createBufferSource()
    const gain = ctx.createGain()
    src.buffer = buffer
    gain.gain.value = FILE_VOLUME
    src.connect(gain)
    gain.connect(ctx.destination)
    src.start()
    return
  }
  SOUNDS[name]?.(ctx)
}

export function playSfx(name) {
  if (!enabled.value || !ctx) return

  if (name === 'hover') {
    const now = performance.now()
    if (now - lastHoverAt < HOVER_GAP_MS) return
    lastHoverAt = now
  }

  if (ctx.state === 'running') {
    render(name)
    return
  }
  const asked = performance.now()
  ctx
    .resume()
    .then(() => {
      if (performance.now() - asked < MAX_DELAY_MS) render(name)
    })
    .catch(() => {})
}

function setEnabled(value) {
  enabled.value = value
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off')
  } catch {
    // storage blocked: the choice lasts until reload
  }
}

// ---- global listeners ---------------------------------------------------------------

// One listener gives every button and link the hover tick. Elements with their own sound
// (the welcome shards and columns) opt out with data-sfx-hover="off".
function onPointerOver(event) {
  if (event.pointerType !== 'mouse') return
  const el = event.target.closest?.('button, a[href]')
  if (!el || el.disabled || el.dataset.sfxHover === 'off') return
  if (el.contains(event.relatedTarget)) return // moving around inside the same button
  playSfx('hover')
}

// touch only counts as a user gesture on pointerup, mouse and keyboard on the way down
const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'keydown']

/** Call once from the root component. Returns a function that removes the listeners. */
export function installSfx() {
  UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, true))
  document.addEventListener('pointerover', onPointerOver)
  return () => {
    UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true))
    document.removeEventListener('pointerover', onPointerOver)
  }
}

export function useSfx() {
  return { enabled: readonly(enabled), setEnabled, play: playSfx }
}
