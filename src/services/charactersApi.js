/**
 * Character data from mockapi.io.
 *
 * Base URL: VITE_MOCKAPI_URL in .env, e.g. https://<project>.mockapi.io (plus the project's
 * prefix such as /api/v1, if it has one)
 * Resource: `characters`. mockapi gives every record its own numeric `id`, so the app's own id
 * ('dio', 'fahmi', ...) is stored as `slug`, and `order` keeps the roster order.
 * scripts/seed-mockapi.mjs uploads src/data/characters.js in that shape.
 */

/** Project base URL; also accepts the resource URL itself (…/characters) and trims it. */
export function toBaseUrl(value) {
  return (value || '').trim().replace(/\/+$/, '').replace(/\/characters$/i, '')
}

export const API_BASE = toBaseUrl(import.meta.env?.VITE_MOCKAPI_URL)
export const CHARACTERS_ENDPOINT = API_BASE ? `${API_BASE}/characters` : ''

const TIMEOUT_MS = 10000

/** An error with a short code the UI can explain: config | network | timeout | http | format */
export class ApiError extends Error {
  constructor(code, message, status = null) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

/** mockapi record → the shape the app uses */
export function normalizeCharacter(record) {
  const { slug, order, createdAt, ...rest } = record
  return { ...rest, id: slug || String(record.id), order: Number(order ?? 0) }
}

/** Validates the list and returns the characters in roster order. */
export function parseCharacters(data) {
  if (!Array.isArray(data)) {
    throw new ApiError('format', 'The API did not return a list of characters.')
  }
  const characters = data
    .filter((item) => item && typeof item === 'object' && (item.slug || item.id) && item.name)
    .map(normalizeCharacter)
  if (data.length && !characters.length) {
    throw new ApiError('format', 'The API records have no name or id.')
  }
  return characters.sort((a, b) => a.order - b.order)
}

/**
 * GET /characters. Rejects with an ApiError; an empty list is a valid answer.
 * `fetchImpl` is only there so tests can pass a fake fetch.
 */
export async function fetchCharacters({
  signal,
  fetchImpl = fetch,
  url = CHARACTERS_ENDPOINT,
  timeoutMs = TIMEOUT_MS,
} = {}) {
  if (!url) {
    throw new ApiError('config', 'No API address set. Add VITE_MOCKAPI_URL to the .env file.')
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort('timeout'), timeoutMs)
  const onAbort = () => controller.abort(signal.reason)
  signal?.addEventListener('abort', onAbort, { once: true })

  let response
  try {
    response = await fetchImpl(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
  } catch (cause) {
    if (controller.signal.reason === 'timeout') {
      throw new ApiError('timeout', 'The server took too long to answer.')
    }
    if (signal?.aborted) throw cause
    throw new ApiError('network', 'Could not reach the server. Check your connection.')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }

  if (!response.ok) {
    const hint = response.status === 404 ? ' (is the resource named "characters"?)' : ''
    throw new ApiError('http', `The server answered ${response.status}${hint}.`, response.status)
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new ApiError('format', 'The server answer is not valid JSON.')
  }
  return parseCharacters(data)
}
