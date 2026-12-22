/**
 * The server side of /api/characters. The browser never sees the mockapi.io address: reading goes
 * through here, and every write needs the team's edit password.
 *
 *   GET  /api/characters              the roster, as mockapi returns it
 *   POST /api/characters              checks the password (header x-edit-password)
 *   PUT  /api/characters?slug=dio     saves some sections of one member (password needed)
 *
 * Environment: MOCKAPI_URL (the project address) and EDIT_PASSWORD. Used by api/characters.js on
 * Vercel and by the dev / preview server (vite.config.js). Only plain Node req / res, so it runs
 * in both.
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { toBaseUrl } from '../src/services/charactersApi.js'
import { isSafeLink } from '../src/utils/editForms.js'

const MAX_BODY_BYTES = 200_000
const MAX_ITEMS = 50

class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

const digest = (text) => createHash('sha256').update(text).digest()

async function checkPassword(req, env, wrongDelayMs) {
  if (!env.EDIT_PASSWORD) {
    throw new HttpError(503, 'no-password', 'Editing is switched off: EDIT_PASSWORD is not set on the server.')
  }
  let given = ''
  try {
    given = decodeURIComponent(req.headers['x-edit-password'] ?? '')
  } catch {
    // a header that is not URL-encoded is simply wrong
  }
  if (!timingSafeEqual(digest(given), digest(env.EDIT_PASSWORD))) {
    await new Promise((resolve) => setTimeout(resolve, wrongDelayMs)) // slows down guessing
    throw new HttpError(401, 'password', 'Wrong password.')
  }
}

async function readJson(req) {
  // Vercel has parsed the body already; the Vite server has not
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'too-large', 'That is too much text to save.')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

// ---- what may be written -------------------------------------------------------
const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v)
const isText = (v) => typeof v === 'string'
const isTextList = (v) => Array.isArray(v) && v.every(isText)
const isDetails = (v) =>
  Array.isArray(v) && v.every((s) => isObject(s) && isText(s.heading) && isTextList(s.paragraphs))

const optional = (check) => (v) => v === undefined || check(v)
const required = (v) => isText(v) && v.trim() !== ''

const list = (shape) => (v) =>
  Array.isArray(v) &&
  v.length <= MAX_ITEMS &&
  v.every((item) => isObject(item) && Object.entries(shape).every(([key, check]) => check(item[key])))

const skillGroup = list({ category: required, items: isTextList })

const SECTIONS = {
  fullName: required,
  role: required,
  about: (v) =>
    isObject(v) &&
    optional(isText)(v.headline) &&
    optional(isTextList)(v.paragraphs) &&
    optional(isText)(v.bio) &&
    optional(isText)(v.location) &&
    optional(isText)(v.status) &&
    optional(isText)(v.focus),
  experience: list({
    title: required,
    organization: required,
    period: optional(isText),
    type: optional(isText),
    description: optional(isText),
    tools: optional(isTextList),
    details: optional(isDetails),
  }),
  education: list({
    degree: required,
    institution: required,
    period: optional(isText),
    type: optional(isText),
    highlights: optional(isText),
  }),
  projects: list({
    id: required,
    title: required,
    category: optional(isText),
    groups: optional(isTextList),
    period: optional(isText),
    role: optional(isText),
    description: optional(isText),
    tech: optional(isTextList),
    link: optional(isSafeLink),
    details: optional(isDetails),
  }),
  skillGroups: (v) => isObject(v) && skillGroup(v.hard) && skillGroup(v.soft),
  contact: (v) => isObject(v) && isText(v.email) && isSafeLink(v.github) && isSafeLink(v.linkedin),
}

/** Only the known sections, and only in the expected shape. */
export function readChanges(body) {
  if (!isObject(body) || !Object.keys(body).length) {
    throw new HttpError(400, 'invalid', 'Nothing to save.')
  }
  for (const [key, value] of Object.entries(body)) {
    if (!Object.hasOwn(SECTIONS, key)) throw new HttpError(400, 'invalid', `"${key}" cannot be edited.`)
    if (!SECTIONS[key](value)) throw new HttpError(400, 'invalid', `The ${key} data is not valid.`)
  }
  return body
}

// ---- mockapi -------------------------------------------------------------------
async function upstream(fetchImpl, url, options = {}) {
  try {
    return await fetchImpl(url, {
      ...options,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    })
  } catch {
    throw new HttpError(502, 'upstream', 'The data service could not be reached.')
  }
}

async function readRoster(fetchImpl, base) {
  const response = await upstream(fetchImpl, `${base}/characters`)
  if (!response.ok) {
    throw new HttpError(response.status, 'upstream', `The data service answered ${response.status}.`)
  }
  return response.json()
}

export async function handleCharacters(req, res, { env = process.env, fetchImpl = fetch, wrongDelayMs = 800 } = {}) {
  try {
    // VITE_MOCKAPI_URL is the name used before this file existed; old .env files still work
    const base = toBaseUrl(env.MOCKAPI_URL || env.VITE_MOCKAPI_URL)
    if (!base) throw new HttpError(500, 'config', 'No API address set. Add MOCKAPI_URL to the server environment.')

    if (req.method === 'GET') return send(res, 200, await readRoster(fetchImpl, base))

    if (req.method === 'POST') {
      await checkPassword(req, env, wrongDelayMs)
      return send(res, 200, { ok: true })
    }

    if (req.method === 'PUT') {
      await checkPassword(req, env, wrongDelayMs)
      const slug = new URL(req.url, 'http://localhost').searchParams.get('slug')
      let body
      try {
        body = await readJson(req)
      } catch (cause) {
        if (cause instanceof HttpError) throw cause
        throw new HttpError(400, 'invalid', 'The request is not valid JSON.')
      }
      const changes = readChanges(body)

      // merged into a fresh copy, so sections not being edited keep their latest content
      const record = (await readRoster(fetchImpl, base)).find((item) => (item.slug || String(item.id)) === slug)
      if (!record) throw new HttpError(404, 'not-found', 'That member does not exist.')
      const response = await upstream(fetchImpl, `${base}/characters/${record.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...record, ...changes }),
      })
      if (!response.ok) {
        throw new HttpError(502, 'upstream', `The data service answered ${response.status}; nothing was saved.`)
      }
      return send(res, 200, await response.json())
    }

    res.setHeader('Allow', 'GET, POST, PUT')
    throw new HttpError(405, 'method', 'Method not allowed.')
  } catch (cause) {
    if (cause instanceof HttpError) return send(res, cause.status, { code: cause.code, message: cause.message })
    console.error(cause)
    return send(res, 500, { code: 'server', message: 'Something went wrong on the server.' })
  }
}
