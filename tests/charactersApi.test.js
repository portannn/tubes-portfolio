import { describe, expect, it, vi } from 'vitest'
import { applyCharacterTheme, CHARACTER_THEMES, DEFAULT_CHARACTER_THEME } from '../src/data/characterThemes'
import {
  ApiError,
  fetchCharacters,
  normalizeCharacter,
  parseCharacters,
  toBaseUrl,
} from '../src/services/charactersApi'

const URL = 'https://example.mockapi.io/characters'
const ok = (body) => ({ ok: true, status: 200, json: async () => body })

describe('toBaseUrl', () => {
  it('trims spaces and trailing slashes', () => {
    expect(toBaseUrl('  https://x.mockapi.io/api/v1/  ')).toBe('https://x.mockapi.io/api/v1')
  })
  it('accepts the resource URL itself', () => {
    expect(toBaseUrl('https://x.mockapi.io/characters')).toBe('https://x.mockapi.io')
  })
  it('returns an empty string for nothing', () => {
    expect(toBaseUrl(undefined)).toBe('')
  })
})

describe('normalizeCharacter', () => {
  it('uses slug as the app id and drops mockapi fields', () => {
    const c = normalizeCharacter({ id: '7', slug: 'dio', order: '2', createdAt: 1, name: 'Dio' })
    expect(c).toEqual({ id: 'dio', order: 2, name: 'Dio' })
  })
  it('falls back to the numeric id', () => {
    expect(normalizeCharacter({ id: '7', name: 'X' }).id).toBe('7')
  })
})

describe('applyCharacterTheme', () => {
  it('ignores API colors and applies the local palette for known characters', () => {
    const themed = applyCharacterTheme({
      id: 'seto',
      name: 'Seto',
      accentHex: '#000000',
      theme: { accent: '#000000' },
    })
    expect(themed.accentHex).toBe(CHARACTER_THEMES.seto.accentHex)
    expect(themed.theme).toEqual(CHARACTER_THEMES.seto.theme)
  })

  it('falls back to the default local palette for unknown characters', () => {
    const themed = applyCharacterTheme({ id: 'guest', name: 'Guest', theme: { accent: '#123456' } })
    expect(themed.theme).toEqual(DEFAULT_CHARACTER_THEME.theme)
  })
})

describe('parseCharacters', () => {
  it('sorts by order', () => {
    const list = parseCharacters([
      { slug: 'b', name: 'B', order: 2 },
      { slug: 'a', name: 'A', order: 1 },
    ])
    expect(list.map((c) => c.id)).toEqual(['a', 'b'])
  })
  it('accepts an empty list', () => {
    expect(parseCharacters([])).toEqual([])
  })
  it('rejects data that is not a list', () => {
    expect(() => parseCharacters({ a: 1 })).toThrowError(ApiError)
  })
  it('rejects a list where no record has a name', () => {
    expect(() => parseCharacters([{ slug: 'x' }])).toThrowError(/no name or id/)
  })
  it('skips broken records but keeps the good ones', () => {
    const list = parseCharacters([null, { slug: 'a', name: 'A' }, { name: 'no id' }])
    expect(list).toHaveLength(1)
  })
})

describe('fetchCharacters', () => {
  it('returns the characters on success', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(ok([{ slug: 'a', name: 'A', order: 0 }]))
    const list = await fetchCharacters({ url: URL, fetchImpl })
    expect(list[0].id).toBe('a')
    expect(fetchImpl).toHaveBeenCalledWith(URL, expect.objectContaining({ headers: { Accept: 'application/json' } }))
  })

  it('returns an empty list for an empty answer (empty state)', async () => {
    expect(await fetchCharacters({ url: URL, fetchImpl: async () => ok([]) })).toEqual([])
  })

  it('fails with code "config" when no address is set', async () => {
    await expect(fetchCharacters({ url: '', fetchImpl: vi.fn() })).rejects.toMatchObject({ code: 'config' })
  })

  it('fails with code "network" when fetch throws', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(fetchCharacters({ url: URL, fetchImpl })).rejects.toMatchObject({ code: 'network' })
  })

  it('fails with code "http" and the status on an error answer', async () => {
    const fetchImpl = async () => ({ ok: false, status: 500, json: async () => ({}) })
    await expect(fetchCharacters({ url: URL, fetchImpl })).rejects.toMatchObject({ code: 'http', status: 500 })
  })

  it('hints at the resource name on 404', async () => {
    const fetchImpl = async () => ({ ok: false, status: 404, json: async () => ({}) })
    await expect(fetchCharacters({ url: URL, fetchImpl })).rejects.toThrow(/named "characters"/)
  })

  it('fails with code "format" on invalid JSON', async () => {
    const fetchImpl = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad') } })
    await expect(fetchCharacters({ url: URL, fetchImpl })).rejects.toMatchObject({ code: 'format' })
  })

  it('fails with code "timeout" when the server is too slow', async () => {
    // a fetch that only ends when it is aborted, like a real one
    const fetchImpl = (_url, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))))
    await expect(fetchCharacters({ url: URL, fetchImpl, timeoutMs: 20 })).rejects.toMatchObject({ code: 'timeout' })
  })

  it('passes a caller abort through instead of reporting a network error', async () => {
    const controller = new AbortController()
    const fetchImpl = (_url, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))))
    const promise = fetchCharacters({ url: URL, fetchImpl, signal: controller.signal })
    controller.abort()
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' })
  })
})
