<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  src: {
    type: String,
    default: '/intro.mp4',
  },
})

const emit = defineEmits(['done'])

/**
 * Fullscreen Persona 5-styled 2.5D MMV Manga-Comic Intro Cutscene.
 * - If a real MP4 exists at `public/intro.mp4`, plays it fullscreen (`autoplay muted playsinline`).
 * - Otherwise preloads all 8 16:9 cel-shaded comic illustrations and plays a 60fps 2.5D MMV cutscene:
 *     * Independent per-scene 3D GPU cameras (zero teleport/snap on outgoing scenes!)
 *     * Sleek jet-black Persona 5 diagonal manga slash transitions locked to exact mask seams
 *     * Bold comic English onomatopoeia SFX (`AAAHHH!!`, `BUMMM!!`, `FWOOSH!!`, etc.)
 *     * Clean foreground Canvas VFX & stereo physical-modeling foley
 *     * Zero cropped characters on desktop, laptop, and mobile screens
 */
const mode = ref('loading') // 'loading' | 'video' | 'comic'
const videoRef = ref(null)
const stageRef = ref(null)
const canvasRef = ref(null)

// Per-scene independent DOM layer & 3D camera refs (zero cross-scene jump!)
const layerRefs = {}
const camRefs = {}
const setLayerRef = (id) => (el) => {
  if (el) layerRefs[id] = el
  else delete layerRefs[id]
}
const setCamRef = (id) => (el) => {
  if (el) camRefs[id] = el
  else delete camRefs[id]
}

// Pure GPU transition refs (animated directly at 60fps, zero VDOM churn)
const blackSlashRef = ref(null)
const bloomFlashRef = ref(null)

const leaving = ref(false)
const elapsedMs = ref(0)

const TOTAL_MS = 15600
const FADE_OUT_MS = 620

const SCENE_ASSETS = [
  '/intro/scene-1-boss.jpg',
  '/intro/scene-1b-descent.jpg?v=3',
  '/intro/scene-2-dio.jpg',
  '/intro/scene-3-fahmi.jpg',
  '/intro/scene-4-seto.jpg',
  '/intro/scene-5-triztan.jpg',
  '/intro/scene-5b-boom.jpg',
  '/intro/scene-6-group.jpg?v=7',
]

// Exact timeline acts (ms)
const ACTS = [
  { id: 'boss', start: 0, end: 1700 },
  { id: 'descent', start: 1700, end: 3550 },
  { id: 'dio', start: 3550, end: 5200 },
  { id: 'fahmi', start: 5200, end: 6850 },
  { id: 'seto', start: 6850, end: 8500 },
  { id: 'triztan', start: 8500, end: 10150 },
  { id: 'clash', start: 10150, end: 11000 },
  { id: 'boom', start: 11000, end: 12600 },
  { id: 'group', start: 12600, end: TOTAL_MS },
]

// Sleek jet-black diagonal slash wipe configs — mathematically locked to exact mask seams
const WIPE_CONFIG = {
  descent: { angle: 200, duration: 540, feather: 1.2, maxScaleY: 1.55, cinematic: true },
  dio: { angle: 106, duration: 280, feather: 1.0, maxScaleY: 0.72, cinematic: false },
  fahmi: { angle: 186, duration: 270, feather: 1.0, maxScaleY: 0.72, cinematic: false },
  seto: { angle: 286, duration: 280, feather: 1.0, maxScaleY: 0.72, cinematic: false },
  triztan: { angle: 104, duration: 280, feather: 1.0, maxScaleY: 0.72, cinematic: false },
}

let rafId = 0
let startTime = 0
let doneTimer = null

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)))
const easeInOutExpo = (t) => {
  const u = clamp01(t)
  if (u === 0 || u === 1) return u
  return u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2
}
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3)
const easeInOutCubic = (t) => {
  const u = clamp01(t)
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
}
const lerp = (a, b, t) => a + (b - a) * t

const currentActIndex = computed(() => {
  const t = elapsedMs.value
  for (let i = ACTS.length - 1; i >= 0; i--) {
    if (t >= ACTS[i].start) return i
  }
  return 0
})

const currentAct = computed(() => ACTS[currentActIndex.value])
const currentScene = computed(() => currentAct.value.id)
const prevScene = computed(() =>
  currentActIndex.value > 0 ? ACTS[currentActIndex.value - 1].id : null
)

// How many panels of the 4-strip manga spread have slammed in during the 'clash' act
const clashStage = computed(() => {
  if (currentScene.value !== 'clash') return 0
  const localMs = elapsedMs.value - 10150
  if (localMs >= 285) return 4
  if (localMs >= 190) return 3
  if (localMs >= 95) return 2
  return 1
})

const activeMeta = computed(() => {
  const t = elapsedMs.value
  switch (currentScene.value) {
    case 'boss':
      if (t >= 1560) return null
      return {
        accent: '#e60012',
        accent2: '#ff7b82',
        sfx: 'AAAHHH!!',
        sfxPos: 'topleft',
        style: 'scream',
        burst: true,
      }
    case 'descent':
      if (t < 1940 || t >= 3430) return null
      return {
        accent: '#facc15',
        accent2: '#ff3b30',
        sfx: 'BUMMM!!',
        sfxPos: 'right',
        style: 'impact',
        burst: false,
      }
    case 'dio':
      if (t < 3620 || t >= 5080) return null
      return {
        accent: '#e60012',
        accent2: '#ff8a00',
        sfx: 'FWOOSH!!',
        sfxPos: 'right',
        style: 'flame',
        burst: false,
      }
    case 'fahmi':
      if (t < 5270 || t >= 6730) return null
      return {
        accent: '#facc15',
        accent2: '#fff7ad',
        sfx: 'KRAKOOM!!',
        sfxPos: 'left',
        style: 'electric',
        burst: false,
      }
    case 'seto':
      if (t < 6920 || t >= 8380) return null
      return {
        accent: '#38bdf8',
        accent2: '#bae6fd',
        sfx: 'SPLASH!!',
        sfxPos: 'left',
        style: 'wave',
        burst: false,
      }
    case 'triztan':
      if (t < 8570 || t >= 10030) return null
      return {
        accent: '#88205c',
        accent2: '#e879f9',
        sfx: 'SHATTER!!',
        sfxPos: 'right',
        style: 'shatter',
        burst: false,
      }
    case 'clash':
      return null
    case 'boom':
      if (t < 11060 || t >= 12440) return null
      return {
        accent: '#e60012',
        accent2: '#facc15',
        sfx: 'BOOM!!',
        sfxPos: 'topleft',
        style: 'climax',
        burst: true,
      }
    case 'group':
      return null
    default:
      return null
  }
})

// Hand-lettered comic character array with per-letter angle, bounce, scale & stagger
const COMIC_ROT = [-5, 3.5, -3, 4.5, -2.5, 4, -5.5, 6.5, -4]
const COMIC_DY = [-3, 3, -4, 2, -2, 3.5, -4.5, -2, 2]
const activeSfxChars = computed(() => {
  const meta = activeMeta.value
  if (!meta?.sfx) return []
  const chars = Array.from(meta.sfx)
  const stepMs = meta.style === 'impact' || meta.style === 'climax' ? 16 : 24
  return chars.map((ch, i) => {
    const isBang = ch === '!'
    return {
      ch,
      i,
      odd: i % 2 === 1,
      style: {
        '--ci': i,
        '--delay': `${i * stepMs}ms`,
        '--crot': `${isBang ? (i === chars.length - 1 ? 8 : 4) : COMIC_ROT[i % COMIC_ROT.length]}deg`,
        '--cdy': `${isBang ? -5 : COMIC_DY[i % COMIC_DY.length]}px`,
        '--cscale': isBang ? (i === chars.length - 1 ? 1.18 : 1.1) : 1 + (i % 3 === 1 ? 0.05 : 0),
      },
    }
  })
})

// Stylish Persona 5 comic narration text box slamming in on the fallen-boss finale
const showFinaleBox = computed(
  () => currentScene.value === 'group' && elapsedMs.value >= 12960
)

// ---- Independent 2.5D Virtual Camera choreography per scene (sealed edge-to-edge, zero clipping) ----
function computeCamera(scene, p, tSec) {
  let tx = 0
  let ty = 0
  let scale = 1.07
  let rx = 0
  let ry = 0
  let rz = 0
  let shake = 0

  if (scene === 'boss') {
    // Zero zoom before the black slash — steady frame with intense visceral screen-shake synced to AAAHHH!!
    scale = 1.075
    tx = 0
    ty = 0
    rx = 0.4
    ry = -0.5
    let screamEnv = 0
    if (p >= 0.03 && p < 0.13) {
      screamEnv = easeOutCubic((p - 0.03) / 0.1)
    } else if (p >= 0.13 && p < 0.74) {
      screamEnv = 1 - ((p - 0.13) / 0.61) * 0.2
    } else if (p >= 0.74 && p < 0.92) {
      screamEnv = (1 - easeOutCubic((p - 0.74) / 0.18)) * 0.8
    }
    shake = screamEnv * 10.5
    rz = screamEnv ? (Math.sin(tSec * 73) * 0.55 + Math.cos(tSec * 123) * 0.3) * screamEnv : 0
  } else if (scene === 'descent') {
    // 4 elemental pillars crashing down — aerial dive into heavy seismic ground-impact tremor
    const glide = easeOutExpo(Math.min(1, p / 0.5))
    scale = lerp(1.15, 1.085, glide) - p * 0.01
    tx = lerp(0.9, -0.25, glide)
    ty = lerp(-1.1, 0.2, glide)
    rx = lerp(1.8, -0.4, glide)
    ry = lerp(1.8, -0.9, glide)
    // Powerful earthquake screen-shake synced with the 4 lights slamming the street & BUMMM!!
    let impactEnv = 0
    if (p < 0.1) {
      impactEnv = easeOutCubic(p / 0.1) * 0.65
    } else if (p < 0.22) {
      impactEnv = lerp(0.65, 1.0, easeOutCubic((p - 0.1) / 0.12))
    } else if (p < 0.68) {
      impactEnv = 1.0 - ((p - 0.22) / 0.46) * 0.32
    } else if (p < 0.94) {
      impactEnv = (1 - easeOutCubic((p - 0.68) / 0.26)) * 0.68
    }
    shake = impactEnv * 12.5
    rz =
      lerp(0.75, -0.15, glide) +
      impactEnv * (Math.sin(tSec * 79) * 0.62 + Math.cos(tSec * 131) * 0.34)
  } else if (scene === 'dio') {
    const slam = easeOutExpo(Math.min(1, p / 0.28))
    scale = lerp(1.17, 1.07, slam) + p * 0.025
    tx = lerp(-2.1, 0.8, slam) + p * 0.5
    ty = lerp(1.0, -0.25, slam)
    rx = lerp(-1.6, 0.7, slam)
    ry = lerp(-3.4, 1.6, slam) + p * 0.7
    rz = lerp(-1.2, 0.35, slam)
    if (p < 0.18) shake = (1 - p / 0.18) * 6.2
  } else if (scene === 'fahmi') {
    const slam = easeOutExpo(Math.min(1, p / 0.26))
    scale = lerp(1.18, 1.07, slam) + p * 0.025
    tx = lerp(1.1, -0.35, slam)
    ty = lerp(-2.2, 0.45, slam)
    rx = lerp(2.6, -0.8, slam)
    ry = lerp(2.5, -1.2, slam)
    rz = lerp(1.1, -0.35, slam)
    if (p < 0.2) shake = (1 - p / 0.2) * 8.5
  } else if (scene === 'seto') {
    const slam = easeOutExpo(Math.min(1, p / 0.28))
    scale = lerp(1.16, 1.07, slam) + p * 0.025
    tx = lerp(2.1, -0.7, slam) - p * 0.45
    ty = lerp(0.9, -0.2, slam)
    rx = lerp(-1.4, 0.65, slam)
    ry = lerp(3.4, -1.6, slam) - p * 0.7
    rz = lerp(1.1, -0.35, slam)
    if (p < 0.17) shake = (1 - p / 0.17) * 6
  } else if (scene === 'triztan') {
    const slam = easeOutExpo(Math.min(1, p / 0.28))
    scale = lerp(1.07, 1.14, easeOutCubic(p))
    tx = lerp(-1.6, 0.6, slam) + p * 0.55
    ty = lerp(-0.4, 0.2, slam)
    rx = lerp(1.6, -0.7, slam)
    ry = lerp(-3.2, 1.6, slam) + p * 0.8
    rz = lerp(-1.0, 0.35, slam)
    if (p < 0.18) shake = (1 - p / 0.18) * 6.8
  } else if (scene === 'clash') {
    scale = lerp(1.07, 1.04, easeOutCubic(p))
    rz = Math.sin(tSec * 14) * 0.18
    shake = p < 0.45 ? 2.6 : 1.0
  } else if (scene === 'boom') {
    const slam = easeOutExpo(Math.min(1, p / 0.22))
    scale = lerp(1.22, 1.07, slam) + p * 0.025
    tx = lerp(0, -0.5, p)
    ty = lerp(-1.1, 0.35, slam)
    rx = lerp(2.6, -0.7, slam)
    ry = lerp(-2.2, 1.2, slam)
    rz = lerp(-1.4, 0.35, slam)
    shake = p < 0.46 ? 11.5 * Math.pow(1 - p / 0.46, 1.9) : 0
  } else if (scene === 'group') {
    // Smoothly eases straight to flat scale 1.00 (rx/ry/rz -> 0) so all 4 heroes + woman fit 100% uncropped!
    const e = easeOutExpo(Math.min(1, p / 0.56))
    scale = lerp(1.085, 1.0, e)
    tx = 0
    ty = lerp(1.0, 0, e)
    rx = lerp(-1.4, 0, e)
    ry = lerp(1.1, 0, e)
    rz = 0
  }

  const sx = shake
    ? (Math.sin(tSec * 94) * 0.65 + Math.cos(tSec * 149) * 0.35) * shake
    : 0
  const sy = shake
    ? (Math.cos(tSec * 107) * 0.65 + Math.sin(tSec * 163) * 0.35) * shake * 0.78
    : 0

  return { tx, ty, scale, rx, ry, rz, sx, sy }
}

function applyCameraTransform(el, cam) {
  if (!el || !cam) return
  el.style.transform =
    `translate3d(calc(${cam.tx.toFixed(2)}% + ${cam.sx.toFixed(1)}px), ` +
    `calc(${cam.ty.toFixed(2)}% + ${cam.sy.toFixed(1)}px), 0px) ` +
    `rotateX(${cam.rx.toFixed(2)}deg) rotateY(${cam.ry.toFixed(2)}deg) ` +
    `rotateZ(${cam.rz.toFixed(2)}deg) scale(${cam.scale.toFixed(4)})`
}

function setLayerMask(el, maskVal) {
  if (!el) return
  el.style.maskImage = maskVal
  el.style.webkitMaskImage = maskVal
}

// Compute exact center-offset (px) along CSS linear-gradient(angle) so black slash tracks mask to sub-pixel
function gradientSeamOffsetPx(angleDeg, pct, w, h) {
  const rad = (angleDeg * Math.PI) / 180
  const gradLen = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad))
  return (pct / 100 - 0.5) * gradLen
}

// ---- Live 60fps Foreground Canvas VFX (clean, zero clutter on boss/descent/seto) ----
function createFXState(w, h) {
  const shards = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.22
    const speed = Math.min(w, h) * (0.24 + Math.random() * 0.54)
    return {
      a,
      speed,
    }
  })

  const focusLines = Array.from({ length: 44 }, (_, i) => ({
    a: (i / 44) * Math.PI * 2 + (Math.random() - 0.5) * 0.04,
    w: 1.6 + Math.random() * 5.2,
    reach: 0.36 + Math.random() * 0.22,
  }))

  return { shards, focusLines }
}

function drawMangaFocusLines(ctx, w, h, lines, color, alpha, tSec, centerOffsetX = 0) {
  const cx = w * (0.5 + centerOffsetX)
  const cy = h * 0.5
  const maxR = Math.hypot(w, h) * 0.82
  ctx.save()
  ctx.translate(cx, cy)
  ctx.fillStyle = color
  ctx.globalAlpha = alpha
  for (const ln of lines) {
    const pulse = 0.03 * Math.sin(tSec * 28 + ln.a * 11)
    const innerR = maxR * (ln.reach + pulse)
    const perp = ln.w / maxR
    ctx.beginPath()
    ctx.moveTo(Math.cos(ln.a) * innerR, Math.sin(ln.a) * innerR)
    ctx.lineTo(Math.cos(ln.a - perp) * maxR, Math.sin(ln.a - perp) * maxR)
    ctx.lineTo(Math.cos(ln.a + perp) * maxR, Math.sin(ln.a + perp) * maxR)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function renderCanvasFX(ctx, w, h, tMs, scene, fx) {
  ctx.clearRect(0, 0, w, h)
  const tSec = tMs / 1000

  if (scene === 'boss' || scene === 'descent' || scene === 'group') {
    // Clean artwork showcase — zero floating particles/dots on boss, descent, and finale group scene
    return
  }

  if (scene === 'dio') {
    // Clean manga speedlines only — zero fire sparks overlay
    drawMangaFocusLines(ctx, w, h, fx.focusLines, '#0f0f0f', 0.46, tSec, -0.1)
  } else if (scene === 'fahmi') {
    // Clean manga speedlines only — zero yellow lightning overlay
    drawMangaFocusLines(ctx, w, h, fx.focusLines, '#0f0f0f', 0.42, tSec, 0)
  } else if (scene === 'seto') {
    // Clean manga speedlines only — zero bubbles!
    drawMangaFocusLines(ctx, w, h, fx.focusLines, '#082f49', 0.4, tSec, 0.12)
  } else if (scene === 'triztan') {
    // Clean manga speedlines only — zero purple-wine glass shards overlay
    drawMangaFocusLines(ctx, w, h, fx.focusLines, '#0f0f0f', 0.44, tSec, -0.08)
  } else if (scene === 'clash') {
    drawMangaFocusLines(ctx, w, h, fx.focusLines, '#0f0f0f', 0.34, tSec, 0)
  } else if (scene === 'boom') {
    const bp = clamp01((tMs - 11000) / 1600)
    const cx = w * 0.51
    const cy = h * 0.39
    drawMangaFocusLines(ctx, w, h, fx.focusLines, '#0f0f0f', 0.5 * (1 - bp * 0.4), tSec, 0.01)

    if (bp < 0.55) {
      const rp = bp / 0.55
      const ringR = Math.hypot(w, h) * (0.08 + easeOutExpo(rp) * 0.54)
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 248, 228, ${(1 - rp) * 0.65})`
      ctx.lineWidth = 6 * (1 - rp * 0.6)
      ctx.stroke()
      ctx.restore()
    }

    const palette = ['#ff2436', '#facc15', '#38bdf8', '#b53880', '#ffffff']
    ctx.save()
    ctx.lineCap = 'round'
    fx.shards.forEach((sh, idx) => {
      const dist = sh.speed * (0.14 + easeOutExpo(bp) * 1.35)
      const tail = Math.max(12, sh.speed * 0.14 * (1 - bp * 0.5))
      const x = cx + Math.cos(sh.a) * dist
      const y = cy + Math.sin(sh.a) * dist
      const tx = cx + Math.cos(sh.a) * Math.max(0, dist - tail)
      const ty = cy + Math.sin(sh.a) * Math.max(0, dist - tail)
      ctx.strokeStyle = palette[idx % palette.length]
      ctx.globalAlpha = Math.max(0, 1 - bp * 0.75)
      ctx.lineWidth = idx % 3 === 0 ? 4 : 2.5
      ctx.beginPath()
      ctx.moveTo(tx, ty)
      ctx.lineTo(x, y)
      ctx.stroke()
    })
    ctx.restore()
  }
}

function finish() {
  if (leaving.value) return
  leaving.value = true

  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }

  const video = videoRef.value
  if (video) {
    try {
      video.pause()
    } catch {
      // ignore
    }
  }

  // Emit immediately so App.vue's Persona 5 ComicPageTransition slices right over the frozen final frame!
  emit('done')
}

function handleSkip() {
  finish()
}

function handleVideoEnded() {
  finish()
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    finish(true)
  }
}

function preloadAllScenes() {
  const loaders = SCENE_ASSETS.map(
    (url) =>
      new Promise((resolve) => {
        const img = new Image()
        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().catch(() => {}).finally(resolve)
          } else {
            resolve()
          }
        }
        img.onerror = resolve
        img.src = url
      })
  )
  const timeout = new Promise((resolve) => setTimeout(resolve, 2400))
  return Promise.race([Promise.all(loaders), timeout])
}

async function startComicCutscene() {
  await preloadAllScenes()
  if (leaving.value) return

  mode.value = 'comic'
  await nextTick()

  const stageEl = stageRef.value
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

  let w = stageEl?.clientWidth || window.innerWidth
  let h = stageEl?.clientHeight || window.innerHeight
  if (canvas && ctx) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  let fx = createFXState(w, h)
  const frozenExitCam = {}
  let lastSceneId = 'boss'
  startTime = performance.now()

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (prefersReduced) {
    elapsedMs.value = 12600
    doneTimer = setTimeout(() => finish(), 1800)
    return
  }

  function updateTransitions(tMs, scene, localMs, stageW, stageH) {
    // 1. Synchronized crisp mask + pure jet-black Persona 5 diagonal slash line
    const cfg = WIPE_CONFIG[scene]
    const activeLayer = layerRefs[scene]
    let showBlackSlash = false

    if (cfg && activeLayer) {
      if (localMs < cfg.duration) {
        const uRaw = clamp01(localMs / cfg.duration)
        const u = cfg.cinematic ? easeInOutCubic(uRaw) : easeInOutExpo(uRaw)
        const solid = lerp(-5.5, 105.5, u)
        const fade = solid + cfg.feather
        const mid = solid + cfg.feather * 0.5
        const mask = `linear-gradient(${cfg.angle}deg, #000 0%, #000 ${solid.toFixed(2)}%, transparent ${fade.toFixed(2)}%)`
        setLayerMask(activeLayer, mask)

        if (blackSlashRef.value) {
          showBlackSlash = true
          const offsetPx = gradientSeamOffsetPx(cfg.angle, mid, stageW, stageH)
          const rotDeg = cfg.angle - 180
          // Dynamic sleek thickness: swells across mid-screen, tapers cleanly on entry/exit (always covers seam 100%)
          const thick = (0.34 + 0.66 * Math.sin(uRaw * Math.PI)) * cfg.maxScaleY
          blackSlashRef.value.style.opacity = '1'
          blackSlashRef.value.style.transform =
            `translate(-50%, -50%) rotate(${rotDeg}deg) translate3d(0, ${offsetPx.toFixed(1)}px, 0) scaleY(${thick.toFixed(3)})`
        }
      } else {
        setLayerMask(activeLayer, '')
      }
    } else if (activeLayer) {
      setLayerMask(activeLayer, '')
    }

    if (!showBlackSlash && blackSlashRef.value) {
      blackSlashRef.value.style.opacity = '0'
    }

    // 3. Smooth optical flash cross-dissolve for clash -> boom & boom -> group
    let flashOpacity = 0
    if (tMs >= 10935 && tMs < 11000) {
      flashOpacity = easeOutCubic((tMs - 10935) / 65) * 0.99
    } else if (tMs >= 11000 && tMs < 11320) {
      flashOpacity = Math.pow(1 - (tMs - 11000) / 320, 1.85) * 0.99
    } else if (tMs >= 12460 && tMs < 12600) {
      flashOpacity = easeInOutCubic((tMs - 12460) / 140) * 0.98
    } else if (tMs >= 12600 && tMs < 13060) {
      flashOpacity = Math.pow(1 - (tMs - 12600) / 460, 1.8) * 0.98
    }
    if (bloomFlashRef.value) {
      bloomFlashRef.value.style.opacity = flashOpacity.toFixed(4)
    }
  }

  function tick(now) {
    const tMs = now - startTime
    elapsedMs.value = Math.min(TOTAL_MS, tMs)

    const act = currentAct.value
    const scene = act.id
    const prev = prevScene.value
    const localMs = Math.max(0, tMs - act.start)
    const p = clamp01(localMs / (act.end - act.start))
    const tSec = tMs / 1000

    // Freeze outgoing scene's EXACT terminal camera pose so it NEVER snaps/jumps
    if (scene !== lastSceneId) {
      const prevAct = ACTS.find((a) => a.id === lastSceneId)
      if (prevAct) {
        frozenExitCam[lastSceneId] = computeCamera(lastSceneId, 1, prevAct.end / 1000)
      }
      setLayerMask(layerRefs[lastSceneId], '')
      lastSceneId = scene
    }

    const curW = stageEl?.clientWidth || window.innerWidth
    const curH = stageEl?.clientHeight || window.innerHeight
    if (curW !== w || curH !== h) {
      w = curW
      h = curH
      if (canvas && ctx) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      fx = createFXState(w, h)
    }

    // 1. Update ACTIVE scene's independent 2.5D camera
    const activeCam = computeCamera(scene, p, tSec)
    applyCameraTransform(camRefs[scene], activeCam)

    // 2. Keep PREVIOUS scene smoothly drifting from its frozen pose (zero jump!)
    if (prev && frozenExitCam[prev] && camRefs[prev]) {
      const cfg = WIPE_CONFIG[scene]
      const overlapDur = cfg ? cfg.duration : 320
      const exitP = clamp01(localMs / overlapDur)
      const base = frozenExitCam[prev]
      applyCameraTransform(camRefs[prev], {
        tx: base.tx,
        ty: base.ty,
        scale: prev === 'boss' ? base.scale : base.scale + exitP * 0.022,
        rx: base.rx,
        ry: base.ry,
        rz: base.rz,
        sx: 0,
        sy: 0,
      })
    }

    // 3. Drive pure black slash transitions, letterbox & impact bloom
    updateTransitions(tMs, scene, localMs, w, h)

    // 4. Render 60fps foreground Canvas elemental VFX
    if (canvas && ctx) {
      renderCanvasFX(ctx, w, h, tMs, scene, fx)
    }

    if (tMs >= TOTAL_MS) {
      rafId = 0
      finish(false)
      return
    }
    rafId = requestAnimationFrame(tick)
  }

  rafId = requestAnimationFrame(tick)
}

async function startVideoMode() {
  mode.value = 'video'
  await nextTick()
  const video = videoRef.value
  if (video) {
    video.muted = true
    video.playsInline = true
    const p = video.play()
    if (p && typeof p.catch === 'function') {
      p.catch(() => {})
    }
  }
}

onMounted(async () => {
  window.addEventListener('keydown', handleKeydown)

  let hasMp4 = false
  try {
    const res = await fetch(props.src, { method: 'HEAD' })
    const contentType = res.headers.get('content-type') || ''
    hasMp4 = res.ok && contentType.startsWith('video/')
  } catch {
    hasMp4 = false
  }

  if (hasMp4) {
    await startVideoMode()
  } else {
    await startComicCutscene()
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (rafId) cancelAnimationFrame(rafId)
  clearTimeout(doneTimer)
})
</script>

<template>
  <div
    class="intro-overlay"
    :class="{ 'is-leaving': leaving }"
    role="dialog"
    aria-modal="true"
    aria-label="Intro animation"
  >
    <!-- Mode A: Real MP4 video if public/intro.mp4 exists -->
    <video
      v-if="mode === 'video'"
      ref="videoRef"
      class="intro-video"
      :src="src"
      autoplay
      muted
      playsinline
      preload="auto"
      @ended="handleVideoEnded"
      @error="startComicCutscene"
    ></video>

    <!-- Mode B: Fullscreen 60fps 2.5D MMV Manga-Comic Cutscene -->
    <div v-else-if="mode === 'comic'" class="mmv-viewport" :class="`scene-${currentScene}`">
      <!-- Comic background screentone (visible cleanly behind framed manga page on portrait mobile) -->
      <div class="mmv-manga-backdrop" aria-hidden="true"></div>

      <!-- Unified 16:9 / Fullscreen Cinema Stage -->
      <div ref="stageRef" class="mmv-stage">
        <!-- SCENE 1: SHADOW BOSS AMBUSH -->
        <div
          :ref="setLayerRef('boss')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'boss', 'is-prev': prevScene === 'boss' }"
        >
          <div :ref="setCamRef('boss')" class="scene-cam">
            <img src="/intro/scene-1-boss.jpg" alt="Shadow Boss Ambush" class="scene-img pos-boss" />
          </div>
        </div>

        <!-- SCENE 1B: 4 ELEMENTAL METEOR LIGHTS DESCENDING FROM THE SKY -->
        <div
          :ref="setLayerRef('descent')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'descent', 'is-prev': prevScene === 'descent' }"
        >
          <div :ref="setCamRef('descent')" class="scene-cam">
            <img
              src="/intro/scene-1b-descent.jpg?v=3"
              alt="4 Hero Lights Descent"
              class="scene-img pos-descent"
            />
          </div>
        </div>

        <!-- SCENE 2: HERO 01 DIO — BLACK FIRE -->
        <div
          :ref="setLayerRef('dio')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'dio', 'is-prev': prevScene === 'dio' }"
        >
          <div :ref="setCamRef('dio')" class="scene-cam">
            <img src="/intro/scene-2-dio.jpg" alt="Dio Black Fire" class="scene-img pos-dio" />
          </div>
        </div>

        <!-- SCENE 3: HERO 02 FAHMI — LIGHTNING -->
        <div
          :ref="setLayerRef('fahmi')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'fahmi', 'is-prev': prevScene === 'fahmi' }"
        >
          <div :ref="setCamRef('fahmi')" class="scene-cam">
            <img src="/intro/scene-3-fahmi.jpg" alt="Fahmi Lightning" class="scene-img pos-fahmi" />
          </div>
        </div>

        <!-- SCENE 4: HERO 03 SETO — WATER TORRENT -->
        <div
          :ref="setLayerRef('seto')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'seto', 'is-prev': prevScene === 'seto' }"
        >
          <div :ref="setCamRef('seto')" class="scene-cam">
            <img src="/intro/scene-4-seto.jpg" alt="Seto Water Torrent" class="scene-img pos-seto" />
          </div>
        </div>

        <!-- SCENE 5: HERO 04 TRIZTAN — DARK LIGHT -->
        <div
          :ref="setLayerRef('triztan')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'triztan', 'is-prev': prevScene === 'triztan' }"
        >
          <div :ref="setCamRef('triztan')" class="scene-cam">
            <img
              src="/intro/scene-5-triztan.jpg"
              alt="Triztan Dark Light"
              class="scene-img pos-triztan"
            />
          </div>
        </div>

        <!-- SCENE 6: 4-STRIP SLANTED MANGA PAGE SPREAD (ZERO CROPPED FACES) -->
        <div
          :ref="setLayerRef('clash')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'clash', 'is-prev': prevScene === 'clash' }"
        >
          <div :ref="setCamRef('clash')" class="scene-cam">
            <div class="manga-strips">
              <div class="strip strip--dio" :class="{ 'is-in': clashStage >= 1 }">
                <img src="/intro/scene-2-dio.jpg" alt="Dio" />
              </div>
              <div class="strip strip--fahmi" :class="{ 'is-in': clashStage >= 2 }">
                <img src="/intro/scene-3-fahmi.jpg" alt="Fahmi" />
              </div>
              <div class="strip strip--seto" :class="{ 'is-in': clashStage >= 3 }">
                <img src="/intro/scene-4-seto.jpg" alt="Seto" />
              </div>
              <div class="strip strip--triztan" :class="{ 'is-in': clashStage >= 4 }">
                <img src="/intro/scene-5-triztan.jpg" alt="Triztan" />
              </div>
            </div>
          </div>
        </div>

        <!-- SCENE 7: REAL 4-ELEMENT COLLISION CLIMAX IMPACT -->
        <div
          :ref="setLayerRef('boom')"
          class="scene-layer"
          :class="{ 'is-active': currentScene === 'boom', 'is-prev': prevScene === 'boom' }"
        >
          <div :ref="setCamRef('boom')" class="scene-cam">
            <img
              src="/intro/scene-5b-boom.jpg"
              alt="4-Element Climax Impact"
              class="scene-img pos-boom"
            />
          </div>
        </div>

        <!-- SCENE 8: ALL 4 HEROES + FALLEN SHADOW BOSS FINALE -->
        <div :ref="setLayerRef('group')" class="scene-layer" :class="{ 'is-active': currentScene === 'group' }">
          <div :ref="setCamRef('group')" class="scene-cam">
            <img
              src="/intro/scene-6-group.jpg?v=7"
              alt="The Phantom Thieves Finale"
              class="scene-img pos-group"
            />
          </div>
        </div>

        <!-- Sleek Pure Jet-Black Persona 5 Diagonal Slash Wipe Line (zero rainbow glow!) -->
        <div ref="blackSlashRef" class="black-slash-track" aria-hidden="true"></div>

        <!-- Live 60fps Foreground Canvas Elemental VFX -->
        <canvas ref="canvasRef" class="fx-canvas" aria-hidden="true"></canvas>

        <!-- Subtle Halftone Texture -->
        <div class="comic-halftone" aria-hidden="true"></div>

        <!-- Smooth Warm Optical Bloom Flash (clash -> boom, boom -> group) -->
        <div ref="bloomFlashRef" class="bloom-flash" aria-hidden="true"></div>

        <!-- 2.5D Foreground Comic Onomatopoeia SFX Layer (locked inside stage frame on desktop & mobile!) -->
        <Transition name="sfx-pop">
          <div
            v-if="activeMeta?.sfx"
            :key="`sfx-${currentScene}`"
            class="manga-sfx"
            :class="[`is-${activeMeta.sfxPos}`, `sfx--${activeMeta.style}`]"
            :style="{ '--sfx-accent': activeMeta.accent, '--sfx-accent2': activeMeta.accent2 }"
            aria-hidden="true"
          >
            <!-- Comic shockwave echo silhouette bursting behind letters on entrance -->
            <span class="manga-sfx__echo">{{ activeMeta.sfx }}</span>

            <!-- Hand-lettered individual comic characters with custom entrance + live motion -->
            <span class="manga-sfx__word">
              <span
                v-for="item in activeSfxChars"
                :key="item.i"
                class="sfx-char"
                :class="{ 'is-odd': item.odd }"
                :style="item.style"
              >
                <span class="sfx-char__glyph">{{ item.ch }}</span>
              </span>
            </span>
          </div>
        </Transition>

        <!-- Stylized Persona 5 Comic Victory Narration Text Box on the Fallen-Boss Finale -->
        <Transition name="finale-box-pop">
          <div v-if="showFinaleBox" class="finale-textbox" aria-hidden="true">
            <div class="finale-textbox__tag">
              <span>TARGET ELIMINATED</span>
            </div>
            <div class="finale-textbox__body">
              <div class="finale-textbox__halftone"></div>
              <div class="finale-textbox__slashes"></div>
              <p class="finale-textbox__copy">
                <span class="finale-textbox__lead">BOSS CRUSHED!</span>
                <span class="finale-textbox__sub">THE PHANTOM THIEVES CLAIM VICTORY.</span>
              </p>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <div class="intro-vignette" aria-hidden="true"></div>

    <!-- Bottom-right Persona 5 Skewed Parallelogram LEWATI Button -->
    <button
      type="button"
      class="skip-btn"
      data-sfx-hover="off"
      aria-label="Lewati video intro"
      @click="handleSkip"
    >
      <span class="skip-btn__label">LEWATI</span>
      <span class="skip-btn__arrows" aria-hidden="true">►►</span>
    </button>
  </div>
</template>

<style scoped>
.intro-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #060608;
  opacity: 1;
  transform: scale(1);
  transition:
    opacity 600ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 600ms cubic-bezier(0.22, 1, 0.36, 1);
}

.intro-overlay.is-leaving {
  pointer-events: none;
}

.intro-video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  background: #060608;
}

/* ---- 2.5D MMV Viewport & Unified Cinema Stage ---------------------------- */
.mmv-viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #060608;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mmv-manga-backdrop {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      -18deg,
      rgba(230, 0, 18, 0.14) 0 18px,
      transparent 18px 42px
    ),
    radial-gradient(circle at 50% 50%, #1c0407 0%, #070709 78%);
}

.mmv-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  perspective: 1600px;
  background: #060608;
}

/* Independent viewport-locked layer (receives smooth mask-image!) */
.scene-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
  opacity: 0;
  visibility: hidden;
  overflow: hidden;
  perspective: 1600px;
  pointer-events: none;
}

/* Previous scene stays solid & smoothly glides underneath with zero jump */
.scene-layer.is-prev {
  z-index: 1;
  opacity: 1;
  visibility: visible;
}

.scene-layer.is-active {
  z-index: 2;
  opacity: 1;
  visibility: visible;
}

/* Independent per-scene 3D GPU camera container */
.scene-cam {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  will-change: transform;
}

.scene-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
  pointer-events: none;
}

/* Carefully tuned per-scene focal framing so NO character face/head is ever cropped */
.pos-boss {
  object-position: 50% 42%;
}
.pos-descent {
  object-position: 52% 48%;
}
.pos-dio {
  object-position: 42% 34%;
}
.pos-fahmi {
  object-position: 48% 36%;
}
.pos-seto {
  object-position: 62% 36%;
}
.pos-triztan {
  object-position: 44% 30%;
}
.pos-boom {
  object-position: 50% 44%;
}
.pos-group {
  object-position: 50% 34%;
}

/* ---- Pure Jet-Black Persona 5 Diagonal Slash Wipe Line ------------------- */
.black-slash-track {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 5;
  width: 210vmax;
  height: 6.4vmax;
  opacity: 0;
  pointer-events: none;
  background: #050507;
  box-shadow: 0 0 18px rgba(0, 0, 0, 0.72);
  will-change: transform, opacity;
}

/* ---- Scene 6: 4-Strip Slanted Manga Page Spread (Zero Cropped Faces!) ---- */
.manga-strips {
  position: absolute;
  inset: -4% -6%;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  padding: 0 1.5%;
  background: transparent;
  transform: skewX(-8deg);
}

.strip {
  position: relative;
  overflow: hidden;
  border: 4px solid #ffffff;
  background: #0f0f0f;
  opacity: 0;
  transform: translate3d(0, -18%, 0) scale(1.06);
  transition:
    opacity 140ms ease,
    transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
}

.strip:nth-child(even) {
  transform: translate3d(0, 18%, 0) scale(1.06);
}

.strip.is-in {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
}

.strip img {
  width: 168%;
  height: 100%;
  margin-left: -34%;
  object-fit: cover;
  transform: skewX(8deg);
}

.strip--dio img {
  object-position: 22% 24%;
}
.strip--fahmi img {
  object-position: 42% 24%;
}
.strip--seto img {
  object-position: 67% 22%;
}
.strip--triztan img {
  object-position: 36% 22%;
}

.strip--dio {
  box-shadow: inset 0 0 36px rgba(230, 0, 18, 0.7);
}
.strip--fahmi {
  box-shadow: inset 0 0 36px rgba(250, 204, 21, 0.65);
}
.strip--seto {
  box-shadow: inset 0 0 36px rgba(56, 189, 248, 0.65);
}
.strip--triztan {
  box-shadow: inset 0 0 36px rgba(136, 32, 92, 0.78);
}

/* ---- Live Foreground Canvas, Halftone, Velvet Cinema Bars & Optical Bloom ---- */
.fx-canvas {
  position: absolute;
  inset: 0;
  z-index: 6;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.comic-halftone {
  position: absolute;
  inset: 0;
  z-index: 7;
  pointer-events: none;
  opacity: 0.1;
  background-image: radial-gradient(circle, #000000 1.3px, transparent 1.7px);
  background-size: 9px 9px;
}

.bloom-flash {
  position: absolute;
  inset: 0;
  z-index: 9;
  pointer-events: none;
  opacity: 0;
  will-change: opacity;
  background: radial-gradient(
    circle at 50% 48%,
    #ffffff 0%,
    #fff7e2 48%,
    #ffe8d6 100%
  );
}

/* ---- 2.5D Floating Comic Onomatopoeia SFX (Giant Spider-Verse / Manga Style!) --- */
.manga-sfx {
  position: absolute;
  z-index: 10;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transform: skewX(-12deg) rotate(-6deg);
  will-change: transform, opacity;
}

.manga-sfx.is-right {
  right: clamp(20px, 3.6vw, 56px);
  top: clamp(16px, 4.4dvh, 48px);
}

.manga-sfx.is-left {
  left: clamp(20px, 3.6vw, 56px);
  bottom: clamp(82px, 12.6dvh, 124px);
}

.manga-sfx.is-topleft {
  left: clamp(20px, 3.6vw, 54px);
  top: clamp(16px, 4.2dvh, 46px);
}

.manga-sfx.is-topcenter {
  left: 50%;
  top: clamp(14px, 3.4dvh, 36px);
  transform: translateX(-50%) skewX(-12deg) rotate(-4deg);
}

.manga-sfx.is-center {
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%) skewX(-12deg) rotate(-6deg);
}

/* Shockwave comic echo bursting outward on slam */
.manga-sfx__echo {
  position: absolute;
  z-index: 1;
  white-space: nowrap;
  font-family: 'Anton', 'Bebas Neue', Impact, sans-serif;
  font-style: italic;
  font-size: clamp(3.1rem, 7.2vw, 6.4rem);
  line-height: 0.94;
  letter-spacing: 0.04em;
  color: transparent;
  -webkit-text-stroke: 3.4px var(--sfx-accent2, #ffffff);
  opacity: 0;
  animation: sfxEchoRing 420ms cubic-bezier(0.16, 1, 0.3, 1) 40ms both;
}

/* Per-letter comic word container */
.manga-sfx__word {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: baseline;
  white-space: nowrap;
}

.sfx-char {
  display: inline-block;
  transform: translateY(var(--cdy, 0px)) rotate(var(--crot, 0deg)) scale(var(--cscale, 1));
  will-change: transform, opacity;
}

.sfx-char__glyph {
  display: inline-block;
  font-family: 'Anton', 'Bebas Neue', Impact, sans-serif;
  font-style: italic;
  font-size: clamp(3.1rem, 7.2vw, 6.4rem);
  line-height: 0.94;
  letter-spacing: 0.03em;
  color: #ffffff;
  -webkit-text-stroke: 3.3px #08080a;
  /* Stepped 3D comic-book block extrusion + vivid accent shadow */
  text-shadow:
    3px 3px 0 #08080a,
    6px 6px 0 #08080a,
    9px 9px 0 #08080a,
    14px 14px 0 var(--sfx-accent, #e60012);
  will-change: transform, opacity;
}

/* ---- 1. SCREAM (AAAHHH!!): terror vertical stretch-in + 12fps manga shiver ---- */
.sfx--scream .sfx-char__glyph {
  animation:
    comicScreamIn 240ms cubic-bezier(0.18, 1.45, 0.36, 1) var(--delay) both,
    comicScreamShake 150ms steps(2, end) calc(var(--delay) + 220ms) infinite;
}
.sfx--scream .sfx-char.is-odd .sfx-char__glyph {
  animation-direction: normal, reverse;
}

/* ---- 2. IMPACT (BUMMM!!): giant bold 3D meteor slam + decaying shock rumble ---- */
.sfx--impact .sfx-char__glyph {
  color: #fffbe6;
  animation:
    comicImpactSlam 290ms cubic-bezier(0.14, 1.5, 0.34, 1) var(--delay) both,
    comicImpactRumble 220ms steps(2, end) calc(var(--delay) + 280ms) 4;
}

/* ---- 3. FLAME (FWOOSH!!): diagonal fire-whip sweep + rising heat flicker ---- */
.sfx--flame .sfx-char__glyph {
  color: #fff3e0;
  animation:
    comicFlameIn 270ms cubic-bezier(0.16, 1.35, 0.34, 1) var(--delay) both,
    comicFlameWave 420ms ease-in-out calc(var(--delay) + 260ms) infinite alternate;
}

/* ---- 4. ELECTRIC (KRAKOOM!!): alternating high-voltage snap + 12fps crackle ---- */
.sfx--electric .sfx-char__glyph {
  color: #fefce8;
  animation:
    comicVoltIn 210ms cubic-bezier(0.2, 1.4, 0.35, 1) var(--delay) both,
    comicVoltCrackle 170ms steps(2, end) calc(var(--delay) + 210ms) infinite;
}
.sfx--electric .sfx-char.is-odd .sfx-char__glyph {
  animation:
    comicVoltInAlt 210ms cubic-bezier(0.2, 1.4, 0.35, 1) var(--delay) both,
    comicVoltCrackle 170ms steps(2, end) calc(var(--delay) + 240ms) infinite reverse;
}

/* ---- 5. WAVE (SPLASH!!): right-to-left liquid surge + flowing wave bounce ---- */
.sfx--wave .sfx-char__glyph {
  color: #f0f9ff;
  animation:
    comicWaveIn 300ms cubic-bezier(0.18, 1.42, 0.36, 1) var(--delay) both,
    comicWaveBob 540ms ease-in-out calc(var(--delay) + 280ms) infinite alternate;
}

/* ---- 6. SHATTER (SHATTER!!): fractured angular glass snap + fault-line shift ---- */
.sfx--shatter .sfx-char__glyph {
  color: #fdf4ff;
  animation:
    comicShatterIn 250ms cubic-bezier(0.16, 1.38, 0.34, 1) var(--delay) both,
    comicShatterFault 240ms steps(2, end) calc(var(--delay) + 250ms) 3;
}
.sfx--shatter .sfx-char.is-odd .sfx-char__glyph {
  animation:
    comicShatterInAlt 250ms cubic-bezier(0.16, 1.38, 0.34, 1) var(--delay) both,
    comicShatterFault 240ms steps(2, end) calc(var(--delay) + 250ms) 3 reverse;
}

/* ---- 7. CLIMAX (BOOM!!): massive detonation slam + stepped comic shock ---- */
.sfx--climax .manga-sfx__echo {
  font-size: clamp(3.6rem, 8.4vw, 7.5rem);
}
.sfx--climax .sfx-char__glyph {
  font-size: clamp(3.6rem, 8.4vw, 7.5rem);
  color: #fffde7;
  -webkit-text-stroke: 3.6px #08080a;
  text-shadow:
    3px 3px 0 #08080a,
    6px 6px 0 #08080a,
    10px 10px 0 #08080a,
    15px 15px 0 #e60012,
    20px 20px 0 #facc15;
  animation:
    comicClimaxSlam 300ms cubic-bezier(0.12, 1.55, 0.32, 1) var(--delay) both,
    comicScreamShake 140ms steps(2, end) calc(var(--delay) + 290ms) infinite;
}

@keyframes sfxBurstPop {
  0% {
    opacity: 0;
    transform: scale(0.35) rotate(-14deg);
  }
  65% {
    opacity: 1;
    transform: scale(1.1) rotate(2deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

@keyframes sfxBurstSlam {
  0% {
    opacity: 0;
    transform: scale(1.85) rotate(-12deg);
  }
  58% {
    opacity: 1;
    transform: scale(0.92) rotate(3deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

@keyframes sfxEchoRing {
  0% {
    opacity: 0.85;
    transform: scale(0.95);
  }
  100% {
    opacity: 0;
    transform: scale(1.42) translate(-6px, -6px);
  }
}

@keyframes comicBurstTremble {
  0% {
    transform: translate(-2px, 1.5px) rotate(-1deg) scale(1.02);
  }
  100% {
    transform: translate(2px, -1.5px) rotate(1deg) scale(0.99);
  }
}

@keyframes comicScreamIn {
  0% {
    opacity: 0;
    transform: translateY(-28px) scale(0.5, 1.9);
  }
  70% {
    opacity: 1;
    transform: translateY(3px) scale(1.1, 0.92);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes comicScreamShake {
  0% {
    transform: translate(-2.5px, 2px) rotate(-2deg);
  }
  100% {
    transform: translate(2.5px, -2px) rotate(2deg);
  }
}

@keyframes comicImpactSlam {
  0% {
    opacity: 0;
    transform: scale(2.5) translateY(-24px) rotate(-12deg);
  }
  65% {
    opacity: 1;
    transform: scale(0.9, 1.12) translateY(4px) rotate(2deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0) rotate(0deg);
  }
}

@keyframes comicImpactRumble {
  0% {
    transform: translate(-3px, 2px) scale(1.03);
  }
  100% {
    transform: translate(3px, -2px) scale(0.98);
  }
}

@keyframes comicFlameIn {
  0% {
    opacity: 0;
    transform: translate(-64px, 20px) skewX(-28deg) scaleX(1.35);
  }
  70% {
    opacity: 1;
    transform: translate(5px, -3px) skewX(4deg) scaleX(0.96);
  }
  100% {
    opacity: 1;
    transform: translate(0, 0) skewX(0deg) scaleX(1);
  }
}

@keyframes comicFlameWave {
  0% {
    transform: translateY(2px) scaleY(0.97);
  }
  100% {
    transform: translateY(-5px) scaleY(1.06);
  }
}

@keyframes comicVoltIn {
  0% {
    opacity: 0;
    transform: translateY(-38px) scale(1.25, 0.7);
  }
  60% {
    opacity: 1;
    transform: translateY(4px) scale(0.95, 1.12);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes comicVoltInAlt {
  0% {
    opacity: 0;
    transform: translateY(38px) scale(1.25, 0.7);
  }
  60% {
    opacity: 1;
    transform: translateY(-4px) scale(0.95, 1.12);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes comicVoltCrackle {
  0% {
    transform: translate(-2px, -3px) skewX(-6deg);
  }
  100% {
    transform: translate(2.5px, 2px) skewX(6deg);
  }
}

@keyframes comicWaveIn {
  0% {
    opacity: 0;
    transform: translateX(58px) scale(1.3, 0.6);
  }
  65% {
    opacity: 1;
    transform: translateX(-4px) scale(0.92, 1.16);
  }
  100% {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@keyframes comicWaveBob {
  0% {
    transform: translateY(-4px) rotate(-2deg);
  }
  100% {
    transform: translateY(5px) rotate(2.5deg);
  }
}

@keyframes comicShatterIn {
  0% {
    opacity: 0;
    transform: translate(-24px, -22px) rotate(-22deg) scale(1.3);
  }
  70% {
    opacity: 1;
    transform: translate(2px, 2px) rotate(3deg) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translate(0, 0) rotate(0deg) scale(1);
  }
}

@keyframes comicShatterInAlt {
  0% {
    opacity: 0;
    transform: translate(24px, 22px) rotate(22deg) scale(1.3);
  }
  70% {
    opacity: 1;
    transform: translate(-2px, -2px) rotate(-3deg) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translate(0, 0) rotate(0deg) scale(1);
  }
}

@keyframes comicShatterFault {
  0% {
    transform: translate(-2px, -2px);
  }
  100% {
    transform: translate(2px, 2px);
  }
}

@keyframes comicClimaxSlam {
  0% {
    opacity: 0;
    transform: scale(3) rotate(-14deg);
  }
  60% {
    opacity: 1;
    transform: scale(0.88) rotate(3deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(0deg);
  }
}

.sfx-pop-enter-active {
  transition: opacity 90ms ease;
}
.sfx-pop-leave-active {
  transition:
    opacity 95ms ease-in,
    transform 110ms ease-in;
}
.sfx-pop-enter-from {
  opacity: 0;
}
.sfx-pop-leave-to {
  opacity: 0;
  transform: skewX(-18deg) rotate(-10deg) scale(0.75);
}
.manga-sfx.is-topcenter.sfx-pop-leave-to {
  transform: translateX(-50%) skewX(-18deg) rotate(-8deg) scale(0.75);
}
.manga-sfx.is-center.sfx-pop-leave-to {
  transform: translate(-50%, -50%) skewX(-18deg) rotate(-10deg) scale(0.75);
}

/* ---- Stylized Persona 5 Comic Finale Narration Box ----------------------- */
.finale-textbox {
  position: absolute;
  left: 50%;
  bottom: clamp(14px, 2.8dvh, 32px);
  z-index: 12;
  width: min(560px, calc(100% - 360px));
  min-width: 280px;
  pointer-events: none;
  transform: translateX(-50%) skewX(-11deg);
  will-change: transform, opacity;
}

.finale-textbox__tag {
  position: relative;
  z-index: 2;
  display: inline-block;
  margin-left: 16px;
  margin-bottom: -10px;
  padding: 4px 14px;
  background: #e60012;
  border: 3px solid #ffffff;
  box-shadow: 4px 4px 0 #0a0a0c;
  transform: rotate(-2deg);
}

.finale-textbox__tag span {
  display: inline-block;
  transform: skewX(8deg);
  font-family: 'Anton', 'Bebas Neue', Impact, sans-serif;
  font-style: italic;
  font-size: clamp(0.72rem, 1.15vw, 0.92rem);
  line-height: 1;
  letter-spacing: 0.16em;
  color: #ffffff;
  text-transform: uppercase;
}

.finale-textbox__body {
  position: relative;
  overflow: hidden;
  padding: clamp(12px, 1.8dvh, 18px) clamp(18px, 2.4vw, 28px) clamp(10px, 1.5dvh, 15px);
  background: #0a0a0c;
  border: 4px solid #ffffff;
  box-shadow:
    8px 8px 0 #e60012,
    12px 12px 0 rgba(0, 0, 0, 0.7);
}

.finale-textbox__halftone {
  position: absolute;
  inset: 0;
  opacity: 0.24;
  background-image: radial-gradient(circle, #e60012 1.6px, transparent 1.9px);
  background-size: 9px 9px;
  mask-image: linear-gradient(to left, #000 0%, transparent 52%);
  -webkit-mask-image: linear-gradient(to left, #000 0%, transparent 52%);
}

.finale-textbox__slashes {
  position: absolute;
  top: 0;
  right: 16px;
  bottom: 0;
  width: 34px;
  opacity: 0.85;
  background: repeating-linear-gradient(
    -24deg,
    #e60012 0 5px,
    transparent 5px 11px
  );
}

.finale-textbox__copy {
  position: relative;
  z-index: 1;
  margin: 0;
  padding-right: 36px;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  transform: skewX(11deg);
}

.finale-textbox__lead {
  font-family: 'Anton', 'Bebas Neue', Impact, sans-serif;
  font-style: italic;
  font-size: clamp(1.05rem, 1.8vw, 1.48rem);
  line-height: 1.05;
  letter-spacing: 0.08em;
  color: #facc15;
  text-shadow: 2px 2px 0 #000000;
}

.finale-textbox__sub {
  font-family: 'Anton', 'Bebas Neue', Impact, sans-serif;
  font-style: italic;
  font-size: clamp(0.88rem, 1.38vw, 1.15rem);
  line-height: 1.12;
  letter-spacing: 0.09em;
  color: #ffffff;
}

.finale-box-pop-enter-active {
  transition:
    opacity 160ms ease,
    transform 260ms cubic-bezier(0.18, 1.32, 0.36, 1);
}
.finale-box-pop-leave-active {
  transition: opacity 0ms linear;
}
.finale-box-pop-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(28px) skewX(-14deg) scale(0.92);
}
.finale-box-pop-leave-to {
  opacity: 0;
}

.intro-vignette {
  position: fixed;
  inset: 0;
  z-index: 11;
  pointer-events: none;
  background: radial-gradient(
    ellipse at center,
    transparent 62%,
    rgba(0, 0, 0, 0.5) 100%
  );
}

/* ---- Bottom Controls ----------------------------------------------------- */
/* Persona 5 Comic Skewed Parallelogram LEWATI Button */
.skip-btn {
  position: fixed;
  right: clamp(20px, 3.4vw, 44px);
  bottom: clamp(20px, 3.6dvh, 40px);
  z-index: 15;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 28px;
  background: #0f0f0f;
  color: #ffffff;
  border: 4px solid #ffffff;
  box-shadow: 6px 6px 0 #e60012;
  transform: skewX(-14deg);
  cursor: pointer;
  user-select: none;
  transition:
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 160ms ease,
    box-shadow 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.skip-btn__label,
.skip-btn__arrows {
  display: inline-block;
  transform: skewX(6deg);
  font-family: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;
  font-style: italic;
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.skip-btn__label {
  font-size: clamp(1rem, 1.8vw, 1.32rem);
}

.skip-btn__arrows {
  font-size: clamp(0.78rem, 1.25vw, 0.96rem);
  letter-spacing: -0.05em;
  color: #e60012;
  transition:
    transform 160ms cubic-bezier(0.22, 1, 0.36, 1),
    color 160ms ease;
}

.skip-btn:hover {
  background: #e60012;
  box-shadow: 8px 8px 0 #ffffff;
  transform: skewX(-14deg) translate(-3px, -3px);
}

.skip-btn:hover .skip-btn__arrows {
  color: #ffffff;
  transform: skewX(6deg) translateX(4px);
}

.skip-btn:active {
  transform: skewX(-14deg) translate(2px, 2px);
  box-shadow: 3px 3px 0 #ffffff;
}

.skip-btn:focus-visible {
  outline: 3px dashed #ffffff;
  outline-offset: 6px;
}

/* Portrait / narrow mobile: frame the 16:9 manga art cleanly & keep all comic SFX inside the stage */
@media (max-aspect-ratio: 6/5) {
  .mmv-stage {
    width: 96vw;
    height: auto;
    aspect-ratio: 16 / 9;
    border: 4px solid #ffffff;
    box-shadow: 0 0 0 4px #0f0f0f, 10px 10px 0 #e60012;
  }

  .manga-sfx.is-right {
    top: 5%;
    right: 4%;
    bottom: auto;
  }

  .manga-sfx.is-topleft {
    top: 5%;
    left: 4%;
  }

  .manga-sfx.is-left {
    top: auto;
    bottom: 8%;
    left: 4%;
  }

  .manga-sfx__echo,
  .sfx-char__glyph {
    font-size: clamp(1.7rem, 8.2vw, 3.6rem);
    -webkit-text-stroke: 2px #08080a;
  }

  .manga-sfx__echo {
    -webkit-text-stroke: 2.2px var(--sfx-accent2, #ffffff);
  }

  .sfx-char__glyph {
    text-shadow:
      2px 2px 0 #08080a,
      4px 4px 0 #08080a,
      6px 6px 0 #08080a,
      9px 9px 0 var(--sfx-accent, #e60012);
  }

  .sfx--climax .manga-sfx__echo,
  .sfx--climax .sfx-char__glyph {
    font-size: clamp(2rem, 9.6vw, 4.3rem);
    -webkit-text-stroke: 2.3px #08080a;
  }

  .sfx--climax .sfx-char__glyph {
    text-shadow:
      2px 2px 0 #08080a,
      4px 4px 0 #08080a,
      6px 6px 0 #08080a,
      9px 9px 0 #e60012,
      12px 12px 0 #facc15;
  }

  .finale-textbox {
    width: 90%;
    min-width: 0;
    bottom: 4%;
  }

  .finale-textbox__tag {
    margin-left: 10px;
    margin-bottom: -6px;
    padding: 2px 8px;
    border-width: 2px;
    box-shadow: 2px 2px 0 #0a0a0c;
  }

  .finale-textbox__tag span {
    font-size: clamp(0.48rem, 2vw, 0.72rem);
  }

  .finale-textbox__body {
    padding: 6px 12px 5px;
    border-width: 2px;
    box-shadow:
      4px 4px 0 #e60012,
      7px 7px 0 rgba(0, 0, 0, 0.7);
  }

  .finale-textbox__copy {
    padding-right: 20px;
    gap: 2px 6px;
  }

  .finale-textbox__slashes {
    right: 8px;
    width: 18px;
  }

  .finale-textbox__lead {
    font-size: clamp(0.66rem, 3vw, 1.05rem);
  }

  .finale-textbox__sub {
    font-size: clamp(0.56rem, 2.3vw, 0.86rem);
  }
}

@media (max-width: 760px) and (min-aspect-ratio: 6/5) {
  .finale-textbox {
    width: min(90%, 440px);
    min-width: 0;
    bottom: clamp(16px, 4%, 36px);
  }
}

@media (max-width: 600px) {
  .skip-btn {
    padding: 10px 20px;
    border-width: 3px;
    box-shadow: 5px 5px 0 #e60012;
  }

  .manga-strips {
    gap: 5px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .intro-overlay {
    transition: opacity 220ms ease;
    transform: none;
  }

  .intro-overlay.is-leaving {
    transform: none;
  }
}
</style>
