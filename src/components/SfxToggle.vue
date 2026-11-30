<script setup>
import { useSfx } from '../composables/useSfx'

defineProps({
  // sit above the BGM dock on the screens where it is shown
  raised: { type: Boolean, default: false },
})

const { enabled, setEnabled, play } = useSfx()

function toggle() {
  setEnabled(!enabled.value)
  play('confirm') // silent when it was just switched off
}
</script>

<template>
  <button
    type="button"
    class="sfx-toggle"
    :class="{ 'is-raised': raised, 'is-off': !enabled }"
    :aria-pressed="enabled"
    aria-label="Sound effects"
    @click="toggle"
  >
    SFX {{ enabled ? 'ON' : 'OFF' }}
  </button>
</template>

<style scoped>
.sfx-toggle {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 40;
  min-height: 32px;
  padding: 4px 14px;
  font-family: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;
  font-size: 0.85rem;
  letter-spacing: 0.08em;
  color: #f5f5f5;
  background: #0f0f0f;
  border: 2px solid #f5f5f5;
  box-shadow: 4px 4px 0 #e60012;
  transform: skewX(-8deg);
  transition:
    bottom 450ms cubic-bezier(0.22, 1, 0.36, 1),
    background-color 180ms ease,
    color 180ms ease;
}

.sfx-toggle.is-raised {
  bottom: 90px;
}

.sfx-toggle.is-off {
  color: rgba(245, 245, 245, 0.6);
  box-shadow: 4px 4px 0 #555;
}

.sfx-toggle:hover {
  background: #f5f5f5;
  color: #0f0f0f;
}

.sfx-toggle:focus-visible {
  outline: 3px dashed #f5f5f5;
  outline-offset: 4px;
}

@media (max-width: 560px) {
  .sfx-toggle {
    right: 12px;
    bottom: 12px;
  }

  .sfx-toggle.is-raised {
    bottom: 78px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sfx-toggle {
    transition: none;
  }
}
</style>
