import { API_BASE, CHARACTERS_ENDPOINT } from './charactersApi'

/**
 * Test modes for the team-data request, chosen with ?api=<name> in the address bar, e.g.
 * http://localhost:5173/?api=error. They exist to demonstrate and test the loading, error and
 * empty screens. Every mode except `empty` makes the request fail for real; `empty` gets the
 * real answer and then shows it as an empty list (mockapi.io answers "Not found" instead of an
 * empty list for a search with no matches, so a real empty answer is not available).
 */
export const API_SCENARIOS = {
  slow: {
    label: 'Slow response (4 s delay)',
    delayMs: 4000,
  },
  error: {
    label: 'Server error (resource that does not exist → 404)',
    url: () => (API_BASE ? `${API_BASE}/characters-missing` : ''),
  },
  offline: {
    label: 'No connection (unreachable host)',
    url: () => 'https://offline.invalid/characters',
  },
  timeout: {
    label: 'Timeout (limit set to 1 ms)',
    timeoutMs: 1,
  },
  empty: {
    label: 'Empty list (simulated)',
    simulateEmpty: true,
  },
}

/** The test mode named in the current address, or null. */
export function currentScenario(search = typeof window !== 'undefined' ? window.location.search : '') {
  const name = new URLSearchParams(search).get('api')
  const scenario = name && API_SCENARIOS[name]
  if (!scenario) return null
  return {
    name,
    label: scenario.label,
    delayMs: scenario.delayMs ?? 0,
    url: scenario.url ? scenario.url() : CHARACTERS_ENDPOINT,
    timeoutMs: scenario.timeoutMs,
    simulateEmpty: Boolean(scenario.simulateEmpty),
  }
}
