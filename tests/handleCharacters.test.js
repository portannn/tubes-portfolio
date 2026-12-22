// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { handleCharacters } from '../server/handleCharacters'

const env = { MOCKAPI_URL: 'https://x.mockapi.io', EDIT_PASSWORD: 'take your heart ★' }
const roster = [{ id: '3', slug: 'dio', name: 'Dio', experience: [], contact: { email: 'a@b.c' } }]
const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body })

/** Runs one request and returns what the server answered and what it sent to mockapi. */
async function call({ method = 'GET', url = '/characters', password, body, environment = env } = {}) {
  const fetchImpl = vi.fn(async (target, options = {}) =>
    options.method === 'PUT' ? reply(JSON.parse(options.body)) : reply(roster)
  )
  const headers = password === undefined ? {} : { 'x-edit-password': encodeURIComponent(password) }
  let answer
  const res = { setHeader: () => {}, end: (text) => (answer = JSON.parse(text)) }
  await handleCharacters({ method, url, headers, body }, res, { env: environment, fetchImpl, wrongDelayMs: 0 })
  return { status: res.statusCode, body: answer, fetchImpl }
}

const save = (body, extra = {}) =>
  call({ method: 'PUT', url: '/characters?slug=dio', password: env.EDIT_PASSWORD, body, ...extra })

const job = { title: 'Intern', organization: 'IDX' }

describe('/api/characters', () => {
  it('reads without a password', async () => {
    const result = await call()
    expect(result.status).toBe(200)
    expect(result.body).toEqual(roster)
  })

  it('accepts the right password, also with non-ASCII letters', async () => {
    expect((await call({ method: 'POST', password: env.EDIT_PASSWORD })).status).toBe(200)
  })

  it('refuses a wrong or missing password and writes nothing', async () => {
    for (const password of ['wrong', undefined]) {
      const result = await save({ experience: [job] }, { password: password ?? '' })
      expect(result.status).toBe(401)
      expect(result.fetchImpl).not.toHaveBeenCalled()
    }
  })

  it('is read-only while EDIT_PASSWORD is not set', async () => {
    const result = await save({ experience: [job] }, { environment: { MOCKAPI_URL: env.MOCKAPI_URL }, password: '' })
    expect(result.status).toBe(503)
    expect(result.fetchImpl).not.toHaveBeenCalled()
  })

  it('saves profile info (fullName, role, about)', async () => {
    const profile = {
      fullName: 'Mohamad Dio Ridian',
      role: 'System Analyst',
      about: { headline: 'Hi', paragraphs: ['Line 1'], location: 'Jakarta', status: 'Open', focus: 'Web' },
    }
    const result = await save(profile)
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject(profile)
  })

  it('saves one section and leaves the rest of the record alone', async () => {
    const result = await save({ experience: [job] })
    expect(result.status).toBe(200)
    expect(result.body).toEqual({ ...roster[0], experience: [job] })
    expect(result.fetchImpl).toHaveBeenLastCalledWith(
      'https://x.mockapi.io/characters/3',
      expect.objectContaining({ method: 'PUT' })
    )
  })

  it.each([
    ['a field that is not editable', { name: 'Hacked' }],
    ['a missing required field', { experience: [{ title: 'Intern' }] }],
    ['the wrong type', { experience: 'none' }],
    ['a script link', { contact: { email: '', github: 'javascript:alert(1)', linkedin: '' } }],
    ['nothing', {}],
  ])('rejects %s', async (_label, body) => {
    const result = await save(body)
    expect(result.status).toBe(400)
    expect(result.fetchImpl).not.toHaveBeenCalled()
  })

  it('answers 404 for an unknown member', async () => {
    expect((await save({ experience: [] }, { url: '/characters?slug=nobody' })).status).toBe(404)
  })

  it('says so when no API address is set', async () => {
    const result = await call({ environment: {} })
    expect(result.status).toBe(500)
    expect(result.body.code).toBe('config')
  })
})
