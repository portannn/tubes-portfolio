/**
 * Character data: the browser talks to /api/characters (server/handleCharacters.js), which talks
 * to mockapi.io and checks the edit password for writes.
 *
 * Resource: `characters`. mockapi gives every record its own numeric `id`, so the app's own id
 * ('dio', 'fahmi', ...) is stored as `slug`, and `order` keeps the roster order.
 * scripts/seed-mockapi.mjs uploads src/data/characters.js in that shape.
 */

/** Project base URL; also accepts the resource URL itself (…/characters) and trims it. */
export function toBaseUrl(value) {
  return (value || '').trim().replace(/\/+$/, '').replace(/\/characters$/i, '')
}

export const CHARACTERS_ENDPOINT = `${import.meta.env?.BASE_URL ?? '/'}api/characters`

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
    throw new ApiError('config', 'No API address set.')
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
    // the server says so itself when MOCKAPI_URL is missing
    const body = await response.json?.().catch(() => null)
    if (body?.code === 'config') throw new ApiError('config', body.message, response.status)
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

// ---- editing -------------------------------------------------------------------
async function write({ method, url, password, body, fetchImpl }) {
  let response
  try {
    response = await fetchImpl(url, {
      method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-edit-password': encodeURIComponent(password), // headers only carry plain characters
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    const hint = body ? 'Nothing may have been saved.' : 'Try again in a moment.'
    throw new ApiError('network', `Could not reach the server. ${hint}`)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError('http', data?.message ?? `The server answered ${response.status}.`, response.status)
  }
  return data
}

/** Resolves if the password is right, rejects with an ApiError (status 401) if not. */
export async function checkEditPassword(password, { fetchImpl = fetch, url = CHARACTERS_ENDPOINT } = {}) {
  await write({ method: 'POST', url, password, fetchImpl })
}

/** Saves some sections of one member and returns the member as now stored. */
export async function updateCharacter(id, changes, password, { fetchImpl = fetch, url = CHARACTERS_ENDPOINT } = {}) {
  const record = await write({
    method: 'PUT',
    url: `${url}?slug=${encodeURIComponent(id)}`,
    password,
    body: changes,
    fetchImpl,
  })
  if (!record?.name) throw new ApiError('format', 'The server did not send the saved data back.')
  return normalizeCharacter(record)
}
