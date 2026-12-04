<script setup>
import { nextTick, onUnmounted, ref } from 'vue'

/**
 * Full-screen 60fps Canvas elemental transition when opening or navigating character details.
 * Elements:
 *   - 'black-fire' (Dio)     : Roaring obsidian-black flames with crimson glowing edges & rising embers
 *   - 'lightning'  (Fahmi)   : High-voltage golden branching lightning bolts, electric surge & sparks
 *   - 'dark-light' (Triztan) : Smooth black & purple-wine shattered glass fracture and shard scatter
 *   - 'water'      (Seto)    : Layered flowing sky-blue water waves, foam crests & rising bubbles
 */
const active = ref(false)
const blocking = ref(false)
const reducedFade = ref(false)
const reducedColor = ref('#e60012')
const canvasRef = ref(null)

let rafId = 0
let reducedTimers = []

const DURATION_MS = 980
const SWAP_AT = 0.46
const UNBLOCK_AT = 0.8

const ELEMENT_FALLBACK_COLOR = {
  'black-fire': '#e60012',
  lightning: '#facc15',
  'dark-light': '#88205c',
  water: '#38bdf8',
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

function easeOutCubic(t) {
  const u = 1 - clamp01(t)
  return 1 - u * u * u
}

function easeInCubic(t) {
  const u = clamp01(t)
  return u * u * u
}

function easeInOutCubic(t) {
  const u = clamp01(t)
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
}

// ---- procedural particles & geometry builders ---------------------------------
function createParticles(element, w, h) {
  const list = []
  if (element === 'black-fire') {
    for (let i = 0; i < 44; i++) {
      list.push({
        x: Math.random() * w,
        y: h * (0.3 + Math.random() * 0.9),
        vy: -(h * (0.65 + Math.random() * 0.75)),
        vx: 35 + Math.random() * 75,
        swayFreq: 2.2 + Math.random() * 2.4,
        swayAmp: 12 + Math.random() * 24,
        size: 1.6 + Math.random() * 2.8,
        phase: Math.random() * Math.PI * 2,
        hot: i % 5 === 0,
      })
    }
  } else if (element === 'lightning') {
    for (let i = 0; i < 64; i++) {
      const angle = -0.35 + (Math.random() - 0.5) * 1.1
      const speed = 420 + Math.random() * 920
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: 12 + Math.random() * 34,
        width: 1.2 + Math.random() * 2.2,
        born: Math.random() * 0.35,
      })
    }
  } else if (element === 'dark-light') {
    // Lightweight shattered-glass transition uses precomputed shards only (no extra particle storm)
    return list
  } else {
    // water bubbles
    for (let i = 0; i < 76; i++) {
      list.push({
        x: Math.random() * w,
        y: h * (0.25 + Math.random() * 1.05),
        vy: -(h * (0.55 + Math.random() * 0.85)),
        vx: 45 + Math.random() * 90,
        radius: 3 + Math.random() * 11,
        wobble: Math.random() * Math.PI * 2,
      })
    }
  }
  return list
}

function createDarkLightGeometry(w, h) {
  const spokes = w < 640 ? 10 : 12
  const impactX = w * (0.46 + Math.random() * 0.08)
  const impactY = h * (0.43 + Math.random() * 0.1)
  const maxR =
    Math.hypot(Math.max(impactX, w - impactX), Math.max(impactY, h - impactY)) + 52

  // Irregular radial spoke angles radiating from the shattered impact point
  const step = (Math.PI * 2) / spokes
  const spokeAngles = []
  for (let s = 0; s < spokes; s++) {
    spokeAngles.push(s * step + (Math.random() - 0.5) * step * 0.4)
  }

  // 4 concentric jagged fracture rings (outer ring guarantees 100% corner coverage)
  const ringConfigs = [
    { frac: 0.17, jitter: 0.045 },
    { frac: 0.4, jitter: 0.075 },
    { frac: 0.7, jitter: 0.085 },
    { frac: 1.18, jitter: 0.03 },
  ]

  const rings = ringConfigs.map((cfg, rIdx) =>
    spokeAngles.map((angle) => {
      const r =
        maxR *
        (cfg.frac +
          (rIdx === ringConfigs.length - 1
            ? Math.random() * cfg.jitter
            : (Math.random() - 0.5) * 2 * cfg.jitter))
      return {
        x: impactX + Math.cos(angle) * r,
        y: impactY + Math.sin(angle) * r,
      }
    })
  )

  // Full obsidian-black glass facets (subtle charcoal glass depth, zero colored fills)
  const palette = ['#050506', '#08080a', '#0b0b0d', '#0e0e11', '#121216']

  const shards = []
  const spokeEdges = []
  const ringEdges = []
  const centerPt = { x: impactX, y: impactY }

  // Record authentic spiderweb fracture crack edges (radial spokes + concentric rings)
  for (let s = 0; s < spokes; s++) {
    const sNext = (s + 1) % spokes
    spokeEdges.push({
      x1: centerPt.x,
      y1: centerPt.y,
      x2: rings[0][s].x,
      y2: rings[0][s].y,
      ring: 0,
    })
    for (let r = 0; r < rings.length - 1; r++) {
      spokeEdges.push({
        x1: rings[r][s].x,
        y1: rings[r][s].y,
        x2: rings[r + 1][s].x,
        y2: rings[r + 1][s].y,
        ring: r + 1,
      })
    }
    for (let r = 0; r < rings.length - 1; r++) {
      ringEdges.push({
        x1: rings[r][s].x,
        y1: rings[r][s].y,
        x2: rings[r][sNext].x,
        y2: rings[r][sNext].y,
        ring: r,
      })
    }
  }

  const pushShard = (poly, ringIdx) => {
    let cx = 0
    let cy = 0
    for (let i = 0; i < poly.length; i++) {
      cx += poly[i].x
      cy += poly[i].y
    }
    cx /= poly.length
    cy /= poly.length

    const dx = cx - impactX
    const dy = cy - impactY
    const dist = Math.hypot(dx, dy) || 1
    const distNorm = clamp01(dist / maxR)

    // Pure obsidian-black shards with subtle dark glass facet variation
    const colorIdx = Math.floor(Math.random() * palette.length)

    const pts = []
    for (let i = 0; i < poly.length; i++) {
      pts.push(poly[i].x - cx, poly[i].y - cy)
    }

    // Some inner/mid shards fly forward toward camera for subtle 3D shatter depth
    const towardCamera = ringIdx <= 2 && Math.random() < 0.36
    const pushBase = Math.min(w, h) * (towardCamera ? 0.34 : 0.18 + (1 - distNorm * 0.4) * 0.2)

    shards.push({
      cx,
      cy,
      pts,
      ring: ringIdx,
      distNorm,
      dirX: dx / dist,
      dirY: dy / dist,
      preMax: (1 - ringIdx * 0.18) * (2.2 + Math.random() * 2.2),
      push: pushBase * (0.82 + Math.random() * 0.42),
      fall: towardCamera ? h * (0.14 + Math.random() * 0.16) : h * (0.36 + Math.random() * 0.3),
      zScaleDelta: towardCamera ? 0.22 + Math.random() * 0.16 : -(0.14 + Math.random() * 0.1),
      rotSpeed: (Math.random() - 0.5) * (towardCamera ? 1.85 : 1.35),
      tumbleSpeed: 1.7 + Math.random() * 2.2,
      jitterDelay: Math.random() * 0.024,
      fill: palette[colorIdx],
      sheenBase: 0.02 + Math.random() * 0.035,
      litSide: Math.random() < 0.5 ? 0 : 1,
    })
  }

  // Ring 0: sharp triangular shards meeting at the shattered impact center
  for (let s = 0; s < spokes; s++) {
    const sNext = (s + 1) % spokes
    pushShard([centerPt, rings[0][s], rings[0][sNext]], 0)
  }

  // Rings 1..3: authentic mix of bold glass quadrilaterals & split angular shards
  for (let r = 1; r < rings.length; r++) {
    for (let s = 0; s < spokes; s++) {
      const sNext = (s + 1) % spokes
      const a = rings[r - 1][s]
      const b = rings[r - 1][sNext]
      const c = rings[r][sNext]
      const d = rings[r][s]

      const shouldSplit = r <= 2 && Math.random() < 0.42
      if (shouldSplit) {
        if (Math.random() < 0.5) {
          pushShard([a, b, c], r)
          pushShard([a, c, d], r)
          ringEdges.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y, ring: r - 1 })
        } else {
          pushShard([a, b, d], r)
          pushShard([b, c, d], r)
          ringEdges.push({ x1: b.x, y1: b.y, x2: d.x, y2: d.y, ring: r - 1 })
        }
      } else {
        pushShard([a, b, c, d], r)
      }
    }
  }

  // 22 crisp tiny glass micro-splinters bursting cleanly at shatter impact
  const splinters = []
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2
    const speed = Math.min(w, h) * (0.28 + Math.random() * 0.46)
    const len = 7 + Math.random() * 14
    const wid = 2.5 + Math.random() * 4.5
    splinters.push({
      x0: impactX + (Math.random() - 0.5) * w * 0.22,
      y0: impactY + (Math.random() - 0.5) * h * 0.22,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      fall: h * (0.25 + Math.random() * 0.28),
      rot0: Math.random() * Math.PI * 2,
      rotV: (Math.random() - 0.5) * 7,
      len,
      wid,
      purple: i % 2 === 0,
    })
  }

  return {
    impactX,
    impactY,
    maxR,
    shards,
    spokeEdges,
    ringEdges,
    splinters,
  }
}

function buildLightningBolt(x1, y1, x2, y2, displace, depth = 5) {
  let pts = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ]
  let d = displace
  for (let iter = 0; iter < depth; iter++) {
    const next = [pts[0]]
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]
      const b = pts[i + 1]
      const mx = (a.x + b.x) * 0.5
      const my = (a.y + b.y) * 0.5
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy) || 1
      const offset = (Math.random() - 0.5) * d
      next.push({ x: mx + (-dy / len) * offset, y: my + (dx / len) * offset })
      next.push(b)
    }
    pts = next
    d *= 0.56
  }
  return pts
}

function generateBoltSet(w, h) {
  const bolts = []
  const configs = [
    { x1: -w * 0.05, y1: h * 0.16, x2: w * 1.05, y2: h * 0.72, disp: Math.min(w, h) * 0.22, main: true },
    { x1: w * 0.15, y1: -h * 0.05, x2: w * 0.82, y2: h * 1.05, disp: Math.min(w, h) * 0.2, main: true },
    { x1: -w * 0.04, y1: h * 0.68, x2: w * 1.04, y2: h * 0.24, disp: Math.min(w, h) * 0.18, main: true },
  ]
  for (const cfg of configs) {
    const mainPts = buildLightningBolt(cfg.x1, cfg.y1, cfg.x2, cfg.y2, cfg.disp, 5)
    bolts.push({ pts: mainPts, main: true })
    // 2 branching forks off each main bolt
    for (let b = 0; b < 2; b++) {
      const idx = Math.floor(mainPts.length * (0.28 + b * 0.32 + Math.random() * 0.12))
      const origin = mainPts[idx]
      const angle = (Math.random() - 0.5) * 1.5 + (b === 0 ? 0.55 : -0.55)
      const branchLen = Math.min(w, h) * (0.22 + Math.random() * 0.2)
      const forkPts = buildLightningBolt(
        origin.x,
        origin.y,
        origin.x + Math.cos(angle) * branchLen,
        origin.y + Math.sin(angle) * branchLen,
        branchLen * 0.28,
        4
      )
      bolts.push({ pts: forkPts, main: false })
    }
  }
  return bolts
}

// ---- element renderers --------------------------------------------------------

/** DIO — API HITAM (Clean Graphic Obsidian-Black Flame Sweep + Blazing Crimson Rim + Refined Embers) */
function drawBlackFire(ctx, w, h, p, tSec, particles) {
  const inP = p < 0.44 ? easeOutCubic(p / 0.44) : 1
  const outP = p > 0.5 ? easeInOutCubic((p - 0.5) / 0.5) : 0
  const env = p < 0.5 ? inP : 1 - outP

  // Clean diagonal sweep from bottom-left up to top-right
  const topY = p <= 0.5 ? h * (1.14 - inP * 1.38) : -h * 0.24 - outP * h * 0.2
  const botY = p <= 0.5 ? h * 1.24 : h * (1.2 - outP * 1.54)

  // Sculptural smooth flame contour (flowing organic licks, zero jagged noise)
  const flameWave = (u, phase, ampScale = 1) => {
    const tilt = (0.5 - u) * h * 0.14 // subtle Persona-style diagonal slant
    const primary = Math.sin(u * Math.PI * 3.4 + tSec * 5.2 + phase) * 34 * ampScale
    const lick = Math.pow(0.5 + 0.5 * Math.sin(u * Math.PI * 6.2 - tSec * 7.8 + phase), 2) * -42 * ampScale
    const micro = Math.sin(u * Math.PI * 9.5 + tSec * 9.5) * 9 * ampScale
    return tilt + primary + lick + micro
  }

  const drawFlameCurtain = ({ yShift, phase, ampScale, fill, stroke, strokeW, glowCol, glowBlur }) => {
    const steps = 48
    const yTop = topY + yShift
    const yBot = botY + yShift * 0.72

    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const x = u * w
      const y = yTop + flameWave(u, phase, ampScale)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }

    if (p > 0.48) {
      for (let i = steps; i >= 0; i--) {
        const u = i / steps
        const x = u * w
        const y = yBot + flameWave(u, phase + 1.6, ampScale * 0.85)
        ctx.lineTo(x, y)
      }
    } else {
      ctx.lineTo(w, yBot + 140)
      ctx.lineTo(0, yBot + 140)
    }
    ctx.closePath()

    if (glowBlur) {
      ctx.shadowColor = glowCol
      ctx.shadowBlur = glowBlur
    }
    ctx.fillStyle = fill
    ctx.fill()

    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = strokeW
      ctx.stroke()
    }
    ctx.restore()
  }

  // 1. Layer A — Sleek blazing crimson outer flame rim
  const rimGrad = ctx.createLinearGradient(0, topY - 40, w * 0.25, botY)
  rimGrad.addColorStop(0, '#ff3b4a')
  rimGrad.addColorStop(0.22, '#e60012')
  rimGrad.addColorStop(0.65, '#7a0009')
  rimGrad.addColorStop(1, '#120305')
  drawFlameCurtain({
    yShift: -26,
    phase: 0,
    ampScale: 1.05,
    fill: rimGrad,
    glowCol: 'rgba(230, 0, 18, 0.7)',
    glowBlur: 20,
  })

  // 2. Layer B — Matte obsidian-black flame core with crisp glowing scarlet outline
  const coreGrad = ctx.createLinearGradient(0, topY, w * 0.3, botY)
  coreGrad.addColorStop(0, '#090405')
  coreGrad.addColorStop(0.45, '#050405')
  coreGrad.addColorStop(1, '#0d0305')
  drawFlameCurtain({
    yShift: 18,
    phase: 0.55,
    ampScale: 0.94,
    fill: coreGrad,
    stroke: '#ff2436',
    strokeW: 3,
    glowCol: 'rgba(255, 36, 54, 0.85)',
    glowBlur: 16,
  })

  // Subtle internal crimson ember glow breathing inside the obsidian veil at peak
  if (env > 0.15) {
    ctx.save()
    const breath = ctx.createRadialGradient(w * 0.45, h * 0.58, 10, w * 0.45, h * 0.58, Math.max(w, h) * 0.55)
    breath.addColorStop(0, `rgba(230, 0, 18, ${0.18 * env})`)
    breath.addColorStop(1, 'rgba(230, 0, 18, 0)')
    ctx.fillStyle = breath
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  }

  // 3. Refined floating crimson embers drifting cleanly upward
  ctx.save()
  for (const pt of particles) {
    const px = pt.x + pt.vx * p + Math.sin(tSec * pt.swayFreq + pt.phase) * pt.swayAmp
    const py = pt.y + pt.vy * p
    if (py < -20 || py > h + 20) continue
    const alpha = clamp01(Math.sin(p * Math.PI) * 1.15)
    if (alpha <= 0.03) continue

    ctx.beginPath()
    ctx.shadowColor = '#ff2436'
    ctx.shadowBlur = 10
    ctx.fillStyle = pt.hot
      ? `rgba(255, 228, 200, ${alpha * 0.95})`
      : `rgba(255, 48, 66, ${alpha * 0.9})`
    ctx.arc(px, py, pt.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** FAHMI — LISTRIK (High-Voltage Golden Lightning Bolts + Surge Veil + Electric Sparks) */
function drawLightning(ctx, w, h, p, boltState, particles) {
  const inP = p < 0.42 ? easeOutCubic(p / 0.42) : 1
  const outP = p > 0.5 ? easeInOutCubic((p - 0.5) / 0.5) : 0
  const env = p < 0.5 ? inP : 1 - outP

  // Diagonal dark high-voltage curtain sweeping left-to-right
  const skew = w * 0.24
  const xStart = p <= 0.5 ? -skew : -skew + outP * (w + skew * 2.2)
  const xEnd = p <= 0.5 ? -skew + inP * (w + skew * 2.2) : w + skew * 1.2

  if (xEnd > xStart) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(xStart + skew, 0)
    ctx.lineTo(xEnd + skew, 0)
    ctx.lineTo(xEnd - skew, h)
    ctx.lineTo(xStart - skew, h)
    ctx.closePath()

    const bgGrad = ctx.createLinearGradient(0, 0, w, h)
    bgGrad.addColorStop(0, '#0a0905')
    bgGrad.addColorStop(0.5, '#191405')
    bgGrad.addColorStop(1, '#09090b')
    ctx.fillStyle = bgGrad
    ctx.fill()

    // Glowing electric yellow leading & trailing edges
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 5
    ctx.shadowColor = '#facc15'
    ctx.shadowBlur = 22
    ctx.stroke()

    // Subtle radial electric storm aura inside curtain
    const aura = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.6)
    aura.addColorStop(0, `rgba(250, 204, 21, ${0.26 * env})`)
    aura.addColorStop(0.6, `rgba(234, 179, 8, ${0.1 * env})`)
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = aura
    ctx.fill()
    ctx.restore()
  }

  // Regenerate procedural bolts every ~50ms for genuine crackling lightning
  const now = performance.now()
  if (!boltState.bolts || now - boltState.lastAt > 52) {
    boltState.bolts = generateBoltSet(w, h)
    boltState.lastAt = now
  }

  const boltIntensity = clamp01(Math.sin(p * Math.PI) * 1.35)
  if (boltIntensity > 0.05) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    for (const bolt of boltState.bolts) {
      const pts = bolt.pts
      const trace = () => {
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
      }

      // Pass 1: Outer plasma glow
      trace()
      ctx.strokeStyle = `rgba(250, 204, 21, ${(bolt.main ? 0.36 : 0.22) * boltIntensity})`
      ctx.lineWidth = bolt.main ? 18 : 9
      ctx.shadowColor = '#facc15'
      ctx.shadowBlur = 24
      ctx.stroke()

      // Pass 2: Electric gold body
      trace()
      ctx.strokeStyle = `rgba(253, 224, 71, ${(bolt.main ? 0.92 : 0.72) * boltIntensity})`
      ctx.lineWidth = bolt.main ? 5.5 : 2.8
      ctx.shadowBlur = 12
      ctx.stroke()

      // Pass 3: White-hot core
      trace()
      ctx.strokeStyle = `rgba(255, 255, 255, ${(bolt.main ? 0.98 : 0.78) * boltIntensity})`
      ctx.lineWidth = bolt.main ? 2.2 : 1.1
      ctx.shadowBlur = 0
      ctx.stroke()
    }
    ctx.restore()
  }

  // Peak golden voltage discharge flash right around page swap
  const flashDist = Math.abs(p - SWAP_AT)
  if (flashDist < 0.09) {
    const flashAlpha = (1 - flashDist / 0.09) * 0.34
    ctx.fillStyle = `rgba(254, 249, 195, ${flashAlpha})`
    ctx.fillRect(0, 0, w, h)
  }

  // Streaking electric sparks
  ctx.save()
  ctx.lineCap = 'round'
  for (const sp of particles) {
    const age = p - sp.born
    if (age <= 0 || age > 0.65) continue
    const alpha = Math.sin((age / 0.65) * Math.PI)
    const x = sp.x + sp.vx * age
    const y = sp.y + sp.vy * age
    const mag = Math.hypot(sp.vx, sp.vy) || 1
    const tx = x - (sp.vx / mag) * sp.len
    const ty = y - (sp.vy / mag) * sp.len

    ctx.strokeStyle = `rgba(254, 240, 138, ${alpha})`
    ctx.lineWidth = sp.width
    ctx.shadowColor = '#facc15'
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(tx, ty)
    ctx.stroke()
  }
  ctx.restore()
}

/** TRIZTAN — KACA PECAH HITAM GARIS PURPLE WINE (Full Black Glass Panes + Crisp Purple-Wine Lines) */
function drawDarkLight(ctx, w, h, p, darkLightGeo) {
  const { impactX, impactY, maxR, shards, spokeEdges, ringEdges, splinters } = darkLightGeo

  const drawShardBody = (sh, sheenBoost, bevelAlpha) => {
    const pts = sh.pts
    const count = pts.length >> 1

    // 1. Full obsidian-black glass body
    ctx.beginPath()
    ctx.moveTo(pts[0], pts[1])
    for (let k = 1; k < count; k++) {
      ctx.lineTo(pts[k * 2], pts[k * 2 + 1])
    }
    ctx.closePath()
    ctx.fillStyle = sh.fill
    ctx.fill()

    // 2. Subtle neutral smoked-glass mirror sheen (keeps panes pure black while reading as glossy glass)
    const sheenAlpha = clamp01(sh.sheenBase + sheenBoost)
    if (sheenAlpha > 0.015) {
      ctx.beginPath()
      if (count === 4) {
        ctx.moveTo(pts[0], pts[1])
        ctx.lineTo(pts[2], pts[3])
        ctx.lineTo(pts[4], pts[5])
      } else {
        const mx = (pts[2] + pts[4]) * 0.5
        const my = (pts[3] + pts[5]) * 0.5
        ctx.moveTo(pts[0], pts[1])
        ctx.lineTo(pts[2], pts[3])
        ctx.lineTo(mx, my)
      }
      ctx.closePath()
      ctx.fillStyle = `rgba(255, 255, 255, ${sheenAlpha})`
      ctx.fill()
    }

    // 3. Crisp purple-wine glass borders + lit wine bevel edge
    if (bevelAlpha > 0.02) {
      ctx.beginPath()
      ctx.moveTo(pts[0], pts[1])
      for (let k = 1; k < count; k++) {
        ctx.lineTo(pts[k * 2], pts[k * 2 + 1])
      }
      ctx.closePath()
      ctx.strokeStyle = `rgba(136, 32, 92, ${0.92 * bevelAlpha})`
      ctx.lineWidth = 2
      ctx.stroke()

      const eIdx = sh.litSide === 0 ? 0 : 2
      const nIdx = (eIdx + 2) % pts.length
      ctx.beginPath()
      ctx.moveTo(pts[eIdx], pts[eIdx + 1])
      ctx.lineTo(pts[nIdx], pts[nIdx + 1])
      ctx.strokeStyle = `rgba(181, 56, 128, ${0.96 * bevelAlpha})`
      ctx.lineWidth = 1.6
      ctx.stroke()
    }
  }

  // Phase 1 (0.00 -> 0.46): Full black glass sweep + crisp purple-wine spiderweb cracks + micro-recoil
  if (p <= 0.46) {
    const sweepP = easeOutCubic(clamp01(p / 0.24))
    const preP = p > 0.36 ? easeInCubic((p - 0.36) / 0.1) : 0
    const crackP = clamp01((p - 0.09) / 0.33)

    ctx.save()
    if (sweepP < 0.999) {
      ctx.beginPath()
      ctx.arc(impactX, impactY, Math.max(2, sweepP * maxR * 1.15), 0, Math.PI * 2)
      ctx.clip()
    }

    // Purple-wine seam backing gleams through hairline cracks right before shattering
    ctx.fillStyle = preP > 0 ? '#88205c' : '#050506'
    ctx.fillRect(-50, -50, w + 100, h + 100)

    // Draw all full-black glass shards with purple-wine borders
    for (let i = 0; i < shards.length; i++) {
      const sh = shards[i]
      const preShift = preP * sh.preMax
      const lockScale = preP > 0 ? 1 : 1.006
      ctx.save()
      ctx.translate(sh.cx + sh.dirX * preShift, sh.cy + sh.dirY * preShift)
      if (lockScale !== 1) ctx.scale(lockScale, lockScale)
      drawShardBody(sh, preP * 0.025, 0.32 + crackP * 0.68)
      ctx.restore()
    }

    // Crisp purple-wine spiderweb fracture lines shooting out from impact point
    if (crackP > 0) {
      ctx.beginPath()
      for (let i = 0; i < spokeEdges.length; i++) {
        const e = spokeEdges[i]
        const edgeT = easeOutCubic(clamp01((crackP * 1.35 - e.ring * 0.22) / 0.36))
        if (edgeT <= 0) continue
        ctx.moveTo(e.x1, e.y1)
        ctx.lineTo(e.x1 + (e.x2 - e.x1) * edgeT, e.y1 + (e.y2 - e.y1) * edgeT)
      }
      for (let i = 0; i < ringEdges.length; i++) {
        const e = ringEdges[i]
        const edgeT = easeOutCubic(clamp01((crackP * 1.25 - (0.2 + e.ring * 0.24)) / 0.34))
        if (edgeT <= 0) continue
        ctx.moveTo(e.x1, e.y1)
        ctx.lineTo(e.x1 + (e.x2 - e.x1) * edgeT, e.y1 + (e.y2 - e.y1) * edgeT)
      }

      // Batched purple-wine crack stroke + bright wine core (zero shadowBlur)
      ctx.strokeStyle = `rgba(136, 32, 92, ${0.88 * crackP})`
      ctx.lineWidth = 4
      ctx.stroke()

      ctx.strokeStyle = `rgba(181, 56, 128, ${0.98 * crackP})`
      ctx.lineWidth = 1.6
      ctx.stroke()
    }

    // Clean crisp purple-wine leading edge on the rapid initial sweep
    if (sweepP < 0.99) {
      const r = sweepP * maxR * 1.15
      ctx.beginPath()
      ctx.arc(impactX, impactY, r, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(136, 32, 92, ${(1 - sweepP) * 0.9})`
      ctx.lineWidth = 3.2
      ctx.stroke()
    }

    ctx.restore()
    return
  }

  // Phase 2 (0.46 -> 1.00): Dramatic smooth full-black glass shatter with purple-wine edges
  for (let i = 0; i < shards.length; i++) {
    const sh = shards[i]
    const delay = sh.ring * 0.032 + sh.jitterDelay
    const t = clamp01((p - 0.46 - delay) / 0.42)
    if (t >= 1) continue

    const burst = easeOutCubic(t)
    const drop = easeInCubic(t)
    const alpha = t < 0.64 ? 1 : 1 - easeInCubic((t - 0.64) / 0.36)
    if (alpha <= 0.01) continue

    const x = sh.cx + sh.dirX * (sh.preMax + sh.push * burst)
    const y = sh.cy + sh.dirY * (sh.preMax + sh.push * 0.56 * burst) + sh.fall * drop
    const rot = sh.rotSpeed * t
    const tumble = Math.cos(t * sh.tumbleSpeed)
    const scaleBase = t === 0 ? 1 : 1 + sh.zScaleDelta * burst
    const scaleX = scaleBase * (0.62 + 0.38 * Math.abs(tumble))
    const scaleY = scaleBase

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    if (rot !== 0) ctx.rotate(rot)
    ctx.scale(scaleX, scaleY)
    drawShardBody(sh, (1 - Math.abs(tumble)) * 0.065, 0.95)
    ctx.restore()
  }

  // Lightweight burst of 22 tiny black glass micro-splinters with purple-wine borders
  const sT = clamp01((p - 0.46) / 0.46)
  if (sT > 0 && sT < 1) {
    const sBurst = easeOutCubic(sT)
    const sDrop = easeInCubic(sT)
    const sAlpha = sT < 0.55 ? 0.94 : 0.94 * (1 - (sT - 0.55) / 0.45)

    ctx.save()
    ctx.globalAlpha = sAlpha
    for (let i = 0; i < splinters.length; i++) {
      const sp = splinters[i]
      const x = sp.x0 + sp.vx * sBurst
      const y = sp.y0 + sp.vy * sBurst + sp.fall * sDrop
      const rot = sp.rot0 + sp.rotV * sT

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      ctx.beginPath()
      ctx.moveTo(0, -sp.len)
      ctx.lineTo(sp.wid, sp.len * 0.45)
      ctx.lineTo(-sp.wid * 0.7, sp.len * 0.65)
      ctx.closePath()
      ctx.fillStyle = '#09090b'
      ctx.fill()
      ctx.strokeStyle = '#b53880'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
}

/** SETO — AIR (Layered Crystalline Sky-Blue Water Waves + Rising Bubbles) */
function drawWater(ctx, w, h, p, tSec, particles) {
  const inP = p < 0.45 ? easeOutCubic(p / 0.45) : 1
  const outP = p > 0.5 ? easeInOutCubic((p - 0.5) / 0.5) : 0

  // Water level surges smoothly up from bottom (cover), then washes up/away cleanly (reveal)
  const crestBaseY = p <= 0.5 ? h * (1.16 - inP * 1.42) : -h * 0.26 - outP * h * 0.22
  const drainBaseY = p <= 0.5 ? h * 1.25 : h * (1.22 - outP * 1.56)

  const drawWave = ({ yShift, amp, freq, speed, gradStops, foam = false }) => {
    const steps = 42
    const topY = crestBaseY + yShift
    const botY = drainBaseY + yShift * 0.7

    ctx.save()
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const x = u * w
      const wave =
        Math.sin(u * Math.PI * freq + tSec * speed) * amp +
        Math.cos(u * Math.PI * (freq * 1.6) - tSec * speed * 0.7) * (amp * 0.42)
      // Slight diagonal surge tilt (lower on right, higher on left)
      const tilt = (u - 0.5) * h * 0.12
      const y = topY + wave + tilt
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }

    if (p > 0.48) {
      for (let i = steps; i >= 0; i--) {
        const u = i / steps
        const x = u * w
        const wave =
          Math.sin(u * Math.PI * (freq + 0.8) - tSec * speed * 0.9) * amp +
          Math.cos(u * Math.PI * (freq * 1.4) + tSec * speed * 0.6) * (amp * 0.4)
        const tilt = (u - 0.5) * h * 0.1
        ctx.lineTo(x, botY + wave + tilt)
      }
    } else {
      ctx.lineTo(w, botY + 120)
      ctx.lineTo(0, botY + 120)
    }
    ctx.closePath()

    const g = ctx.createLinearGradient(0, topY - 40, w * 0.35, botY)
    for (const [stop, color] of gradStops) g.addColorStop(stop, color)
    ctx.fillStyle = g
    ctx.fill()

    if (foam) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)'
      ctx.lineWidth = 4
      ctx.shadowColor = '#7dd3fc'
      ctx.shadowBlur = 14
      ctx.stroke()
    }
    ctx.restore()
  }

  // Layer 1: Deep ocean backdrop wave
  drawWave({
    yShift: -42,
    amp: 28,
    freq: 3.2,
    speed: 4.5,
    gradStops: [
      [0, 'rgba(56, 189, 248, 0.9)'],
      [0.35, 'rgba(3, 105, 161, 0.96)'],
      [1, 'rgba(8, 47, 73, 0.98)'],
    ],
  })

  // Layer 2: Vibrant sky-blue mid surge wave
  drawWave({
    yShift: 6,
    amp: 34,
    freq: 3.8,
    speed: -5.4,
    gradStops: [
      [0, 'rgba(125, 211, 252, 0.92)'],
      [0.35, 'rgba(14, 165, 233, 0.95)'],
      [1, 'rgba(12, 74, 110, 0.98)'],
    ],
    foam: true,
  })

  // Layer 3: Translucent crystal-cyan front wave with glossy white crest
  drawWave({
    yShift: 52,
    amp: 26,
    freq: 4.4,
    speed: 6.2,
    gradStops: [
      [0, 'rgba(186, 230, 253, 0.72)'],
      [0.35, 'rgba(56, 189, 248, 0.85)'],
      [1, 'rgba(2, 132, 199, 0.92)'],
    ],
    foam: true,
  })

  // Rising glossy water bubbles & droplets
  ctx.save()
  for (const b of particles) {
    const bx = b.x + b.vx * p + Math.sin(tSec * 5 + b.wobble) * 14
    const by = b.y + b.vy * p
    if (by < -30 || by > h + 30) continue
    const alpha = clamp01(Math.sin(p * Math.PI) * 1.15)
    if (alpha <= 0.02) continue

    ctx.beginPath()
    ctx.arc(bx, by, b.radius, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(186, 230, 253, ${0.2 * alpha})`
    ctx.fill()
    ctx.strokeStyle = `rgba(224, 242, 254, ${0.78 * alpha})`
    ctx.lineWidth = 1.6
    ctx.stroke()

    // Specular droplet glint
    ctx.beginPath()
    ctx.arc(bx - b.radius * 0.32, by - b.radius * 0.32, Math.max(1.2, b.radius * 0.24), 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * alpha})`
    ctx.fill()
  }
  ctx.restore()
}

// ---- public trigger API -------------------------------------------------------
function clearReducedTimers() {
  for (const id of reducedTimers) clearTimeout(id)
  reducedTimers = []
}

async function play(element = 'black-fire', onMidpoint, onDone) {
  // Cancel any in-flight animation cleanly
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  clearReducedTimers()

  const safeElement = ELEMENT_FALLBACK_COLOR[element] ? element : 'black-fire'
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (prefersReduced) {
    reducedColor.value = ELEMENT_FALLBACK_COLOR[safeElement]
    active.value = true
    blocking.value = true
    reducedFade.value = true
    reducedTimers.push(
      setTimeout(() => {
        onMidpoint?.()
        reducedFade.value = false
      }, 150),
      setTimeout(() => {
        blocking.value = false
        active.value = false
        onDone?.()
      }, 320)
    )
    return
  }

  active.value = true
  blocking.value = true
  await nextTick()

  const canvas = canvasRef.value
  if (!canvas) {
    onMidpoint?.()
    blocking.value = false
    active.value = false
    onDone?.()
    return
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    onMidpoint?.()
    blocking.value = false
    active.value = false
    onDone?.()
    return
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  let w = window.innerWidth
  let h = window.innerHeight
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const particles = createParticles(safeElement, w, h)
  let darkLightGeo = safeElement === 'dark-light' ? createDarkLightGeometry(w, h) : null
  const boltState = { bolts: null, lastAt: 0 }
  const startTime = performance.now()
  let swapped = false

  function frame(now) {
    const elapsed = now - startTime
    const p = clamp01(elapsed / DURATION_MS)
    const tSec = elapsed / 1000

    if (!swapped && p >= SWAP_AT) {
      swapped = true
      onMidpoint?.()
    }
    if (blocking.value && p >= UNBLOCK_AT) {
      blocking.value = false
    }

    // Handle viewport resize mid-transition gracefully
    if (window.innerWidth !== w || window.innerHeight !== h) {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (safeElement === 'dark-light') {
        darkLightGeo = createDarkLightGeometry(w, h)
      }
    }

    ctx.clearRect(0, 0, w, h)

    if (safeElement === 'black-fire') {
      drawBlackFire(ctx, w, h, p, tSec, particles)
    } else if (safeElement === 'lightning') {
      drawLightning(ctx, w, h, p, boltState, particles)
    } else if (safeElement === 'dark-light') {
      drawDarkLight(ctx, w, h, p, darkLightGeo)
    } else {
      drawWater(ctx, w, h, p, tSec, particles)
    }

    if (p < 1) {
      rafId = requestAnimationFrame(frame)
    } else {
      rafId = 0
      blocking.value = false
      active.value = false
      onDone?.()
    }
  }

  rafId = requestAnimationFrame(frame)
}

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId)
  clearReducedTimers()
})

defineExpose({ play })
</script>

<template>
  <div
    v-if="active"
    class="elemental-overlay"
    :class="{ 'is-blocking': blocking }"
    aria-hidden="true"
  >
    <canvas ref="canvasRef" class="elemental-canvas"></canvas>
    <div
      v-if="reducedFade"
      class="reduced-curtain"
      :style="{ '--curtain-color': reducedColor }"
    ></div>
  </div>
</template>

<style scoped>
.elemental-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  pointer-events: none;
  overflow: hidden;
}

.elemental-overlay.is-blocking {
  pointer-events: auto;
}

.elemental-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.reduced-curtain {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 50%, var(--curtain-color), #0f0f0f 75%);
  opacity: 0.92;
  transition: opacity 160ms ease;
}
</style>
