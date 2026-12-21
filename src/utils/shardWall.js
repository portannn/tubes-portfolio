/**
 * The cracked wall of the welcome screen, as plain geometry (no Vue, no DOM).
 *
 * The wall is one sheet cut into pieces, like a broken window. Pieces name their corners
 * instead of repeating coordinates, and neighbours share them: move one corner in CORNERS and
 * every piece around it follows, so the wall can never show an empty gap. Four of the cuts are
 * holes, one per team member. The cracks run out from IMPACT, where the calling card hit.
 *
 * Units: the screen shows 0..1000 across and 0..880 down. The wall goes past the top, the right
 * and the bottom on purpose, so it runs off the screen. Its left side is the broken edge.
 */
export const WALL = { width: 1000, height: 880 }
export const IMPACT = [516, 384]

// prettier-ignore
const CORNERS = {
  // above the screen
  t0: [292, -84], t1: [462, -66], t2: [618, -92], t3: [846, -70], t4: [1050, -88],
  // below the screen
  u0: [30, 952], u1: [330, 968], u2: [616, 940], u3: [840, 972], u4: [1050, 946],
  // broken left edge, top to bottom
  l0: [256, -58], l1: [222, 60], l2: [254, 112], l3: [190, 204], l4: [208, 254], l5: [124, 358],
  l6: [152, 408], l7: [72, 522], l8: [98, 574], l9: [26, 692], l10: [56, 748], l11: [-14, 866],
  // hole top left
  a1: [322, -20], a2: [462, -34], a3: [574, -16], a4: [556, 128], a5: [498, 342], a6: [374, 400],
  a7: [250, 318], a8: [276, 176], a9: [306, 52],
  // hole top right
  b1: [668, -14], b2: [846, -36], b3: [1050, -18], b4: [1050, 276], b5: [902, 338], b6: [716, 342],
  b7: [588, 368], b8: [632, 196], b9: [656, 60],
  // hole bottom left
  c1: [466, 450], c2: [506, 536], c3: [548, 648], c4: [556, 790], c5: [580, 902], c6: [330, 926],
  c7: [62, 896], c8: [134, 712], c9: [246, 552], c10: [346, 502],
  // hole bottom right
  d1: [602, 464], d2: [678, 456], d3: [852, 430], d4: [1050, 346], d5: [1050, 906], d6: [852, 930],
  d7: [676, 902], d8: [656, 776], d9: [638, 672], d10: [616, 560],
  // around the impact
  i0: [424, 436], i1: [478, 396], i2: [512, 388], i3: [534, 408], i4: [520, 446], i5: [566, 424],
  i6: [530, 326], i7: [550, 362],
  // inside the four arms of the wall: left, top, right, bottom
  w1: [306, 466], w2: [226, 428], w3: [176, 534], m1: [604, 252], m2: [606, 60],
  r1: [744, 404], r2: [838, 378], n1: [562, 546], n2: [590, 690],
}

// Every outline below runs clockwise.
const HOLE_CORNERS = [
  'a1 a2 a3 a4 a5 a6 a7 a8 a9',
  'b1 b2 b3 b4 b5 b6 b7 b8 b9',
  'c1 c2 c3 c4 c5 c6 c7 c8 c9 c10',
  'd1 d2 d3 d4 d5 d6 d7 d8 d9 d10',
]

// prettier-ignore
const PIECE_CORNERS = [
  // along the top
  't0 t1 a2 a1', 't1 t2 a3 a2', 't2 t3 b2 b1', 't3 t4 b3 b2',
  // left of the first hole
  'l0 t0 a1 a9 l1', 'l1 a9 a8 l2', 'l2 a8 a7 l4 l3',
  // left arm
  'l4 a7 w2 l6 l5', 'a7 a6 w1 w2', 'a6 a5 i1 i0 w1', 'w2 w1 c10 c9 w3', 'w1 i0 c1 c10',
  'l6 w2 w3 l8 l7', 'l8 w3 c9 c8 l10 l9', 'l10 c8 c7 u0 l11',
  // top arm
  't2 b1 m2 a3', 'b1 b9 m2', 'm2 b9 b8 m1 a4 a3', 'a4 m1 i6 a5', 'm1 b8 b7 i7 i6',
  // around the impact
  'a5 i6 i2 i1', 'i6 i7 i3 i2', 'i7 b7 i5 i3', 'i3 i5 d1 i4', 'i1 i2 i3 i4 c1', 'i1 c1 i0',
  // right arm
  'b7 b6 r1 d2 d1 i5', 'b6 b5 r2 r1', 'r1 r2 d3 d2', 'b5 b4 d4 d3 r2',
  // bottom arm
  'c1 i4 n1 c2', 'i4 d1 d10 n1', 'c2 n1 n2 c4 c3', 'n1 d10 d9 n2', 'n2 d9 d8 c4', 'c4 d8 d7 u2 c5',
  // along the bottom
  'c7 c6 u1 u0', 'c6 c5 u2 u1', 'd7 d6 u3 u2', 'd6 d5 u4 u3',
]

// thin cracks that do not go all the way through, on the piece they belong to
const HAIRLINES = {
  'l4 a7 w2 l6 l5': 'M250 318L224 344L228 372L204 392',
  'l6 w2 w3 l8 l7': 'M152 408L178 440L172 462',
  'a7 a6 w1 w2': 'M374 400L346 416L344 434',
  'l8 w3 c9 c8 l10 l9': 'M98 574L132 584L140 612L166 620',
  'w2 w1 c10 c9 w3': 'M306 466L276 478L262 500',
  'b7 b6 r1 d2 d1 i5': 'M716 342L706 372L716 392',
  'b5 b4 d4 d3 r2': 'M852 430L864 400L884 392M1000 312L962 332L950 356',
  'c4 d8 d7 u2 c5': 'M656 776L630 800L636 828L618 846',
  'm2 b9 b8 m1 a4 a3': 'M556 128L584 150L580 176',
  'n2 d9 d8 c4': 'M590 690L606 712L600 734',
  'l10 c8 c7 u0 l11': 'M134 712L104 742L108 776L84 800',
  'l2 a8 a7 l4 l3': 'M276 176L252 190L256 214',
  'a6 a5 i1 i0 w1': 'M424 436L400 430L382 442',
}

// the card is stuck behind these two: they are painted in front of it
const IN_FRONT_OF_CARD = ['c1 i4 n1 c2', 'i4 d1 d10 n1']

/** The cut pattern by corner name, for the tests. */
export const MESH = { corners: CORNERS, pieces: PIECE_CORNERS, holes: HOLE_CORNERS }

// ---- helpers ------------------------------------------------------------------------------

const corners = (names) => names.split(' ').map((name) => CORNERS[name])
const next = (list, i) => list[(i + 1) % list.length]

// "random" numbers that are the same on every load, so the wall always breaks the same way
function randomFrom(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Corners as an SVG path. */
const toPath = (points) => `M${points.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L')}Z`

/** Corners as a CSS polygon(), in % of `box`. */
export const toPolygon = (points, box) =>
  `polygon(${points
    .map(([x, y]) => [((x - box.x) / box.width) * 100, ((y - box.y) / box.height) * 100])
    .map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
    .join(', ')})`

function centreOf(points) {
  const sum = points.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0])
  return [sum[0] / points.length, sum[1] / points.length]
}

/** Width (k = 0) or height (k = 1) of an outline. */
function spanOf(points, k) {
  const values = points.map((point) => point[k])
  return Math.max(...values) - Math.min(...values)
}

/** Moves every side of an outline inwards by its own distance (negative = outwards). */
function inset(points, distances) {
  const sides = points.map(([x, y], i) => {
    const [x2, y2] = next(points, i)
    const length = Math.hypot(x2 - x, y2 - y)
    const dx = (x2 - x) / length
    const dy = (y2 - y) / length
    return { x: x - dy * distances[i], y: y + dx * distances[i], dx, dy }
  })
  // the new corners are where neighbouring sides meet again
  return sides.map((b, i) => {
    const a = sides[(i + sides.length - 1) % sides.length]
    const cross = a.dx * b.dy - a.dy * b.dx
    if (Math.abs(cross) < 0.05) return [b.x, b.y] // almost one straight line
    const t = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / cross
    return [a.x + a.dx * t, a.y + a.dy * t]
  })
}

// how thick the wall is, and in which direction we see its side
const DEPTH = [9, 12]

/** A slab of wall: its face, and the sides we see in a lighter and a darker tone. */
function slab(points, [dx, dy] = DEPTH) {
  const light = []
  const dark = []
  points.forEach(([x, y], i) => {
    const [x2, y2] = next(points, i)
    const outX = y2 - y
    const outY = x - x2
    if (outX * dx + outY * dy <= 0) return // this side faces away from us
    const side = toPath([[x, y], [x2, y2], [x2 + dx, y2 + dy], [x + dx, y + dy]])
    ;(Math.abs(outX) > Math.abs(outY) ? light : dark).push(side)
  })
  const [x, y] = centreOf(points)
  return { x, y, face: toPath(points), light: light.join(''), dark: dark.join('') }
}

// ---- pieces -------------------------------------------------------------------------------

const rims = new Set(
  HOLE_CORNERS.flatMap((names) => {
    const list = names.split(' ')
    return list.map((name, i) => `${next(list, i)} ${name}`)
  })
)

const pieces = PIECE_CORNERS.map((names, index) => {
  const random = randomFrom(index + 11)
  const list = names.split(' ')
  // cracks are 5 to 13 units wide; the rim of a hole and the outer edge stay where they are
  const gaps = list.map((name, i) => {
    const side = `${name} ${next(list, i)}`
    const isOuterSide = /^[ltu]\d+ [ltu]\d+$/.test(side)
    return rims.has(side) || isOuterSide ? 0 : 2.5 + random() * 4
  })
  const points = inset(corners(names), gaps)
  const piece = slab(points)
  // its share of the broken edge on the left, which gets a white outline
  const broken = points.flatMap((point, i) =>
    list[i][0] === 'l' && /^[lu]/.test(next(list, i)) ? [toPath([point, next(points, i)])] : []
  )
  return {
    ...piece,
    id: names,
    edge: broken.join(''),
    hairline: HAIRLINES[names],
    tone: Math.floor(random() * 3),
    distance: Math.hypot(piece.x - IMPACT[0], piece.y - IMPACT[1]),
    // scaled up this much, a piece overlaps its neighbours and the cracks are closed
    closed: 1 + 18 / Math.min(...[0, 1].map((k) => spanOf(points, k))),
  }
  // a piece has to cover the side of its upper-left neighbour, so paint them in that order
}).sort((a, b) => a.x * DEPTH[0] + a.y * DEPTH[1] - (b.x * DEPTH[0] + b.y * DEPTH[1]))

export const PIECES = pieces.filter((piece) => !IN_FRONT_OF_CARD.includes(piece.id))
export const FRONT_PIECES = pieces.filter((piece) => IN_FRONT_OF_CARD.includes(piece.id))

/** The whole broken edge as one line. It closes the corners between the outlines of the pieces. */
export const EDGE = toPath(corners('l0 l1 l2 l3 l4 l5 l6 l7 l8 l9 l10 l11 u0')).slice(0, -1)

// ---- holes --------------------------------------------------------------------------------

const { a5, a6, a7, b4, b5, b6, b7, c2, c3, c4, c5, c6, c7, c8, d5, d6, d7, d8, d9, d10 } = CORNERS

// What cuts a revealed member off. The lower rim of the hole stays, the upper side is open, so
// hair, hats and ears come out over the wall.
const LEAN_OUT = [
  [[620, -90], [640, 120], a5, a6, a7, [190, 240], [170, -90]],
  [[1120, -90], [1120, 262], b4, b5, b6, b7, [500, 230], [500, -90]],
  [[580, 300], [560, 470], c2, c3, c4, c5, c6, c7, c8, [60, 500], [100, 300]],
  [[1120, 200], [1120, 906], d5, d6, d7, d8, d9, d10, [560, 420], [600, 200]],
]

const UNDER_THE_RIM = 18 // the hole's contents go this far under the wall around it
const SHADOW = [20, 26] // hard shadow the wall throws into the hole

export const HOLES = HOLE_CORNERS.map((names, index) => {
  const random = randomFrom(index + 71)
  const points = corners(names)
  const wide = inset(points, points.map(() => -UNDER_THE_RIM))
  const xs = wide.map((p) => p[0])
  const ys = wide.map((p) => p[1])
  const box = { x: Math.min(...xs), y: Math.min(...ys) }
  box.width = Math.max(...xs) - box.x
  box.height = Math.max(...ys) - box.y
  const hub = centreOf(points)

  // the part of the wall that used to be here, in shards that fly off when the card hits
  const plugs = []
  for (let i = 0; i < points.length; i += 2) {
    const shard = [hub, points[i], next(points, i), points[(i + 2) % points.length]]
    if (i === points.length - 1) shard.pop() // odd number of corners: the last one is a triangle
    const [x, y] = centreOf(shard)
    plugs.push({
      ...slab(shard, [0, 0]),
      dx: (x - hub[0]) * (1.6 + random()),
      dy: (y - hub[1]) * (1.6 + random()),
      turn: (random() - 0.5) * 130,
    })
  }

  // splinters that burst from the rim when the member is revealed
  const splinters = points.flatMap((point, i) => {
    const end = next(points, i)
    const [x, y] = [0, 1].map((k) => point[k] + (end[k] - point[k]) * (0.3 + random() * 0.4))
    const length = Math.hypot(x - hub[0], y - hub[1])
    const reach = 90 + random() * 130
    return {
      ...stone(x, y, 5 + random() * 8, random),
      dx: ((x - hub[0]) / length) * reach,
      dy: ((y - hub[1]) / length) * reach,
      turn: (random() - 0.5) * 520,
    }
  })

  return {
    x: hub[0],
    y: hub[1],
    box,
    outline: toPath(points),
    clip: toPolygon(wide, box),
    leanOut: toPolygon(LEAN_OUT[index], box),
    // everything around the hole moved down and right; drawn with fill-rule evenodd
    shadow: `M-400 -400H1500V1500H-400Z${toPath(points.map(([x, y]) => [x + SHADOW[0], y + SHADOW[1]]))}`,
    plugs,
    splinters,
  }
})

// ---- loose parts --------------------------------------------------------------------------

/** A small irregular stone. */
function stone(x, y, size, random) {
  const count = size > 12 ? 5 : 4
  const start = random() * 6
  const points = Array.from({ length: count }, (_, i) => {
    const angle = start + ((i + random() * 0.55) / count) * Math.PI * 2
    const radius = size * (0.62 + random() * 0.5)
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.86]
  })
  return slab(points, DEPTH.map((d) => d * Math.min(1, size / 22)))
}

const stones = (list, seed) => list.map(([x, y, size], i) => stone(x, y, size, randomFrom(i * 7 + seed)))

// [x, y, size], blown off the broken edge
// prettier-ignore
export const DEBRIS = stones([
  [196, 34, 15], [168, 92, 8], [150, 168, 20], [214, 150, 6], [118, 246, 10], [92, 296, 6],
  [44, 470, 6], [24, 596, 17], [-18, 560, 7], [-26, 676, 9], [-44, 776, 14], [-70, 834, 7],
], 3)

// [x, y, size], crumbs lying in the cracks
// prettier-ignore
export const CRUMBS = stones([
  [452, 462, 6], [610, 268, 5], [318, 478, 6], [566, 560, 6], [750, 412, 6], [584, 440, 6],
  [430, 408, 5], [640, 250, 5], [228, 438, 5], [560, 246, 4],
], 283)

/** Manga focus lines around (0, 0): thin wedges that leave the middle free. */
export const FOCUS_LINES = (() => {
  const random = randomFrom(5)
  const count = 46
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i + random() * 0.8) / count) * Math.PI * 2
    const spread = 0.012 + random() * 0.034
    const at = (a, radius) => [Math.cos(a) * radius, Math.sin(a) * radius]
    return toPath([at(angle, 44 + random() * 30), at(angle - spread, 190), at(angle + spread, 190)])
  }).join('')
})()
