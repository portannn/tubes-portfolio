import { computed, readonly, ref, shallowRef } from 'vue'
import { applyCharacterTheme } from '../data/characterThemes'
import { currentScenario } from '../services/apiScenarios'
import { ApiError, fetchCharacters } from '../services/charactersApi'

/**
 * The team roster, loaded once from the API and shared by every screen (module-level state).
 *
 *   status  'idle' | 'loading' | 'ready' | 'empty' | 'error'
 *   source  'api' | 'offline'  (offline = the copy bundled with the site, chosen by the visitor
 *           after an error, so a demo can go on without a connection)
 */
const characters = shallowRef([])
const status = ref('idle')
const error = ref(null)
const source = ref('api')

// a test mode from ?api=… (see services/apiScenarios.js), or null
const scenario = currentScenario()

let controller = null

const wait = (ms, signal) =>
  new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
  })

async function load() {
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller

  status.value = 'loading'
  error.value = null
  try {
    if (scenario?.delayMs) await wait(scenario.delayMs, signal)
    if (signal.aborted) return
    let list = await fetchCharacters({
      signal,
      ...(scenario && { url: scenario.url }),
      ...(scenario?.timeoutMs && { timeoutMs: scenario.timeoutMs }),
    })
    if (scenario?.simulateEmpty) list = []
    if (signal.aborted) return
    characters.value = list.map(applyCharacterTheme)
    source.value = 'api'
    status.value = list.length ? 'ready' : 'empty'
  } catch (cause) {
    if (signal.aborted) return
    error.value = cause instanceof ApiError ? cause : new ApiError('network', String(cause))
    status.value = 'error'
  }
}

/** Fall back to the bundled copy (src/data/characters.js), loaded only when asked for. */
async function useOfflineCopy() {
  controller?.abort()
  const { CHARACTERS } = await import('../data/characters')
  characters.value = CHARACTERS.map((character, order) => applyCharacterTheme({ ...character, order }))
  source.value = 'offline'
  error.value = null
  status.value = 'ready'
}

/** Puts a just-saved member in place of the old copy. */
function replaceCharacter(updated) {
  const themed = applyCharacterTheme(updated)
  characters.value = characters.value.map((c) => (c.id === themed.id ? themed : c))
}

const byId = computed(() => new Map(characters.value.map((c) => [c.id, c])))

function findCharacter(id) {
  return byId.value.get(id) ?? null
}

// read-only to callers, but the same objects everywhere (readonly() would wrap each one in a proxy)
const characterList = computed(() => characters.value)

export function useCharacters() {
  return {
    characters: characterList,
    status: readonly(status),
    error: readonly(error),
    source: readonly(source),
    scenario,
    load,
    useOfflineCopy,
    findCharacter,
    replaceCharacter,
  }
}
