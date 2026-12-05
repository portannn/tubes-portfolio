<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import CharacterAvatar from './CharacterAvatar.vue'
import { playSfx } from '../composables/useSfx'
import { createSpring } from '../composables/useSpring'

/**
 * Persona 5 style character card.
 *
 * Structure (3D):
 *   .card            wrapper: resting tilt / scale / dim "slide back" (perspective comes from the parent)
 *     .tilt          preserve-3d, pivots toward the mouse; owns --px/--py/--hv (spring driven)
 *       .cast        drop shadow plane behind the card, slides opposite to the tilt
 *       .flip        preserve-3d, spins on the Y axis
 *         .front     <button aria-pressed>  — number, icon, name, role (+ parallax layers, glare)
 *         .back      photo, name label, role tag, VIEW PORTFOLIO
 *     .burst         sparks + shock ring when the card is selected
 *
 * Parent contract (CSS custom properties, all optional):
 *   --tilt, --lift, --push, --z, --stagger, --card-w, --card-s
 *   --mx, --my   ambient pointer position (-1..1) set on the stage: every card leans a little toward it
 * Enter animation: the parent wraps cards in <TransitionGroup name="card" appear>.
 */
const props = defineProps({
  character: { type: Object, required: true },
  selected: { type: Boolean, default: false },
  dimmed: { type: Boolean, default: false },
})

// `select` = toggle this card (flip / flip back). `open` = VIEW PORTFOLIO.
const emit = defineEmits(['select', 'open'])

const frontRef = ref(null)
const photoFailed = ref(false)
const frontArtFailed = ref(false)
const showingFront = ref(false)

function flipCardFace() {
  if (!props.selected) return
  showingFront.value = !showingFront.value
  playSfx('flip')
}

watch(
  () => props.character.avatarUrl,
  () => {
    photoFailed.value = false
  }
)

const frontArtSrc = computed(
  () => props.character.cardFrontUrl || props.character.teaserAvatarUrl || ''
)

watch(frontArtSrc, () => {
  frontArtFailed.value = false
})

const hasPhoto = computed(() => Boolean(props.character.avatarUrl) && !photoFailed.value)
const hasFrontArt = computed(() => Boolean(frontArtSrc.value) && !frontArtFailed.value)

const initials = computed(() => {
  const words = (props.character.name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const raw = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)
  return raw.toUpperCase()
})

const letters = computed(() => Array.from((props.character.name || '').toUpperCase()))
const slashDisplayName = computed(() =>
  (props.character.fullName || props.character.name || '').toUpperCase()
)

const cardThemeStyle = computed(() => {
  const t = props.character.theme
  if (!t) return {}
  return {
    '--char-accent': t.accent,
    '--char-deep': t.deep,
    '--char-on': t.onAccent,
    '--char-on-shadow': t.onAccentShadow || '#0f0f0f',
    '--char-on-paper': t.onPaper,
    '--char-rgb': t.rgb,
  }
})

// ---- pointer-driven 3D tilt + parallax -----------------------------------------
// The pointer position inside the card (-1..1 on both axes) and a hover amount (0..1) are the
// three channels of one spring. They are written as CSS variables on .tilt and everything
// visual (rotation, layer parallax, glare, shine, rim light, cast shadow) is derived from them
// in CSS, so JS touches the DOM once per frame and only the tilt element.
//
// Tilt direction is "pressed in": the edge nearest the cursor recedes. To invert (edge pops
// toward you) flip the sign of the rotate() terms in `.tilt`.
const FOLLOW = { k: 1500, c: 58 } // stiff, damping ratio ~0.75: ~100 ms to reach 90% of a jump (rise time ~ 3.9 / sqrt(k))
const RELEASE = { k: 190, c: 11 } // loose, damping ratio ~0.4: swings back past centre and settles

const hostRef = ref(null)
const tiltRef = ref(null)

const reduceMotion =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

const spring = createSpring(3, ([x, y, hover]) => {
  const el = tiltRef.value
  if (!el) return
  el.style.setProperty('--px', x.toFixed(3))
  el.style.setProperty('--py', y.toFixed(3))
  el.style.setProperty('--hv', hover.toFixed(3))
})

const clamp = (v) => Math.max(-1, Math.min(1, v))

function onPointerMove(event) {
  if (props.dimmed || event.pointerType !== 'mouse' || reduceMotion?.matches) return
  // the wrapper is not rotated by .tilt, so its rect is stable while tilting
  const rect = hostRef.value?.getBoundingClientRect()
  if (!rect || !rect.width || !rect.height) return
  const nx = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2)
  const ny = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2)
  spring.to([nx, ny, 1], FOLLOW)
}

function onPointerLeave() {
  spring.to([0, 0, 0], RELEASE)
}

watch(
  () => props.dimmed,
  (isDimmed) => {
    if (isDimmed) spring.to([0, 0, 0], RELEASE)
  }
)

onBeforeUnmount(() => spring.stop())

// ---- select burst: white flash on the back face, shock ring and sparks -----------
// Re-rendering with a new :key restarts the CSS animations, so no timers are needed.
const burst = ref(0)
const sparks = ref([])

const rand = (min, max) => min + Math.random() * (max - min)

watch(
  () => props.selected,
  (isSelected) => {
    if (!isSelected) {
      showingFront.value = false
      return
    }
    showingFront.value = false
    if (reduceMotion?.matches) return
    sparks.value = Array.from({ length: 14 }, (_, i) => ({
      id: i,
      angle: (360 / 14) * i + rand(-12, 12),
      dist: rand(120, 250),
      len: rand(20, 44),
      delay: Math.round(rand(0, 80)),
      color: i % 3 === 0 ? 'var(--paper)' : 'var(--red)',
    }))
    burst.value++
  }
)

defineExpose({
  focus: () => frontRef.value?.focus(),
})
</script>

<template>
  <div
    ref="hostRef"
    class="card"
    :class="{
      'is-selected': selected,
      'is-dimmed': dimmed,
      'is-flipped-front': selected && showingFront,
    }"
    :data-character-id="character.id"
    :style="cardThemeStyle"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <span class="card-slash" aria-hidden="true">
      <span class="card-slash__marquee">
        <span class="card-slash__track">
          <span v-for="n in 28" :key="n" class="card-slash__item">
            <span class="card-slash__name">{{ slashDisplayName }}</span>
            <span class="card-slash__sep">★</span>
            <span class="card-slash__code">{{ character.code }}</span>
            <span class="card-slash__sep">★</span>
          </span>
        </span>
      </span>
      <span class="card-slash__sheen"></span>
    </span>
    <div ref="tiltRef" class="tilt">
      <span class="cast" aria-hidden="true"></span>
      <div class="flip">
        <!-- FRONT -->
        <div
          class="face front-wrap"
          :inert="dimmed || (selected && !showingFront)"
          :aria-hidden="selected && !showingFront ? 'true' : null"
        >
          <button
            ref="frontRef"
            type="button"
            class="front"
            :tabindex="dimmed || (selected && !showingFront) ? -1 : null"
            :aria-pressed="selected"
            :aria-label="`${character.name}, ${character.role}`"
            @click="emit('select', character.id)"
          >
            <span class="frame" aria-hidden="true"></span>

            <span class="num" aria-hidden="true">{{ character.code }}</span>

            <span class="icon" aria-hidden="true">
              <img
                v-if="hasFrontArt"
                class="front-art"
                :src="frontArtSrc"
                alt=""
                draggable="false"
                @error="frontArtFailed = true"
              />
              <span v-else class="icon-inner"><CharacterAvatar :character="character" size="md" prefer-teaser /></span>
            </span>

            <span class="front-text" aria-hidden="true">
              <span class="name">
                <span v-for="(letter, i) in letters" :key="i" class="ltr">{{ letter }}</span>
              </span>
              <span class="role">{{ character.role }}</span>
            </span>

            <span class="fx" aria-hidden="true">
              <i class="glare"></i>
              <i class="shine"></i>
              <i class="rim"></i>
            </span>

            <span class="dim dim-sat" aria-hidden="true"></span>
            <span class="dim dim-ink" aria-hidden="true"></span>
          </button>

          <button
            v-if="selected && showingFront"
            type="button"
            class="flip-back-btn"
            :aria-label="`Balik ke foto formal ${character.name}`"
            title="Balik ke foto formal"
            @click.stop="flipCardFace"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 14L4 9l5-5"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="square"
                stroke-linejoin="miter"
              />
              <path
                d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="square"
              />
            </svg>
          </button>
        </div>

        <!-- BACK (inert while hidden so its button is not tabbable) -->
        <div
          class="face back"
          :inert="!selected || showingFront"
          :aria-hidden="!selected || showingFront ? 'true' : null"
          @click="emit('select', character.id)"
        >
          <div class="back-inner">
            <div class="photo">
              <div class="photo-inner">
                <img
                  v-if="hasPhoto"
                  class="photo-img"
                  :src="character.avatarUrl"
                  :alt="`Photo of ${character.name}`"
                  draggable="false"
                  @error="photoFailed = true"
                />
                <div v-else class="fallback" role="img" :aria-label="`${character.name} initials`">
                  <span>{{ initials }}</span>
                </div>
              </div>
            </div>

            <div class="meta">
              <span class="label">{{ character.name }}</span>
              <span class="tag">{{ character.role }}</span>
            </div>

            <button
              type="button"
              class="view-btn"
              :aria-label="`View ${character.name}'s portfolio`"
              @click.stop="emit('open', character.id)"
            >
              VIEW PORTFOLIO
            </button>

            <span class="fx" aria-hidden="true">
              <i class="glare"></i>
              <i class="shine"></i>
              <i class="rim"></i>
            </span>
            <span v-if="burst" :key="`flash-${burst}`" class="flash" aria-hidden="true"></span>
          </div>

          <button
            type="button"
            class="flip-back-btn"
            :aria-label="`Balik kartu ${character.name} ke foto karakter`"
            title="Balik ke foto karakter"
            @click.stop="flipCardFace"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 14L4 9l5-5"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="square"
                stroke-linejoin="miter"
              />
              <path
                d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="square"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <span v-if="burst" :key="`burst-${burst}`" class="burst" aria-hidden="true">
      <i class="shock"></i>
      <i
        v-for="spark in sparks"
        :key="spark.id"
        class="spark"
        :style="{
          '--a': `${spark.angle}deg`,
          '--d': spark.dist,
          '--w': spark.len,
          '--dl': spark.delay,
          '--c': spark.color,
        }"
      ></i>
    </span>
  </div>
</template>

<style scoped>
.card {
  --red: #e60012;
  --card-deep: #5c0008;
  --card-on: #f5f5f5;
  --card-on-paper: #e60012;
  --card-rgb: 230, 0, 18;
  --ink: #0f0f0f;
  --paper: #f5f5f5;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  /* slight overshoot, then settle */
  --ease-spin: cubic-bezier(0.2, 1.3, 0.4, 1);
  --s: var(--card-s, 1);
  --font-p5: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;
  --halftone: radial-gradient(circle, rgba(var(--card-rgb), 0.42) 1.4px, transparent 1.9px);

  position: relative;
  flex: none;
  width: var(--card-w, 240px);
  aspect-ratio: 3 / 4.3;
  z-index: var(--z, 1);
  transform-style: preserve-3d;
  transform: translate3d(0, var(--lift, 0px), 0) rotate(var(--tilt, 0deg)) scale(1);
  transition:
    transform 340ms var(--ease),
    z-index 0s linear 180ms; /* keep elevated while slash fades or flip-back starts */
  will-change: transform, opacity;
  -webkit-tap-highlight-color: transparent;
}

/* character-specific palette activates on hover (when unlocked) and on click (selected) */
.card.is-selected,
.card:not(.is-dimmed):hover,
.card:not(.is-dimmed):has(.front:focus-visible) {
  --red: var(--char-accent, #e60012);
  --card-deep: var(--char-deep, #5c0008);
  --card-on: var(--char-on, #f5f5f5);
  --card-on-paper: var(--char-on-paper, #e60012);
  --card-rgb: var(--char-rgb, 230, 0, 18);
}

/* ---- per-card full-bleed diagonal slash behind hovered / selected card only ---- */
.card-slash {
  position: absolute;
  left: 50%;
  top: 20%;
  width: 240vw;
  height: 54%;
  margin-left: -120vw;
  overflow: hidden;
  background: var(--char-accent, var(--red));
  border-top: 7px solid var(--ink);
  border-bottom: 7px solid var(--ink);
  box-shadow:
    0 12px 26px rgba(0, 0, 0, 0.6),
    0 -8px 20px rgba(0, 0, 0, 0.45);
  pointer-events: none;
  opacity: 0;
  transform-origin: center center;
  /* placed behind the card's 540deg Y-spin half-width (~120px) so the spinning card never clips it */
  transform: translate3d(0, 0, -140px) rotate(-6deg) skewX(-14deg) scaleX(0.04) scaleY(0.85);
  transition:
    transform 340ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 180ms var(--ease),
    background-color 240ms var(--ease);
  will-change: transform, opacity;
}

.card-slash::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, rgba(15, 15, 15, 0.32) 2px, transparent 2.6px) 0 0 / 12px 12px;
  -webkit-mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0.25) 15%, #000 50%, rgba(0, 0, 0, 0.25) 85%);
  mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0.25) 15%, #000 50%, rgba(0, 0, 0, 0.25) 85%);
}

.card-slash::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 13%;
  height: 6px;
  background: var(--paper);
  box-shadow:
    0 2px 0 var(--ink),
    0 -2px 0 var(--ink);
  transform: scaleX(0);
  transform-origin: center center;
  transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1) 70ms;
}

.card-slash__marquee {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 18%;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.card-slash__track {
  display: inline-flex;
  align-items: center;
  width: max-content;
  white-space: nowrap;
  will-change: transform;
  animation: slashMarquee 58s linear infinite;
  animation-play-state: paused;
}

.card-slash__item {
  display: inline-flex;
  align-items: center;
  gap: 0.45em;
  padding-right: 0.45em;
  font-family: var(--font-p5);
  font-size: clamp(2rem, 4.4vw, 3.6rem);
  line-height: 1;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--char-on, var(--paper));
  text-shadow: 3px 3px 0 var(--char-on-shadow, var(--ink));
}

.card-slash__code {
  padding: 0.06em 0.22em 0.02em;
  font-size: 0.72em;
  color: var(--paper);
  background: var(--ink);
  text-shadow: none;
}

.card-slash__sep {
  font-size: 0.55em;
  opacity: 0.85;
  text-shadow: none;
}

.card-slash__sheen {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    105deg,
    transparent 35%,
    rgba(255, 255, 255, 0.5) 48%,
    rgba(255, 255, 255, 0.85) 52%,
    transparent 65%
  );
  transform: translateX(-100%);
  opacity: 0;
}

/* ---- state: selected / dimmed / hover ---------------------------------- */
.card.is-selected {
  z-index: 20;
  transform: translate3d(0, calc(-22px * var(--s)), 0) rotate(0deg) scale(1.12);
  transition:
    transform 300ms var(--ease),
    z-index 0s;
}

.card.is-selected .card-slash {
  opacity: 1;
  transform: translate3d(
      calc(var(--mx, 0) * -28px * var(--s)),
      calc(var(--my, 0) * -14px * var(--s)),
      -140px
    )
    rotate(-5.5deg) skewX(-15deg) scaleX(1) scaleY(1.12);
}

.card.is-selected .card-slash::after {
  transform: scaleX(1);
}

.card.is-selected .card-slash__track {
  animation-play-state: running;
}

.card.is-selected .card-slash__sheen {
  opacity: 1;
  animation: slashSheen 680ms var(--ease) 100ms forwards;
}

.card.is-dimmed {
  pointer-events: none;
  user-select: none;
  transform: translate3d(var(--push, 0px), calc(var(--lift, 0px) + 10px), -70px)
    rotate(var(--tilt, 0deg)) scale(0.96);
}

@media (hover: hover) {
  .card:not(.is-selected):not(.is-dimmed):hover {
    z-index: 15;
    transform: translate3d(var(--push, 0px), calc(var(--lift, 0px) - 14px), 0)
      rotate(calc(var(--tilt, 0deg) * 0.35)) scale(1.06);
    transition:
      transform 280ms cubic-bezier(0.22, 1.25, 0.36, 1),
      z-index 0s;
  }
}

/* visible keyboard focus: dashed ring + elevation */
.card:not(.is-dimmed):has(.front:focus-visible) {
  outline: 3px dashed var(--paper);
  outline-offset: 10px;
}

.card:not(.is-selected):not(.is-dimmed):has(.front:focus-visible) {
  z-index: 15;
  transition:
    transform 280ms cubic-bezier(0.22, 1.25, 0.36, 1),
    z-index 0s;
}

/* ---- enter (TransitionGroup name="card" appear) ------------------------- */
.card-enter-from {
  opacity: 0;
  transform: translate3d(0, 56px, 0) rotate(calc(var(--tilt, 0deg) - 5deg)) scale(0.9);
}

.card-enter-active {
  transition:
    transform 420ms var(--ease) var(--stagger, 0ms),
    opacity 240ms var(--ease) var(--stagger, 0ms);
}

/* ---- pointer tilt + parallax (--px / --py / --hv are written by JS, see the spring) ---- */
.tilt {
  --tmax: 18; /* degrees at the card edge */
  /* pointer position seen by the layers: the card's own pointer plus a little of the ambient one */
  --ax: calc(var(--px, 0) + var(--mx, 0) * 0.45);
  --ay: calc(var(--py, 0) + var(--my, 0) * 0.45);

  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  transform: rotateX(calc(var(--py, 0) * var(--tmax) * -1deg + var(--my, 0) * -3deg))
    rotateY(calc(var(--px, 0) * var(--tmax) * 1deg + var(--mx, 0) * 4deg));
  will-change: transform;
}

.is-selected .tilt {
  --tmax: 8; /* calmer on the back face so the button stays easy to hit */
}

/* drop shadow plane: sits behind the card and slides away from the pointer */
.cast {
  position: absolute;
  inset: 0;
  background: #000;
  opacity: calc(0.16 + var(--hv, 0) * 0.34);
  box-shadow: 0 0 calc(30px * var(--s)) calc(10px * var(--s)) rgba(0, 0, 0, 0.6);
  transform: translate3d(
      calc(var(--ax, 0) * -24px * var(--s)),
      calc(var(--ay, 0) * -24px * var(--s) + 14px * var(--s)),
      -36px
    )
    scale(0.97);
  pointer-events: none;
  transition: opacity 200ms ease-out;
}

/* a plane behind the card would cut through it while it spins */
.is-selected .cast {
  opacity: 0;
}

/* ---- flip --------------------------------------------------------------- */
.flip {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  transform: rotateY(0deg);
  transition: transform 450ms var(--ease-spin);
  will-change: transform;
}

/* 540deg = 1.5 turns: spins and lands on the back face */
.is-selected .flip {
  transform: rotateY(540deg);
}

/* corner flip button: rotates only the card back to the character art while keeping the slash active */
.is-selected.is-flipped-front .flip {
  transform: rotateY(360deg);
}

.face {
  position: absolute;
  inset: 0;
  margin: 0;
  padding: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* ---- front -------------------------------------------------------------- */
.front {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: calc(14px * var(--s)) calc(12px * var(--s)) calc(16px * var(--s));
  background: var(--ink);
  color: var(--paper);
  text-align: center;
  cursor: pointer;
  touch-action: manipulation;
  box-shadow: calc(-6px * var(--s)) calc(6px * var(--s)) 0 var(--card-deep);
  transition: box-shadow 220ms var(--ease);
}

.front::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(118deg, transparent 0 54%, var(--red) 54% 68%, transparent 68%),
    var(--halftone) 0 0 / 9px 9px;
  opacity: 0.9;
  /* deepest layer: moves against the pointer, slightly oversized so the edges never show */
  scale: 1.14;
  translate: calc(var(--ax, 0) * -14px * var(--s)) calc(var(--ay, 0) * -14px * var(--s));
}

.frame {
  position: absolute;
  inset: 0;
  z-index: 4;
  border: max(3px, calc(4px * var(--s))) solid var(--paper);
  pointer-events: none;
}

.num {
  position: relative;
  z-index: 3;
  align-self: flex-start;
  font-family: var(--font-p5);
  font-size: max(20px, calc(34px * var(--s)));
  line-height: 1;
  letter-spacing: 0.04em;
  padding: 0.1em 0.35em 0.05em;
  background: var(--red);
  color: var(--card-on);
  transform: skewX(-12deg) rotate(-3deg);
  box-shadow: 3px 3px 0 var(--paper);
  translate: calc(var(--ax, 0) * 18px * var(--s)) calc(var(--ay, 0) * 18px * var(--s));
  transition:
    background-color 220ms var(--ease),
    color 220ms var(--ease);
}

.icon {
  position: absolute;
  left: -4%;
  right: -4%;
  top: 10%;
  bottom: 10%;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  pointer-events: none;
  translate: calc(var(--ax, 0) * 18px * var(--s)) calc(var(--ay, 0) * 14px * var(--s));
}

.front-art {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: bottom center;
  user-select: none;
  filter:
    drop-shadow(1.5px 0 0 rgba(245, 245, 245, 0.92))
    drop-shadow(-1.5px 0 0 rgba(245, 245, 245, 0.92))
    drop-shadow(0 1.5px 0 rgba(245, 245, 245, 0.92))
    drop-shadow(0 -1.5px 0 rgba(245, 245, 245, 0.92))
    drop-shadow(0 8px 14px rgba(0, 0, 0, 0.7));
}

.icon-inner {
  position: absolute;
  left: 50%;
  top: 50%;
  display: block;
  width: 96px;
  height: 96px;
  margin: -48px 0 0 -48px;
  transform: scale(var(--s));
}

.front-text {
  position: relative;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(8px * var(--s));
  max-width: 100%;
  translate: calc(var(--ax, 0) * 12px * var(--s)) calc(var(--ay, 0) * 12px * var(--s));
}

/* ransom-note lettering */
.name {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 2px;
  font-family: var(--font-p5);
  font-size: max(18px, calc(28px * var(--s)));
  line-height: 1;
}

.ltr {
  display: inline-block;
  padding: 0.08em 0.16em 0.02em;
  background: var(--paper);
  color: var(--ink);
}

.ltr:nth-child(3n + 2) {
  background: var(--red);
  color: var(--card-on);
  transform: rotate(-4deg) translateY(-2px);
  transition:
    background-color 220ms var(--ease),
    color 220ms var(--ease);
}

.ltr:nth-child(3n + 3) {
  background: var(--ink);
  color: var(--paper);
  outline: 2px solid var(--paper);
  transform: rotate(3deg) translateY(1px);
}

.ltr:nth-child(3n + 1) {
  transform: rotate(-1.5deg);
}

.role {
  max-width: 100%;
  font-size: max(10px, calc(12px * var(--s)));
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 0.3em 0.9em;
  background: var(--paper);
  color: var(--ink);
  transform: skewX(-12deg);
}

/* dim = darken + desaturate, via two overlays whose opacity is animated */
.dim {
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  opacity: 0;
  transition: opacity 240ms var(--ease);
}

.dim-sat {
  background: #808080;
  mix-blend-mode: saturation;
}

.dim-ink {
  background: var(--ink);
}

.is-dimmed .dim-sat {
  opacity: 0.9;
}

.is-dimmed .dim-ink {
  opacity: 0.55;
}

/* ---- back --------------------------------------------------------------- */
.back {
  transform: rotateY(180deg);
  background: var(--ink);
  outline: max(3px, calc(4px * var(--s))) solid var(--red);
  box-shadow: calc(10px * var(--s)) calc(10px * var(--s)) 0 var(--paper);
  cursor: pointer;
}

.back-inner {
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: calc(6px * var(--s));
  padding: max(5px, calc(8px * var(--s)));
  background: var(--halftone) 0 0 / 9px 9px;
  isolation: isolate; /* keep the glare's blend mode inside this face */
}

/* cut-out photo: white outer shape + inner shape with the same jagged edge */
.photo {
  --cut: polygon(0 4%, 97% 0, 100% 95%, 3% 100%);
  position: relative;
  flex: 1 1 0;
  min-height: 0;
  background: var(--paper);
  clip-path: var(--cut);
}

.photo-inner {
  position: absolute;
  inset: max(3px, calc(6px * var(--s)));
  overflow: hidden;
  background: var(--ink);
  clip-path: var(--cut);
}

.photo-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 15%;
  user-select: none;
  scale: 1.07;
  translate: calc(var(--ax, 0) * -6px * var(--s)) calc(var(--ay, 0) * -5px * var(--s));
}

.fallback {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  background-color: var(--red);
  background-image: radial-gradient(circle, rgba(15, 15, 15, 0.55) 2px, transparent 2.6px);
  background-size: 10px 10px;
}

.fallback span {
  font-family: var(--font-p5);
  font-size: max(44px, calc(84px * var(--s)));
  line-height: 1;
  letter-spacing: 0.04em;
  color: var(--card-on);
  text-shadow: 4px 4px 0 var(--ink);
  transform: skewX(-10deg) rotate(-4deg);
  translate: calc(var(--ax, 0) * 16px * var(--s)) calc(var(--ay, 0) * 16px * var(--s));
}

.meta {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0;
  margin-top: calc(-24px * var(--s));
  padding-left: calc(4px * var(--s));
  translate: calc(var(--ax, 0) * 18px * var(--s)) calc(var(--ay, 0) * 14px * var(--s));
}

.label {
  max-width: 100%;
  font-family: var(--font-p5);
  font-size: max(18px, calc(30px * var(--s)));
  line-height: 1;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  padding: 0.1em 0.45em 0.06em;
  background: var(--paper);
  color: var(--ink);
  transform: skewX(-12deg) rotate(-2deg);
  box-shadow: 4px 4px 0 var(--red);
}

.tag {
  max-width: 100%;
  margin: -2px 0 0 calc(16px * var(--s));
  font-size: max(10px, calc(12px * var(--s)));
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 0.25em 0.8em;
  background: var(--ink);
  color: var(--paper);
  border: 2px solid var(--paper);
  transform: skewX(-12deg);
}

.view-btn {
  display: block;
  width: 100%;
  min-height: 40px;
  padding: 0.55em 0.4em;
  font-family: var(--font-p5);
  font-size: max(13px, calc(16px * var(--s)));
  letter-spacing: 0.08em;
  line-height: 1.1;
  background: var(--red);
  color: var(--card-on);
  transform: skewX(-8deg);
  box-shadow: 3px 3px 0 var(--paper);
  touch-action: manipulation;
  transition:
    transform 160ms var(--ease),
    background-color 180ms var(--ease),
    color 180ms var(--ease);
}

.view-btn:hover,
.view-btn:focus-visible {
  background: var(--paper);
  color: var(--card-on-paper);
  transform: skewX(-8deg) translate(-2px, -2px);
}

.view-btn:active {
  transform: skewX(-8deg) translate(2px, 2px);
}

.view-btn:focus-visible {
  outline: 3px solid var(--paper);
  outline-offset: 3px;
}

/* small Persona-styled flip-back button on the top-right corner of the card */
.flip-back-btn {
  position: absolute;
  top: calc(-10px * var(--s));
  right: calc(-10px * var(--s));
  z-index: 8;
  display: grid;
  place-items: center;
  width: max(28px, calc(32px * var(--s)));
  height: max(28px, calc(32px * var(--s)));
  color: var(--paper);
  background: var(--ink);
  border: 2px solid var(--paper);
  box-shadow: 3px 3px 0 var(--red);
  transform: skewX(-10deg) rotate(3deg);
  touch-action: manipulation;
  transition:
    transform 180ms var(--ease),
    background-color 180ms var(--ease),
    color 180ms var(--ease),
    box-shadow 180ms var(--ease);
}

.flip-back-btn svg {
  width: max(14px, calc(16px * var(--s)));
  height: max(14px, calc(16px * var(--s)));
  transform: skewX(10deg);
  transition: transform 240ms var(--ease);
}

.flip-back-btn:hover,
.flip-back-btn:focus-visible {
  color: var(--card-on);
  background: var(--red);
  box-shadow: 4px 4px 0 var(--paper);
  transform: skewX(-10deg) rotate(3deg) translate(-2px, -2px);
}

.flip-back-btn:hover svg {
  transform: skewX(10deg) translateX(-1px);
}

.flip-back-btn:active {
  transform: skewX(-10deg) rotate(3deg) translate(1px, 1px);
}

.flip-back-btn:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 3px;
}

/* ---- light effects: glare, shine, rim (all driven by --px / --py / --hv) ------ */
.fx {
  position: absolute;
  inset: 0;
  z-index: 5;
  overflow: hidden;
  pointer-events: none;
}

/* a hot spot that sits exactly under the pointer: the element is 2x the face, so
   translating it by 25% of its own width per unit of pointer offset tracks the cursor 1:1 */
.glare {
  position: absolute;
  left: -50%;
  top: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(
    circle at 50% 50%,
    rgba(255, 255, 255, 0.85) 0,
    rgba(255, 255, 255, 0.32) 8%,
    rgba(255, 190, 190, 0.1) 20%,
    transparent 36%
  );
  mix-blend-mode: screen;
  opacity: calc(var(--hv, 0) * 0.50);
  transform: translate3d(calc(var(--px, 0) * 25%), calc(var(--py, 0) * 25%), 0);
}

/* a diagonal light bar that sweeps across as the pointer moves left and right */
.shine {
  position: absolute;
  top: -25%;
  bottom: -25%;
  left: 0;
  width: 30%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.55) 45%,
    rgba(255, 255, 255, 0.85) 50%,
    rgba(255, 255, 255, 0.55) 55%,
    transparent
  );
  mix-blend-mode: overlay;
  opacity: calc(var(--hv, 0) * 0.50);
  transform: translate3d(calc(110% + var(--px, 0) * 210%), 0, 0) skewX(-18deg);
}

.shine::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 150%;
  width: 22%;
  background: rgba(255, 255, 255, 0.55);
}

/* white edge + character-colored inner glow */
.rim {
  position: absolute;
  inset: 0;
  box-shadow:
    inset 0 0 0 max(2px, calc(3px * var(--s))) rgba(255, 255, 255, 0.9),
    inset 0 0 calc(30px * var(--s)) rgba(var(--card-rgb), 0.85);
  opacity: calc(var(--hv, 0) * 0.9);
}

/* ---- select burst -------------------------------------------------------- */
.flash {
  position: absolute;
  inset: 0;
  z-index: 6;
  background: #fff;
  opacity: 0;
  pointer-events: none;
  animation: flash 420ms ease-out 170ms forwards; /* lands with the spin */
}

.burst {
  position: absolute;
  inset: 0;
  z-index: 30;
  pointer-events: none;
  transform: translateZ(80px); /* in front of the spinning card */
}

.shock {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 130%;
  aspect-ratio: 1;
  box-sizing: border-box;
  border: 5px solid var(--paper);
  opacity: 0;
  transform: translate(-50%, -50%) skewX(-12deg) scale(0.4);
  animation: shock 560ms var(--ease) 150ms forwards;
}

.spark {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(var(--w) * 1px * var(--s));
  height: calc(5px * var(--s));
  background: var(--c);
  clip-path: polygon(0 45%, 100% 0, 100% 100%);
  opacity: 0;
  transform: translate(-50%, -50%) rotate(var(--a)) translateX(0);
  animation: spark 640ms cubic-bezier(0.12, 0.8, 0.3, 1) calc(140ms + var(--dl) * 1ms) forwards;
}

@keyframes flash {
  from {
    opacity: 0.95;
  }
  to {
    opacity: 0;
  }
}

@keyframes shock {
  from {
    opacity: 0.95;
    transform: translate(-50%, -50%) skewX(-12deg) scale(0.4);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) skewX(-12deg) scale(1.7);
  }
}

@keyframes spark {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) rotate(var(--a)) translateX(calc(var(--d) * 0.22px * var(--s))) scaleX(0.5);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) rotate(var(--a)) translateX(calc(var(--d) * 1px * var(--s))) scaleX(1.5);
  }
}

@keyframes slashSheen {
  from {
    transform: translateX(-120%);
  }
  to {
    transform: translateX(130%);
  }
}

@keyframes slashMarquee {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-50%);
  }
}

/* ---- small screens ------------------------------------------------------ */
@media (max-width: 600px) {
  .card.is-selected {
    transform: translate3d(0, -10px, 0) rotate(0deg) scale(1.12);
  }
}

/* ---- reduced motion: no spin, no travel — crossfade the faces ----------- */
@media (prefers-reduced-motion: reduce) {
  .card,
  .card.is-selected {
    transition: opacity 140ms ease-out;
  }

  .card-slash {
    display: none;
  }

  .card-enter-from {
    transform: translate3d(0, var(--lift, 0px), 0) rotate(var(--tilt, 0deg)) scale(1);
  }

  .card-enter-active {
    transition: opacity 160ms ease-out var(--stagger, 0ms);
  }

  .tilt {
    transform: none;
    transition: none;
  }

  /* no parallax, no light effects, no burst */
  .fx,
  .cast,
  .burst,
  .flash {
    display: none;
  }

  .front::before,
  .num,
  .icon,
  .front-text,
  .photo-img,
  .fallback span,
  .meta {
    translate: none;
  }

  .front::before,
  .photo-img {
    scale: none;
  }

  .flip,
  .is-selected .flip,
  .is-selected.is-flipped-front .flip {
    transform: none;
    transition: none;
  }

  .back {
    transform: none;
    opacity: 0;
    pointer-events: none;
    transition: opacity 160ms ease-out;
  }

  .front-wrap {
    transition: opacity 160ms ease-out;
  }

  .is-selected .back {
    opacity: 1;
    pointer-events: auto;
  }

  .is-selected .front-wrap {
    opacity: 0;
    pointer-events: none;
  }

  .is-selected.is-flipped-front .back {
    opacity: 0;
    pointer-events: none;
  }

  .is-selected.is-flipped-front .front-wrap {
    opacity: 1;
    pointer-events: auto;
  }

  .view-btn,
  .flip-back-btn,
  .flip-back-btn svg {
    transition: none;
  }
}
</style>
