<script setup>
import { computed, ref, watch } from 'vue'

/**
 * A project's screenshots inside a browser window ('web') or a phone ('mobile'). With more
 * than one picture, numbered buttons switch between them. Without any (or when a file fails
 * to load) a placeholder takes their place.
 *
 * Its height follows the CSS variable --shot-h of the parent. With `openLabel` the whole
 * window / phone is a button that emits `open`.
 */
const props = defineProps({
  title: { type: String, required: true },
  platform: { type: String, default: 'web' },
  screenshots: { type: Array, default: () => [] },
  openLabel: { type: String, default: '' },
})

const emit = defineEmits(['open'])

const current = ref(0)
const failed = ref({})

const src = computed(() => props.screenshots[current.value] ?? '')
const showImage = computed(() => Boolean(src.value) && !failed.value[src.value])
const canCycle = computed(() => !props.openLabel && props.screenshots.length > 1)

function step(delta) {
  const count = props.screenshots.length
  if (count < 2) return
  current.value = (((current.value + delta) % count) + count) % count
}

function onKeydown(event) {
  if (!canCycle.value) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

watch(
  () => props.screenshots,
  () => {
    current.value = 0
    failed.value = {}
  }
)
</script>

<template>
  <figure class="shot" :class="[`shot--${platform}`, { 'is-gallery': canCycle }]" @keydown="onKeydown">
    <div class="device">
      <div class="device-bar" aria-hidden="true">
        <template v-if="platform === 'web'"><i></i><i></i><i></i></template>
        <span v-else class="device-notch"></span>
      </div>

      <div class="screen">
        <img
          v-if="showImage"
          :src="src"
          :alt="`Screenshot ${current + 1} of ${title}`"
          draggable="false"
          @error="failed[src] = true"
        />
        <div v-else class="placeholder" role="img" :aria-label="`${title}: screenshot coming soon`">
          <span class="placeholder-title">{{ title }}</span>
          <span class="placeholder-note">Screenshot coming soon</span>
        </div>
      </div>

      <button
        v-if="openLabel"
        type="button"
        class="device-open"
        :aria-label="openLabel"
        @click="emit('open')"
      ></button>
      <button
        v-else-if="canCycle && showImage"
        type="button"
        class="device-cycle"
        :aria-label="`Next screenshot of ${title} (${current + 1} of ${screenshots.length})`"
        @click="step(1)"
      ></button>
    </div>

    <div v-if="screenshots.length > 1" class="shot-nav" role="group" :aria-label="`${title} screenshots`">
      <button
        v-if="canCycle"
        type="button"
        class="shot-step"
        aria-label="Previous screenshot"
        @click="step(-1)"
      >
        ◄
      </button>
      <button
        v-for="(item, i) in screenshots"
        :key="item"
        type="button"
        class="shot-dot"
        :class="{ 'is-current': i === current }"
        :aria-pressed="i === current"
        :aria-label="`Screenshot ${i + 1}`"
        @click="current = i"
      >
        {{ i + 1 }}
      </button>
      <button
        v-if="canCycle"
        type="button"
        class="shot-step"
        aria-label="Next screenshot"
        @click="step(1)"
      >
        ►
      </button>
    </div>
  </figure>
</template>

<style scoped>
.shot {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  width: 100%;
}

.device {
  position: relative;
  display: flex;
  flex-direction: column;
  background: var(--ink);
  border: 4px solid var(--paper);
  box-shadow: 10px 10px 0 var(--red);
  transition:
    transform 220ms var(--ease),
    box-shadow 220ms var(--ease);
}

/* covers the whole window / phone */
.device-open,
.device-cycle {
  position: absolute;
  inset: 0;
  cursor: pointer;
}

.device-open:focus-visible,
.device-cycle:focus-visible {
  outline: 4px dashed var(--paper);
  outline-offset: -12px;
  box-shadow: inset 0 0 0 16px rgba(15, 15, 15, 0.65);
}

@media (hover: hover) {
  .device:has(.device-open:hover) {
    transform: translate(-4px, -4px);
    box-shadow: 15px 15px 0 var(--red);
  }
}

/* 1024:797 picture plus the title bar comes out about --shot-h tall */
.shot--web .device {
  width: 100%;
  max-width: calc((var(--shot-h, 440px) - 29px) * 1.285);
}

.shot--web .screen {
  aspect-ratio: 1024 / 797;
}

.device-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  background: var(--paper);
}

.device-bar i {
  width: 11px;
  height: 11px;
  background: var(--red);
  transform: skewX(-16deg);
}

.device-bar i + i {
  background: var(--ink);
}

/* phone: sized by height, so it stands as tall as the browser window next door */
.shot--mobile .device {
  height: var(--shot-h, 440px);
  aspect-ratio: 9 / 19.6;
  border-width: 6px;
  border-radius: 30px;
  overflow: hidden;
}

.shot--mobile .device-bar {
  justify-content: center;
  padding: 0 0 6px;
}

.device-notch {
  width: 34%;
  height: 8px;
  border-radius: 99px;
  background: var(--ink);
}

.shot--mobile .screen {
  flex: 1 1 auto;
  min-height: 0;
}

.screen {
  position: relative;
  overflow: hidden;
}

.screen img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 16px;
  text-align: center;
  background-color: var(--red);
  background-image:
    linear-gradient(118deg, transparent 0 56%, rgba(15, 15, 15, 0.8) 56% 68%, transparent 68%),
    radial-gradient(circle, rgba(15, 15, 15, 0.4) 2px, transparent 2.6px);
  background-size:
    100% 100%,
    14px 14px;
}

.placeholder-title {
  position: relative;
  font-family: var(--font-p5);
  font-size: clamp(1.3rem, 3vw, 2.4rem);
  line-height: 1.2;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--paper);
  text-shadow: 0.1em 0.1em 0 var(--ink);
}

.placeholder-note {
  padding: 3px 12px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink);
  background: var(--paper);
  transform: skewX(-8deg);
}

.shot-nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}

.shot-dot,
.shot-step {
  min-width: 34px;
  min-height: 30px;
  font-family: var(--font-p5);
  color: var(--paper);
  background: var(--ink);
  border: 2px solid var(--paper);
  transform: skewX(-8deg);
}

.shot-dot:hover,
.shot-dot.is-current,
.shot-step:hover {
  background: var(--red);
}

.shot-dot:focus-visible,
.shot-step:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 3px;
}

@media (max-width: 480px) {
  .shot-nav {
    gap: 6px;
  }

  .shot-dot,
  .shot-step {
    min-width: 29px;
    min-height: 28px;
    font-size: 0.85rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .device {
    transition: none;
  }

  .device:has(.device-open:hover) {
    transform: none;
  }
}
</style>
