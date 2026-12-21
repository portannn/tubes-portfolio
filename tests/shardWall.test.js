import { describe, expect, it, vi } from 'vitest'
import { FRONT_PIECES, HOLES, MESH, PIECES } from '../src/utils/shardWall'

const list = (names) => names.split(' ')
const next = (names, i) => names[(i + 1) % names.length]
const outlines = [...MESH.pieces, ...MESH.holes].map(list)

// every side of every outline, as "from to"
const sides = outlines.flatMap((names) => names.map((name, i) => `${name} ${next(names, i)}`))
const reversed = (side) => side.split(' ').reverse().join(' ')

describe('the cracked wall', () => {
  it('only uses corners that exist', () => {
    for (const name of outlines.flat()) expect(MESH.corners[name], name).toHaveLength(2)
  })

  it('has no gaps and no overlaps: neighbours share their sides', () => {
    expect(new Set(sides).size).toBe(sides.length) // no side is used twice in the same direction
    const open = sides.filter((side) => !sides.includes(reversed(side)))
    // the only sides without a neighbour lie on the outside, and they form one closed line
    const step = Object.fromEntries(open.map((side) => side.split(' ')))
    let corner = 't0'
    const walk = []
    do {
      walk.push(corner)
      corner = step[corner]
    } while (corner && corner !== 't0' && walk.length <= open.length)
    expect(corner).toBe('t0')
    expect(walk).toHaveLength(open.length)
  })

  it('draws every outline clockwise', () => {
    for (const names of outlines) {
      const points = names.map((name) => MESH.corners[name])
      const area = points.reduce((sum, [x, y], i) => {
        const [x2, y2] = next(points, i)
        return sum + (x * y2 - x2 * y) / 2
      }, 0)
      expect(area, names.join(' ')).toBeGreaterThan(0)
    }
  })

  it('draws every piece once, two of them in front of the card', () => {
    const drawn = [...PIECES, ...FRONT_PIECES].map((piece) => piece.id)
    expect(drawn.sort()).toEqual([...MESH.pieces].sort())
    expect(FRONT_PIECES).toHaveLength(2)
  })

  it('has four holes, each with the shards that fill it and the splinters of its rim', () => {
    expect(HOLES).toHaveLength(4)
    for (const hole of HOLES) {
      expect(hole.plugs.length).toBeGreaterThan(0)
      expect(hole.splinters.length).toBeGreaterThan(0)
      expect(hole.clip).toMatch(/^polygon\(/)
    }
  })

  it('always breaks the same way', async () => {
    vi.resetModules()
    const again = await import('../src/utils/shardWall')
    expect(again.PIECES).toEqual(PIECES)
    expect(again.HOLES).toEqual(HOLES)
  })
})
