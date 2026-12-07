<script setup>
import P5Button from './ui/P5Button.vue'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import CharacterCard from './CharacterCard.vue'
import { useCharacterSelection } from '../composables/useCharacterSelection'
import { playSfx } from '../composables/useSfx'
import { createSpring } from '../composables/useSpring'

const props = defineProps({
  characters: {
    type: Array,
    required: true,
  },
  pendingSection: {
    type: String,
    default: '',
  },
})

// `select` is the existing event that opens a character's portfolio (see App.vue).
const emit = defineEmits(['select', 'back', 'hover', 'preview'])

const DEFAULT_ACCENT_RGB = '139, 92, 246'

// Per-card layout: tilted, staggered, overlapping.
const LAYOUT = [
  { tilt: -5, lift: 10 },
  { tilt: 3, lift: -8 },
  { tilt: -2.5, lift: 6 },
  { tilt: 5, lift: -10 },
]

const { selectedId, toggle, select, clear } = useCharacterSelection()
// Always start the screen with nothing flipped.
clear()

const selectedIndex = computed(() =>
  props.characters.findIndex((c) => c.id === selectedId.value)
)
const selectedCharacter = computed(() => props.characters[selectedIndex.value] ?? null)

function cardStyle(index) {
  const layout = LAYOUT[index % LAYOUT.length]
  const style = {
    '--tilt': `${layout.tilt}deg`,
    '--lift': `${layout.lift}px`,
    '--stagger': `${index * 60}ms`,
    '--z': index + 1,
  }
  if (index > 0) style.marginLeft = 'var(--overlap)'
  if (selectedIndex.value >= 0 && index !== selectedIndex.value) {
    // dimmed cards slide away from the selected one
    style['--push'] = index < selectedIndex.value ? 'calc(var(--push-amt) * -1)' : 'var(--push-amt)'
  }
  return style
}

const liveMessage = computed(() =>
  selectedCharacter.value
    ? `${selectedCharacter.value.name} selected. Press Escape to flip back.`
    : ''
)

// ---- ambient parallax + impact shake ---------------------------------------------
// The whole stage leans toward the pointer (--mx / --my in -1..1, springy). Cards read these
// variables to tilt a little and shift their layers, and the red slash drifts the other way.
const stageRef = ref(null)
const shaking = ref(false)

const reduceMotion =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

const ambient = createSpring(2, ([x, y]) => {
  const el = stageRef.value
  if (!el) return
  el.style.setProperty('--mx', x.toFixed(3))
  el.style.setProperty('--my', y.toFixed(3))
})

function onAmbientMove(event) {
  if (event.pointerType !== 'mouse' || reduceMotion?.matches) return
  const nx = (event.clientX / window.innerWidth - 0.5) * 2
  const ny = (event.clientY / window.innerHeight - 0.5) * 2
  ambient.to([nx, ny], { k: 120, c: 20 })
}

function onAmbientLeave() {
  ambient.to([0, 0], { k: 90, c: 14 })
}

// a short shake as the chosen card lands (restart the animation even if it is already running)
watch(selectedId, async (id) => {
  if (!id || reduceMotion?.matches) return
  shaking.value = false
  await nextTick()
  requestAnimationFrame(() => {
    shaking.value = true
  })
})

// covers every way a card flips: click, tap, Enter / Space, number keys and Escape
watch(selectedId, (id, previous) => {
  if (id) playSfx('flip')
  else if (previous) playSfx('back')
})

function onStageAnimationEnd(event) {
  // sparks and rings inside the cards also fire animationend; only the stage's own counts
  if (event.target === event.currentTarget) shaking.value = false
}

const hoveredId = ref(null)
const previewId = computed(() => selectedId.value || hoveredId.value)

function openPortfolio(characterId) {
  emit('select', characterId)
}

function onCardEnter(character) {
  if (selectedId.value && selectedId.value !== character.id) return
  hoveredId.value = character.id
  emit('hover', character.accentRgb)
}

function onCardMove(character) {
  if (selectedId.value) return
  if (hoveredId.value !== character.id) {
    hoveredId.value = character.id
    emit('hover', character.accentRgb)
  }
}

function onCardLeave(character) {
  if (hoveredId.value === character.id) {
    hoveredId.value = null
  }
  emit('hover', selectedCharacter.value?.accentRgb ?? DEFAULT_ACCENT_RGB)
}

watch(selectedCharacter, (character) => {
  emit('hover', character?.accentRgb ?? DEFAULT_ACCENT_RGB)
})

watch(
  previewId,
  (id) => {
    emit('preview', id)
  },
  { immediate: true }
)

// --- keyboard -----------------------------------------------------------
const cardRefs = []

function setCardRef(el, index) {
  cardRefs[index] = el
}

function moveFocus(direction) {
  const count = props.characters.length
  const current = cardRefs.findIndex((c) => c?.$el?.contains(document.activeElement))
  let next
  if (current === -1) {
    next = selectedIndex.value >= 0 ? selectedIndex.value : direction > 0 ? 0 : count - 1
  } else {
    next = (current + direction + count) % count
  }
  cardRefs[next]?.focus()
  playSfx('hover')
}

function handleKeydown(event) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return

  if (event.key === 'Escape') {
    if (selectedId.value) clear()
    else emit('back')
    return
  }

  // While one character's formal photo card is open, lock the other characters
  if (selectedId.value) return

  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault()
    moveFocus(event.key === 'ArrowRight' ? 1 : -1)
    return
  }

  const num = Number(event.key)
  if (Number.isInteger(num) && num >= 1 && num <= props.characters.length) {
    select(props.characters[num - 1].id)
  }
}

function onStageClick(event) {
  if (!selectedId.value) return
  if (event.target.closest?.('.card')) return
  clear()
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  ambient.stop()
  emit('preview', null)
})
</script>

<template>
  <section
    class="select-screen"
    aria-label="Select your character"
    @pointermove="onAmbientMove"
    @pointerleave="onAmbientLeave"
  >
    <div class="select-topbar">
      <P5Button variant="ink" class="back-btn" @click="emit('back')">
        <svg viewBox="0 0 20 20" fill="none" class="back-icon" aria-hidden="true">
          <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" stroke-width="2.4" />
        </svg>
        <span>Back</span>
      </P5Button>
    </div>

    <div class="select-header">
      <h1 class="select-title">SELECT YOUR CHARACTER</h1>

      <div v-if="pendingSection" class="pending-notice">
        Selecting a character will open their
        <strong class="pending-highlight">{{ pendingSection }}</strong> section
      </div>
    </div>

    <div
      ref="stageRef"
      class="stage"
      :class="{ 'is-shaking': shaking }"
      role="group"
      aria-label="Team members"
      @click="onStageClick"
      @animationend="onStageAnimationEnd"
    >
      <TransitionGroup name="card" tag="div" class="cards" appear>
        <CharacterCard
          v-for="(character, index) in characters"
          :key="character.id"
          :ref="(el) => setCardRef(el, index)"
          :character="character"
          :selected="selectedId === character.id"
          :dimmed="selectedId !== null && selectedId !== character.id"
          :style="cardStyle(index)"
          @select="toggle"
          @open="openPortfolio"
          @pointerenter="onCardEnter(character)"
          @pointermove="onCardMove(character)"
          @pointerleave="onCardLeave(character)"
          @focusin="onCardEnter(character)"
          @focusout="onCardLeave(character)"
        />
      </TransitionGroup>
    </div>

    <p class="sr-only" aria-live="polite">{{ liveMessage }}</p>
  </section>
</template>

<style scoped>
.select-screen {
  position: relative;
  z-index: 10;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  max-height: 100dvh;
  margin: 0 auto;
  padding: clamp(14px, 2.4dvh, 28px) 24px clamp(14px, 2.8dvh, 36px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: clamp(8px, 1.8dvh, 22px);
  overflow: hidden;
}

.select-topbar {
  width: 100%;
  max-width: 1192px;
  margin: 0 auto;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.back-icon {
  flex: none;
  width: 16px;
  height: 16px;
}

.pulse-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--red, #e60012);
  box-shadow: 0 0 10px var(--red, #e60012);
  animation: dotPulse 2s ease-in-out infinite;
}

.select-header {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  max-width: 680px;
  margin: 0 auto;
}

.select-eyebrow {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.28em;
  padding: 6px 14px 6px calc(14px + 0.28em);
  margin-bottom: 14px;
  background: #0f0f0f;
  color: #f5f5f5;
  border: 2px solid #f5f5f5;
  transform: skewX(-12deg);
}

.select-title {
  display: inline-block;
  font-family: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;
  font-size: clamp(1.65rem, min(4.2vw, 5.4dvh), 3.1rem);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: 0.06em;
  padding: 0.12em 0.5em 0.06em;
  color: #0f0f0f;
  background: #f5f5f5;
  box-shadow: 6px 6px 0 var(--red, #e60012);
  transform: skewX(-10deg) rotate(-1.5deg);
  transition: box-shadow 240ms var(--ease);
  margin-bottom: 0;
}

.select-subtitle {
  display: inline-block;
  max-width: 100%;
  padding: 10px 16px;
  font-size: 0.92rem;
  line-height: 1.6;
  color: rgba(245, 245, 245, 0.92);
  background: rgba(15, 15, 15, 0.86);
  border-left: 4px solid var(--red, #e60012);
}

.pending-notice {
  display: inline-block;
  margin-top: 14px;
  padding: 6px 16px;
  background: #0f0f0f;
  border: 2px solid #f5f5f5;
  border-left: 4px solid var(--red, #e60012);
  font-size: 0.78rem;
  color: #f5f5f5;
}

.pending-highlight {
  text-transform: capitalize;
  color: #ffffff;
}

/* ---- card stage --------------------------------------------------------- */
.stage {
  --card-w: clamp(160px, min(21vw, 32dvh), 240px);
  --card-s: 1;
  --overlap: -24px;
  --push-amt: 16px;

  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: clamp(10px, 2.2dvh, 32px) 16px clamp(14px, 2.8dvh, 36px);
  perspective: 1400px; /* parent of the 3D cards */
  /* full-bleed so the slash can run edge to edge and be clipped at the viewport */
  align-self: center;
  width: 100vw;
  overflow-x: clip;
}

/* TransitionGroup wrapper: layout-transparent so cards share one stacking context */
.cards {
  display: contents;
}

.keyboard-hint {
  width: fit-content;
  max-width: 100%;
  margin: 0 auto;
  padding: 6px 14px;
  text-align: center;
  font-size: 0.75rem;
  color: rgba(245, 245, 245, 0.8);
  background: rgba(15, 15, 15, 0.86);
}

.keyboard-hint kbd {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-family: inherit;
  font-size: 0.7rem;
  color: rgba(226, 226, 238, 0.85);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* impact shake: a few quick jolts that decay */
.stage.is-shaking {
  animation: stageShake 320ms cubic-bezier(0.36, 0.07, 0.19, 0.97) 230ms;
}

@keyframes stageShake {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }
  15% {
    transform: translate3d(-7px, 3px, 0) rotate(-0.25deg);
  }
  32% {
    transform: translate3d(6px, -4px, 0) rotate(0.2deg);
  }
  50% {
    transform: translate3d(-4px, 2px, 0);
  }
  68% {
    transform: translate3d(3px, -2px, 0);
  }
  84% {
    transform: translate3d(-1px, 1px, 0);
  }
}

@keyframes dotPulse {
  0%,
  100% {
    opacity: 0.7;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.25);
  }
}

@media (max-height: 740px) {
  .stage {
    --card-s: 0.86;
    --overlap: -20px;
    --push-amt: 12px;
  }
}

@media (max-width: 900px) {
  .stage {
    --card-w: clamp(140px, min(22vw, 30dvh), 180px);
    --card-s: 0.75;
    --overlap: -22px;
    --push-amt: 12px;
  }
}

/* phones: 2x2 grid fitting cleanly inside 100dvh with no scrolling */
@media (max-width: 600px) {
  .select-screen {
    padding: 12px 14px 16px;
    gap: 10px;
  }

  .stage {
    --card-w: min(42vw, 24dvh);
    --card-s: 0.65;
    --overlap: 0px;
    --push-amt: 6px;

    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-content: center;
    gap: 14px 12px;
    justify-items: center;
    padding: 8px 12px 12px;
  }

  .stage :deep(.card) {
    max-width: 190px;
  }

  .select-title {
    letter-spacing: 0.1em;
    padding-left: 0.35em;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stage.is-shaking {
    animation: none;
  }
}
</style>
