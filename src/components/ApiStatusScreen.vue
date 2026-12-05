<script setup>
import { computed } from 'vue'
import { useCharacters } from '../composables/useCharacters'
import { playSfx } from '../composables/useSfx'
import { CHARACTERS_ENDPOINT } from '../services/charactersApi'

/** Shown instead of the screens while the team data is loading, failed, or came back empty. */
const { status, error, load, useOfflineCopy, scenario } = useCharacters()

// the address actually requested (a test mode may point elsewhere)
const endpoint = scenario?.url ?? CHARACTERS_ENDPOINT

const ERROR_TITLES = {
  config: 'API not configured',
  network: 'No connection',
  timeout: 'Server too slow',
  http: 'Server error',
  format: 'Unexpected data',
}

const title = computed(() => {
  if (status.value === 'empty') return 'No team members yet'
  if (status.value === 'error') return ERROR_TITLES[error.value?.code] ?? 'Something went wrong'
  return 'Loading the team'
})

function retry() {
  playSfx('confirm')
  load()
}

function offline() {
  playSfx('confirm')
  useOfflineCopy()
}
</script>

<template>
  <section class="api-state" :class="`is-${status}`" :aria-busy="status === 'loading'">
    <div class="p5-panel card" role="status" aria-live="polite">
      <div v-if="status === 'loading' || status === 'idle'" class="loader" aria-hidden="true">
        <i></i><i></i><i></i>
      </div>
      <p v-else class="mark" aria-hidden="true">{{ status === 'empty' ? '∅' : '!' }}</p>

      <h1 class="title">{{ title }}</h1>

      <p v-if="status === 'loading' || status === 'idle'" class="text">
        Fetching profiles from the server…
      </p>
      <p v-else-if="status === 'empty'" class="text">
        The server answered, but the character list is empty.
      </p>
      <p v-else class="text">{{ error?.message }}</p>

      <p v-if="status !== 'loading' && endpoint" class="endpoint">
        GET {{ endpoint }}
      </p>

      <div v-if="status === 'error' || status === 'empty'" class="actions">
        <button type="button" class="p5-btn" @click="retry">Try again</button>
        <button type="button" class="p5-btn p5-btn--ink" @click="offline">Use offline copy</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.api-state {
  position: relative;
  z-index: 10;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 88px 20px 48px;
}

.card {
  width: min(520px, 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 34px 28px;
  text-align: center;
}

.title {
  padding: 0.1em 0.6em 0.04em;
  font-family: var(--font-p5);
  font-size: clamp(1.5rem, 4vw, 2.1rem);
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ink);
  background: var(--paper);
  box-shadow: 6px 6px 0 var(--red);
  transform: skewX(-10deg) rotate(-1.2deg);
}

.text {
  max-width: 400px;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--paper-dim);
}

.endpoint {
  max-width: 100%;
  padding: 4px 10px;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 0.72rem;
  color: var(--paper-dim);
  background: rgba(255, 255, 255, 0.06);
  overflow-wrap: anywhere;
}

.mark {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  font-family: var(--font-p5);
  font-size: 2.4rem;
  line-height: 1;
  color: var(--red-on);
  background: var(--red);
  border: 3px solid var(--paper);
  transform: skewX(-10deg) rotate(-4deg);
}

.loader {
  display: flex;
  gap: 10px;
  height: 64px;
  align-items: center;
}

.loader i {
  width: 18px;
  height: 46px;
  background: var(--red);
  border: 2px solid var(--paper);
  transform: skewX(-16deg);
  animation: bar 0.9s var(--ease) infinite alternate;
}

.loader i:nth-child(2) {
  animation-delay: 0.15s;
}

.loader i:nth-child(3) {
  animation-delay: 0.3s;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  margin-top: 6px;
}

@keyframes bar {
  from {
    transform: skewX(-16deg) scaleY(0.4);
  }
  to {
    transform: skewX(-16deg) scaleY(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .loader i {
    animation: none;
  }
}
</style>
