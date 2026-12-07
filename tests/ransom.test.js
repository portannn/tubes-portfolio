import { describe, expect, it } from 'vitest'
import { ransomWords } from '../src/utils/ransom'

describe('ransomWords', () => {
  it('groups letters by word', () => {
    const words = ransomWords('The Phantom Thieves')
    expect(words.map((w) => w.length)).toEqual([3, 7, 7])
  })

  it('keeps the letters of the text (case aside)', () => {
    const text = ransomWords('Triztan Fairuz').map((w) => w.map((l) => l.char).join('')).join(' ')
    expect(text.toLowerCase()).toBe('triztan fairuz')
  })

  it('starts every word with a capital', () => {
    for (const word of ransomWords('dio ridian seto')) {
      expect(word[0].char).toBe(word[0].char.toUpperCase())
    }
  })

  it('is deterministic: the same text always looks the same', () => {
    expect(ransomWords('Seto')).toEqual(ransomWords('Seto'))
  })

  it('looks different for a different seed', () => {
    expect(ransomWords('Seto', 'a')).not.toEqual(ransomWords('Seto', 'b'))
  })

  it('numbers letters in reading order across words', () => {
    const letters = ransomWords('ab cd').flat()
    expect(letters.map((l) => l.i)).toEqual([0, 1, 2, 3])
  })

  it('gives every letter a style and a tone from 0 to 3', () => {
    for (const letter of ransomWords('The Phantom Thieves').flat()) {
      expect(letter.tone).toBeGreaterThanOrEqual(0)
      expect(letter.tone).toBeLessThanOrEqual(3)
      expect(letter.style).toBeTruthy()
    }
  })

  it('returns nothing for empty or blank text', () => {
    expect(ransomWords('')).toEqual([])
    expect(ransomWords('   ')).toEqual([])
  })

  it('collapses extra spaces between words', () => {
    expect(ransomWords('a   b')).toHaveLength(2)
  })
})
