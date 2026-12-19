#!/usr/bin/env node
/**
 * Uploads src/data/characters.js to the mockapi.io resource `characters`.
 *
 *   node scripts/seed-mockapi.mjs              (base URL from MOCKAPI_URL in .env)
 *   node scripts/seed-mockapi.mjs <base-url>   e.g. https://<project>.mockapi.io
 *
 * The base URL is the project's address (plus its prefix such as /api/v1, if it has one).
 * The resource URL itself (…/characters) is accepted too.
 *
 * Options:
 *   --dry-run   only print what would be sent (record count and size)
 *   --replace   delete the records already in the resource first
 *               (this also throws away everything edited through the site's ? button)
 *
 * mockapi assigns its own numeric `id`, so each character's id goes into `slug`, and `order`
 * keeps the roster order. After uploading, the script reads everything back and checks that
 * every field arrived unchanged.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const dryRun = flags.has('--dry-run')
const replace = flags.has('--replace')

function readEnvUrl() {
  try {
    const lines = readFileSync(join(root, '.env'), 'utf8').split(/\r?\n/)
    // VITE_MOCKAPI_URL is the older name
    const line = ['MOCKAPI_URL=', 'VITE_MOCKAPI_URL=']
      .map((name) => lines.find((l) => l.trim().startsWith(name)))
      .find(Boolean)
    return line ? line.split('=').slice(1).join('=').trim().replace(/^['"]|['"]$/g, '') : ''
  } catch {
    return ''
  }
}

const base = (args.find((a) => !a.startsWith('--')) || process.env.MOCKAPI_URL || process.env.VITE_MOCKAPI_URL || readEnvUrl())
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/characters$/i, '')
if (!base && !dryRun) {
  console.error('No base URL. Pass it as an argument or set MOCKAPI_URL in .env.')
  process.exit(1)
}
const endpoint = `${base}/characters`

const { CHARACTERS } = await import(pathToFileURL(join(root, 'src/data/characters.js')).href)
const records = CHARACTERS.map(({ id, ...rest }, order) => ({ ...rest, slug: id, order }))

console.log(`${records.length} characters → ${dryRun ? '(dry run)' : endpoint}`)
for (const r of records) {
  console.log(`  ${r.slug.padEnd(8)} ${(JSON.stringify(r).length / 1024).toFixed(1)} KB`)
}
if (dryRun) process.exit(0)

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status} ${text.slice(0, 200)}`)
  return text ? JSON.parse(text) : null
}

async function main() {
  const existing = await request('GET', endpoint).catch((err) => {
    if (/→ 404/.test(err.message)) return []
    throw err
  })
  if (existing.length && !replace) {
    console.error(`The resource already has ${existing.length} records. Run again with --replace to overwrite.`)
    return false
  }
  for (const record of existing) {
    await request('DELETE', `${endpoint}/${record.id}`)
  }
  if (existing.length) console.log(`Deleted ${existing.length} old records.`)

  for (const record of records) {
    const saved = await request('POST', endpoint, record)
    console.log(`  posted ${record.slug} as id ${saved.id}`)
  }

  // read back and compare field by field
  const stored = await request('GET', endpoint)
  let problems = 0
  for (const record of records) {
    const back = stored.find((item) => item.slug === record.slug)
    if (!back) {
      console.error(`  MISSING ${record.slug}`)
      problems++
      continue
    }
    for (const key of Object.keys(record)) {
      if (JSON.stringify(back[key]) !== JSON.stringify(record[key])) {
        console.error(`  ${record.slug}.${key} differs after upload`)
        problems++
      }
    }
  }
  if (problems) {
    console.error(`${problems} problem(s): the API does not hold an exact copy.`)
    return false
  }
  console.log(`Verified: ${stored.length} records match src/data/characters.js.`)
  return true
}

// exitCode instead of process.exit(): on Windows, exiting while sockets are still closing
// aborts Node with an "Assertion failed" message
try {
  if (!(await main())) process.exitCode = 1
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
}
