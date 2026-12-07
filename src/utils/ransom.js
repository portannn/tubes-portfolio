/**
 * Ransom-note lettering: every letter is cut from somewhere else, so each one gets its own
 * typeface, size, tilt, paper and letter case. The look is derived from the text itself (a
 * seeded random sequence), so a name looks the same on every render and every screen.
 *
 * ransomWords('The Phantom Thieves') -> [[letter, ...], ...] (one array per word); a letter is
 * { char, i, style, tone }. Put `style` on the letter's element and add the classes
 * `rn rn--<tone>` (see .rn in p5.css).
 */

// open-licence faces (Google Fonts, loaded in index.html); `size` evens out how big each looks
const FACES = [
  { family: "'Anton', Impact, 'Arial Narrow', sans-serif", weight: 400, size: 1 },
  { family: "'Special Elite', 'Courier New', monospace", weight: 400, size: 1.08 },
  { family: "'Playfair Display', Georgia, serif", weight: 800, size: 1 },
  { family: "'Abril Fatface', Georgia, serif", weight: 400, size: 1 },
  { family: "'Archivo Black', 'Arial Black', sans-serif", weight: 400, size: 0.9 },
  { family: "'Bevan', Georgia, serif", weight: 400, size: 0.92 },
]

const TONES = 4 // 0 paper, 1 newspaper cream, 2 accent colour, 3 ink with a white edge

function hash(text) {
  let h = 2166136261
  for (let k = 0; k < text.length; k++) {
    h ^= text.charCodeAt(k)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function ransomWords(text, seed = text) {
  const rand = random(hash(String(seed)))
  let i = 0
  let prevFace = -1
  let prevTone = -1

  return String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      Array.from(word).map((raw, k) => {
        // first letter of a word is a capital, the rest is a coin toss
        const char = k === 0 || rand() < 0.45 ? raw.toUpperCase() : raw.toLowerCase()

        let face = Math.floor(rand() * FACES.length)
        if (face === prevFace) face = (face + 1) % FACES.length
        prevFace = face

        const pick = rand()
        let tone = pick < 0.34 ? 0 : pick < 0.54 ? 1 : pick < 0.8 ? 2 : 3
        if (tone === prevTone) tone = (tone + 1) % TONES
        prevTone = tone

        const f = FACES[face]
        const style = {
          '--i': i,
          '--rn-face': f.family,
          '--rn-weight': f.weight,
          '--sz': +((0.84 + rand() * 0.34) * f.size).toFixed(3),
          '--r': `${((rand() - 0.5) * 14).toFixed(1)}deg`,
          '--y': `${Math.round((rand() - 0.5) * 9)}px`,
          '--px': `${(0.1 + rand() * 0.14).toFixed(3)}em`,
        }
        return { char, i: i++, style, tone }
      })
    )
}
