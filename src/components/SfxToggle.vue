<script setup>
import { useSfx } from '../composables/useSfx'

const { enabled, setEnabled, play } = useSfx()

function toggle() {
  setEnabled(!enabled.value)
  play('confirm') // silent when it was just switched off
}
</script>

<template>
  <button
    type="button"
    class="audio-btn sfx-toggle"
    :class="{ 'is-off': !enabled }"
    :aria-pressed="enabled"
    aria-label="Sound effects"
    :title="enabled ? 'Sound effects: on' : 'Sound effects: off'"
    @click="toggle"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor" />
      <path
        v-if="enabled"
        d="M16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="square"
      />
      <path v-else d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.4" />
    </svg>
  </button>
</template>

<style scoped>
.sfx-toggle {
  right: 20px;
}

.sfx-toggle svg {
  width: 22px;
  height: 22px;
}

.sfx-toggle.is-off {
  color: rgba(245, 245, 245, 0.55);
}

.sfx-toggle.is-off:hover {
  color: #0f0f0f;
}

@media (max-width: 560px) {
  .sfx-toggle {
    right: 12px;
  }
}
</style>
