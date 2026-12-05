<script setup>
import { useCharacters } from '../composables/useCharacters'

/**
 * Small notices in the bottom-left corner: "Offline data" while the site runs on the bundled
 * copy, and the active test mode (?api=…) so a simulated failure is never mistaken for a real one.
 */
const { source, status, load, scenario } = useCharacters()

function exitTestMode() {
  const url = new URL(window.location.href)
  url.searchParams.delete('api')
  window.location.assign(url.toString())
}
</script>

<template>
  <div class="notices">
    <div v-if="scenario" class="notice" role="status">
      <span class="label">Test mode</span>
      <span class="text">{{ scenario.label }}</span>
      <button type="button" class="action" @click="exitTestMode">Exit</button>
    </div>

    <div v-if="source === 'offline' && status === 'ready'" class="notice" role="status">
      <span class="label">Offline data</span>
      <button type="button" class="action" @click="load">Try API</button>
    </div>
  </div>
</template>

<style scoped>
.notices {
  position: fixed;
  left: 16px;
  bottom: 16px;
  z-index: 140; /* above the intro, so a test mode is visible from the first frame */
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  pointer-events: none;
}

.notice {
  display: flex;
  align-items: stretch;
  max-width: calc(100vw - 32px);
  font-family: var(--font-p5);
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 2px solid var(--paper);
  box-shadow: 4px 4px 0 var(--ink);
  transform: skewX(-8deg);
  pointer-events: auto;
}

.label {
  flex: none;
  padding: 4px 10px;
  color: var(--red-on);
  background: var(--red);
}

.text {
  padding: 4px 10px;
  font-family: var(--font-sans);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: none;
  color: var(--paper);
  background: var(--ink);
}

.action {
  flex: none;
  padding: 4px 10px;
  color: var(--ink);
  background: var(--paper);
}

.action:hover,
.action:focus-visible {
  color: var(--paper);
  background: var(--ink);
}

.action:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 3px;
}
</style>
