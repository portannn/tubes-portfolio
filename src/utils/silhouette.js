/**
 * Builds a Persona-style silhouette (black figure, white outline) out of a character picture,
 * so the "mystery" state of a card has the same shape as the real image.
 *
 * How the figure is separated from the picture:
 *  - a PNG with real transparency: the alpha channel is the figure;
 *  - otherwise a flat background is assumed. Its colour is the median of the border pixels, and
 *    the regions of that colour that touch the border are background. A region only counts if it
 *    is a decent size next to the biggest one: a small patch of the same colour that happens to
 *    touch the edge (a red glove cut by the frame, on a red background) belongs to the figure.
 *    Areas of that colour not touching the border at all always stay part of the figure.
 *    If the result is not plausible, the colour tolerance is widened a couple of times (soft
 *    gradients in the background) before giving up.
 *
 * It returns null when no plausible result is found (a busy photo background, say), and the
 * caller falls back to the generic bust silhouette.
 *
 * Result: { src, ar, hx, hy, coverage }
 *   src       object URL of the silhouette PNG (same aspect ratio as the original picture)
 *   ar        aspect ratio, width / height
 *   hx, hy    where a "?" should sit, in % of the picture (over the head)
 *   coverage  share of the picture covered by the figure (0..1)
 * Revoke `src` with URL.revokeObjectURL when it is no longer needed.
 */

const MAX_SIZE = 512
const FILL = [15, 15, 15] // --ink
const OUTLINE = '#f5f5f5' // --paper

// A believable figure covers a fair part of the frame but never all of it, and it does not
// run along most of the border (a person is cropped by one or two edges, not all four).
const MIN_COVERAGE = 0.06
const MAX_COVERAGE = 0.8
const MAX_BORDER_FIGURE = 0.55

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`could not load ${url}`))
    img.src = url
  })
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

/**
 * Smooths the staircase edge of a binary mask: blur it a little, then push the result back
 * through a soft threshold. Returns 0..255 alpha values with clean anti-aliased edges.
 */
function smoothAlpha(isBg, w, h, radius = 2) {
  const n = w * h
  const a = new Float32Array(n)
  for (let i = 0; i < n; i++) a[i] = isBg[i] ? 0 : 1
  const tmp = new Float32Array(n)
  const size = radius * 2 + 1
  for (let pass = 0; pass < 2; pass++) {
    // horizontal box blur
    for (let y = 0; y < h; y++) {
      const row = y * w
      let sum = 0
      for (let x = -radius; x <= radius; x++) sum += a[row + Math.min(w - 1, Math.max(0, x))]
      for (let x = 0; x < w; x++) {
        tmp[row + x] = sum / size
        sum += a[row + Math.min(w - 1, x + radius + 1)] - a[row + Math.max(0, x - radius)]
      }
    }
    // vertical box blur
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let y = -radius; y <= radius; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum / size
        sum += tmp[Math.min(h - 1, y + radius + 1) * w + x] - tmp[Math.max(0, y - radius) * w + x]
      }
    }
  }
  const alpha = new Uint8ClampedArray(n)
  for (let i = 0; i < n; i++) {
    const t = Math.min(1, Math.max(0, (a[i] - 0.3) / 0.4)) // soft threshold between 0.3 and 0.7
    alpha[i] = Math.round(t * t * (3 - 2 * t) * 255)
  }
  return alpha
}

/** Flood the background in from the border; see the file comment. Returns a 0/1 mask (1 = background). */
function floodBackground(pixels, w, h, border, ref, tol, minRegion) {
  const n = w * h
  const tol2 = tol * tol
  const near = (i) => {
    const dr = pixels[i * 4] - ref[0]
    const dg = pixels[i * 4 + 1] - ref[1]
    const db = pixels[i * 4 + 2] - ref[2]
    return dr * dr + dg * dg + db * db <= tol2
  }

  const label = new Int32Array(n)
  const sizes = [0] // sizes[label id]
  const stack = new Int32Array(n)
  for (const seed of border) {
    if (label[seed] || !near(seed)) continue
    const id = sizes.length
    sizes.push(0)
    let top = 0
    label[seed] = id
    stack[top++] = seed
    while (top > 0) {
      const i = stack[--top]
      sizes[id]++
      const x = i % w
      const y = (i - x) / w
      if (x > 0 && !label[i - 1] && near(i - 1)) (label[i - 1] = id), (stack[top++] = i - 1)
      if (x < w - 1 && !label[i + 1] && near(i + 1)) (label[i + 1] = id), (stack[top++] = i + 1)
      if (y > 0 && !label[i - w] && near(i - w)) (label[i - w] = id), (stack[top++] = i - w)
      if (y < h - 1 && !label[i + w] && near(i + w)) (label[i + w] = id), (stack[top++] = i + w)
    }
  }

  const biggest = Math.max(0, ...sizes)
  const isBg = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    if (label[i] && sizes[label[i]] >= biggest * minRegion) isBg[i] = 1
  }
  return isBg
}

/** Coverage of the figure and the share of border pixels that are figure. */
function measure(isBg, w, h, border) {
  const n = w * h
  let figure = 0
  for (let i = 0; i < n; i++) if (!isBg[i]) figure++
  let onBorder = 0
  for (const i of border) if (!isBg[i]) onBorder++
  return { coverage: figure / n, borderFigure: onBorder / border.length }
}

const plausible = (m) =>
  m.coverage >= MIN_COVERAGE && m.coverage <= MAX_COVERAGE && m.borderFigure <= MAX_BORDER_FIGURE

export async function buildSilhouette(url, { tolerance = 28, minRegion = 0.1, outline = 0.008 } = {}) {
  let img
  try {
    img = await loadImage(url)
  } catch {
    return null
  }

  const ar = img.naturalWidth / img.naturalHeight
  if (!Number.isFinite(ar) || !ar) return null
  const scale = Math.min(1, MAX_SIZE / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(8, Math.round(img.naturalWidth * scale))
  const h = Math.max(8, Math.round(img.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)

  let pixels
  try {
    pixels = ctx.getImageData(0, 0, w, h).data
  } catch {
    return null // tainted canvas: the picture comes from another origin without CORS
  }

  const n = w * h
  const border = []
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x)
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1)

  let transparent = 0
  for (let i = 0; i < n; i++) if (pixels[i * 4 + 3] < 24) transparent++

  let isBg = null
  let stats = null

  if (transparent / n > 0.05) {
    // cut-out with real transparency: alpha is the mask
    isBg = new Uint8Array(n)
    for (let i = 0; i < n; i++) isBg[i] = pixels[i * 4 + 3] < 128 ? 1 : 0
    stats = measure(isBg, w, h, border)
    if (!plausible(stats)) return null
  } else {
    // flat background: reference colour = median of the border pixels
    const ref = [0, 1, 2].map((c) => median(border.map((i) => pixels[i * 4 + c])))
    for (const tol of [tolerance, tolerance * 1.7, tolerance * 2.5]) {
      const candidate = floodBackground(pixels, w, h, border, ref, tol, minRegion)
      const m = measure(candidate, w, h, border)
      if (plausible(m)) {
        isBg = candidate
        stats = m
        break
      }
    }
    if (!isBg) return null
  }

  // ---- figure extent and head position --------------------------------------------------
  const rowCount = new Uint32Array(h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) if (!isBg[y * w + x]) rowCount[y]++
  }
  const rowMin = Math.max(2, Math.round(w * 0.01)) // ignore stray specks above the head
  let minY = -1
  let maxY = -1
  for (let y = 0; y < h; y++) {
    if (rowCount[y] >= rowMin) {
      minY = y
      break
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    if (rowCount[y] >= rowMin) {
      maxY = y
      break
    }
  }
  if (minY < 0 || maxY <= minY) return null

  // head: horizontal centre of the figure in the top 40% of its height, "?" 28% down from the top
  const figH = maxY - minY
  const bandEnd = Math.min(h - 1, Math.round(minY + figH * 0.4))
  let sumX = 0
  let cnt = 0
  for (let y = minY; y <= bandEnd; y++) {
    for (let x = 0; x < w; x++) {
      if (!isBg[y * w + x]) {
        sumX += x
        cnt++
      }
    }
  }
  const hx = ((cnt ? sumX / cnt : w / 2) / w) * 100
  const hy = ((minY + figH * 0.28) / h) * 100

  // ---- render: white outline underneath, ink fill on top -------------------------------
  const mask = document.createElement('canvas')
  mask.width = w
  mask.height = h
  const mctx = mask.getContext('2d')
  const out = mctx.createImageData(w, h)
  const alpha = smoothAlpha(isBg, w, h)
  for (let i = 0; i < n; i++) {
    out.data[i * 4] = FILL[0]
    out.data[i * 4 + 1] = FILL[1]
    out.data[i * 4 + 2] = FILL[2]
    out.data[i * 4 + 3] = alpha[i]
  }
  mctx.putImageData(out, 0, 0)

  const white = document.createElement('canvas')
  white.width = w
  white.height = h
  const wctx = white.getContext('2d')
  wctx.drawImage(mask, 0, 0)
  wctx.globalCompositeOperation = 'source-in'
  wctx.fillStyle = OUTLINE
  wctx.fillRect(0, 0, w, h)

  const result = document.createElement('canvas')
  result.width = w
  result.height = h
  const rctx = result.getContext('2d')
  const radius = Math.max(2, Math.round(Math.max(w, h) * outline))
  for (let a = 0; a < 360; a += 20) {
    const rad = (a * Math.PI) / 180
    rctx.drawImage(white, Math.cos(rad) * radius, Math.sin(rad) * radius)
  }
  rctx.drawImage(mask, 0, 0)

  const blob = await new Promise((resolve) => result.toBlob(resolve, 'image/png'))
  if (!blob) return null

  return { src: URL.createObjectURL(blob), ar, hx, hy, coverage: stats.coverage }
}
