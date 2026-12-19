<script setup>
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useDialog } from '../../composables/useDialog'
import { playSfx } from '../../composables/useSfx'
import P5Button from './P5Button.vue'

/**
 * A character asks something: portrait, name tag and speech box in the style of Persona 5's
 * dialogue, as a modal dialog. The box shoots out of the speaker, the line is typed out, and then
 * the slot (a field, some choices) appears under it. The white arrow is the button that answers.
 *
 *   <P5Dialogue v-model="open" speaker="Dio" portrait="/team/dio-cutout.png"
 *     line="What's the password?" :busy="checking" :error="wrong" next-form="my-form">
 *     <form id="my-form" @submit.prevent="answer"><input data-autofocus /></form>
 *   </P5Dialogue>
 *
 * - `busy`: the character thinks it over ("......") and the arrow does nothing.
 * - `error`: the box jolts. Set `line` to what went wrong.
 *
 * Everything is drawn and animated with SVG and CSS, so the portrait is the only image file. Wide
 * screens get the composition of the original artwork; narrow ones have the portrait above the box.
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** name on the tag */
  speaker: { type: String, required: true },
  /** which letter of the name is on the black tile */
  mark: { type: Number, default: 0 },
  /** cut-out picture with a transparent background; without one there is just the box */
  portrait: { type: String, default: '' },
  line: { type: String, required: true },
  busy: { type: Boolean, default: false },
  error: { type: Boolean, default: false },
  /** what the arrow does, for screen readers */
  nextLabel: { type: String, default: 'Continue' },
  /** id of the form the arrow submits; without it, the arrow emits `next` */
  nextForm: { type: String, default: '' },
  cancelLabel: { type: String, default: 'Close' },
})
const emit = defineEmits(['update:modelValue', 'close', 'next'])

// The artwork. One unit is `--u` in the styles below: the drawing is `--w` wide.
const BOX = {
  wide: {
    view: '0 0 1275 522',
    dark: 'M448 342 1149 281 1149 307 1189 515 1183 521.5 491 479.5 465 499.5 412.5 440.5 393 454.5 316 383.5 376 391 382 362 428 386Z',
    ring: 'M456 350 1140 290 1177 514.5 485 473 464 490.5 412.3 430 394.5 443 330.7 388.7 382 398.7 387 375 433 398.3 435 362Z M460 354.5 440 364 436.5 403.7 394.3 384.7 385.3 410 356 401.3 394 431 412 415 461.3 476 484 463 1169 510.5 1130 299.5Z',
  },
  tall: {
    view: '0 0 390 430',
    dark: 'M6 267 183 258 181 252 170 252 154 198 186 220 196 208 211 234 224 228 240 254 378 246 384 414 4 404Z',
    ring: 'M11 272 190 263 187 247 176 248 162 206 185 229 195 217 210 242 222 237 236 260.5 373 252 378 408 9 399Z M15.5 276.5 14 394.5 372 402 367.5 257.5 233 265.5 220 243.5 208 249 195 225 186 236 172 220 180 243 191 242 195.5 267.5Z',
  },
}

const lineId = useId()
const rootRef = ref(null)
const stageRef = ref(null)

function close() {
  emit('update:modelValue', false)
  emit('close')
}

function next(event) {
  // not `disabled` while busy: a disabled button drops its focus, and Esc and Tab with it
  if (props.busy) event.preventDefault()
  else if (!props.nextForm) emit('next')
}

// a press on the drawing must not take focus out of the field
function keepFocus(event) {
  if (!event.target.closest('button, .p5d__answer')) event.preventDefault()
}

// On a phone, focusing a field brings up the keyboard over the entrance: there the dialog itself
// gets focus, and the keyboard comes when the field is tapped.
const isTouch = () => window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false

const { onKeydown } = useDialog({
  isOpen: () => props.modelValue,
  panel: stageRef,
  close,
  firstFocus: (stage) => (isTouch() ? null : stage.querySelector('[data-autofocus]')),
  onOpen: () => playSfx('flip'), // its impact, at 230 ms, is when the box lands
  onClose: () => playSfx('back'),
})

// ---- portrait ------------------------------------------------------------------
// It slides in once the picture is there, which on a slow connection is later than the box.
const portraitReady = ref(false)
watch(
  () => props.modelValue && props.portrait,
  (shown) => {
    if (shown) portraitReady.value = false
  }
)

async function showPortrait({ target }) {
  await target.decode?.().catch(() => {}) // decoding during the slide would make it stutter
  portraitReady.value = true
}

// ---- text ----------------------------------------------------------------------
const text = computed(() => (props.busy ? '......' : props.line))
const spoken = computed(() => `${props.speaker}: ${props.busy ? 'One moment…' : props.line}`)

// letters with their turn in the typing, grouped in words so that a line only breaks between words
const words = computed(() => {
  let turn = 0
  return text.value.split(' ').map((word) => {
    const letters = Array.from(word, (letter) => ({ letter, turn: turn++ }))
    turn++ // the space
    return letters
  })
})

// ---- on-screen keyboard ----------------------------------------------------------
// The keyboard covers the bottom of the page without resizing it, so the drawing moves up by that
// much. Not while zoomed in: then it must stay put to be panned.
function riseAboveKeyboard() {
  const view = window.visualViewport
  const root = rootRef.value
  if (!view || !root) return
  const covered = view.scale > 1.05 ? 0 : root.clientHeight - view.offsetTop - view.height
  root.style.setProperty('--covered', `${Math.max(0, Math.round(covered))}px`)
}

function watchKeyboard(on) {
  const change = on ? 'addEventListener' : 'removeEventListener'
  window.visualViewport?.[change]('resize', riseAboveKeyboard)
  window.visualViewport?.[change]('scroll', riseAboveKeyboard)
}

watch(rootRef, (root) => {
  watchKeyboard(Boolean(root))
  riseAboveKeyboard()
})
onBeforeUnmount(() => watchKeyboard(false))
</script>

<template>
  <Teleport to="body">
    <Transition name="p5d" :duration="{ enter: 1050, leave: 380 }">
      <div
        v-if="modelValue"
        ref="rootRef"
        class="p5d"
        :class="{ 'is-busy': busy, 'is-error': error }"
        @keydown="onKeydown"
        @mousedown="keepFocus"
      >
        <div class="p5d__shade" @click="close"></div>
        <div class="p5d__slab" aria-hidden="true"><i></i></div>

        <div
          ref="stageRef"
          class="p5d__stage"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="lineId"
          tabindex="-1"
        >
          <p :id="lineId" class="p5d__spoken" aria-live="assertive">{{ spoken }}</p>

          <div
            v-if="portrait"
            class="p5d__portrait"
            :class="{ 'is-ready': portraitReady }"
            :style="{ '--cut': `url('${portrait}')` }"
            aria-hidden="true"
          >
            <i class="p5d__rim"></i>
            <img :src="portrait" alt="" @load="showPortrait" />
          </div>

          <svg
            v-for="(box, layout) in BOX"
            :key="layout"
            class="p5d__box"
            :class="`p5d__box--${layout}`"
            :viewBox="box.view"
            aria-hidden="true"
          >
            <path class="p5d__echo" :d="box.dark" />
            <path class="p5d__dark" :d="box.dark" />
            <path class="p5d__ring" fill-rule="evenodd" :d="box.ring" />
          </svg>

          <div class="p5d__tag" aria-hidden="true">
            <svg viewBox="316 246 346 132">
              <path class="p5d__dark" d="M318 384 399 345 388 317 617 250 657 305 651 316 456 354 463 366 455 374Z" />
              <path class="p5d__white" d="M335 377 411.7 342 395 322 612 258 646.7 304.5 644.7 307.7 446.3 347 453.7 364.5 451 367Z" />
            </svg>
            <p class="p5d__name">
              <span v-for="(letter, i) in Array.from(speaker)" :key="i" :class="{ 'is-marked': i === mark }">{{ letter }}</span>
            </p>
          </div>

          <div class="p5d__talk">
            <p :key="text" class="p5d__line" :class="{ 'is-long': text.length > 34 }" aria-hidden="true">
              <template v-for="(word, w) in words" :key="w">
                <span><i v-for="{ letter, turn } in word" :key="turn" :style="{ '--turn': turn }">{{ letter }}</i></span>{{ ' ' }}
              </template>
            </p>
            <div class="p5d__answer"><slot /></div>
          </div>

          <button
            class="p5d__next"
            :type="nextForm ? 'submit' : 'button'"
            :form="nextForm || undefined"
            :aria-disabled="busy"
            :aria-label="nextLabel"
            :title="nextLabel"
            @click="next"
          >
            <svg viewBox="1052 317 222 154" aria-hidden="true">
              <path class="p5d__dark" d="M1056 463.7 1084.2 466 1269.5 393.3 1186.2 321.2Z" />
              <path class="p5d__white" d="M1064.7 460 1083.7 460 1242.7 393.7 1244.3 389.7 1190 335.3Z" />
            </svg>
          </button>

          <div class="p5d__cancel">
            <P5Button variant="ink" size="sm" @click="close">{{ cancelLabel }}</P5Button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.p5d {
  --w: min(100vw, 2200px, 160vh); /* width of the drawing */
  --u: calc(var(--w) / 1275);
  --gap: calc(16 * var(--u)); /* between the drawing and the bottom of the screen */
  --tip: calc(331 * var(--u)) calc(389 * var(--u)); /* end of the bolt: the box grows out of it */
  --pop: cubic-bezier(0.2, 1.45, 0.4, 1);
  --snap: cubic-bezier(0.16, 1, 0.3, 1);

  position: fixed;
  inset: 0;
  z-index: 1000;
  overflow: hidden;
  font-family: 'Ysabeau', Optima, Candara, var(--font-sans);
  font-weight: 900;
  forced-color-adjust: none; /* already white on black */
}

/* a phone on its side */
@media (max-height: 500px) {
  .p5d {
    --w: min(100vw, 225vh);
    --space: calc(8 * var(--u));
  }
}

.p5d__shade {
  position: absolute;
  inset: 0;
  background: rgba(8, 8, 10, 0.88);
}

/* accent panel with a white edge behind the speaker */
.p5d__slab {
  position: absolute;
  inset: 0;
  background: var(--paper);
  clip-path: polygon(0 0, 47% 0, 20% 100%, 0 100%);
  pointer-events: none;
}

.p5d__slab i {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle, rgba(15, 15, 15, 0.34) 2.2px, transparent 2.9px) 0 0 / 18px 18px,
    var(--red);
  clip-path: polygon(0 0, calc(47% - 9px) 0, calc(20% - 9px) 100%, 0 100%);
}

.p5d__stage {
  position: absolute;
  left: 0;
  bottom: calc(var(--gap) + var(--covered, 0px));
  width: var(--w);
  height: calc(522 * var(--u));
  outline: none;
  isolation: isolate;
  pointer-events: none; /* a click beside the drawing reaches the shade and closes */
}

.p5d__stage > * {
  position: absolute;
}

.p5d__stage > :is(.p5d__portrait, .p5d__talk, .p5d__next, .p5d__cancel),
.p5d__dark {
  pointer-events: auto;
}

.p5d__spoken {
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ---- portrait -------------------------------------------------------------------- */
.p5d__portrait {
  left: 0;
  bottom: calc(-1 * var(--gap));
  width: calc(500 * var(--u));
  height: calc(522 * var(--u) + var(--gap));
  clip-path: polygon(0 -10%, 110% -10%, 104% 82%, 90% 100%, 0 100%);
  transform-origin: 0 100%;
}

.p5d__portrait:not(.is-ready) {
  visibility: hidden;
}

.p5d__portrait img {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 45% 0;
}

/* white edge that lifts the dark clothes off the dark page */
.p5d__rim {
  position: absolute;
  inset: 0;
  background: var(--paper);
  -webkit-mask: var(--cut) 45% 0 / cover no-repeat;
  mask: var(--cut) 45% 0 / cover no-repeat;
  transform: translate(calc(8 * var(--u)), calc(-3 * var(--u)));
}

/* ---- speech box and name tag ------------------------------------------------------- */
.p5d svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.p5d .p5d__box {
  inset: 0;
  transform-origin: var(--tip);
}

.p5d .p5d__box--tall {
  display: none;
}

.p5d__dark {
  fill: rgba(0, 0, 0, 0.93);
}

.p5d__ring,
.p5d__white {
  fill: #fff;
}

/* accent flash around the box when it lands */
.p5d__echo {
  fill: var(--red);
  opacity: 0;
}

.p5d__ring,
.p5d__white,
.p5d__echo {
  transform-box: fill-box;
  transform-origin: 50% 50%;
}

.p5d__tag {
  left: calc(316 * var(--u));
  top: calc(246 * var(--u));
  width: calc(346 * var(--u));
  height: calc(132 * var(--u));
  transform-origin: 5% 100%;
}

.p5d__name {
  position: absolute;
  left: 57%;
  top: 48.5%;
  font-size: calc(26 * var(--u));
  line-height: 1.3;
  color: #000;
  white-space: nowrap;
  transform: translate(-50%, -50%) rotate(-11.5deg);
  pointer-events: none;
}

.p5d__name .is-marked {
  display: inline-block;
  padding: 0.1em 0.07em 0.04em;
  margin: 0 0.02em;
  font-size: 1.14em;
  line-height: 1.2;
  color: #fff;
  background: #000;
  transform: rotate(-4deg);
}

/* ---- what is said, and the answer ---------------------------------------------------- */
.p5d__talk {
  left: calc(500 * var(--u));
  top: calc(347 * var(--u));
  width: calc(530 * var(--u));
}

.p5d__line {
  min-height: 1.25em;
  font-size: calc(27 * var(--u));
  line-height: 1.25;
  color: #fff;
}

.p5d__line.is-long {
  font-size: calc(20 * var(--u));
}

.p5d__line span {
  display: inline-block;
}

.p5d__line i {
  display: inline-block;
  font-style: normal;
  animation: p5d-type 110ms ease-out calc(var(--turn) * 20ms + var(--wait, 0ms)) backwards;
}

.p5d__answer {
  margin-top: var(--space, calc(12 * var(--u)));
  transform-origin: 0 50%;
}

.p5d__answer :deep(input) {
  width: 100%;
  height: max(34px, calc(42 * var(--u)));
  padding: 0 calc(14 * var(--u));
  font: 900 max(16px, calc(24 * var(--u))) / 1 var(--font-sans); /* below 16px iOS zooms in */
  letter-spacing: 0.12em;
  color: var(--ink);
  background: var(--paper);
  border: 0;
  border-radius: 0;
  transform: skewX(-8deg);
}

/* ring on black and bar on white: whatever the accent is, one of the two stands out */
.p5d__answer :deep(input:focus) {
  outline: 3px solid var(--red);
  outline-offset: 2px;
  box-shadow: inset 0 calc(-5 * var(--u)) 0 var(--red);
}

.p5d__next {
  left: calc(1052 * var(--u));
  top: calc(317 * var(--u));
  width: calc(222 * var(--u));
  height: calc(154 * var(--u));
}

.p5d__next .p5d__white {
  transition: fill 140ms linear;
}

.p5d__next:is(:hover, :focus-visible) .p5d__white {
  fill: var(--red);
}

.p5d__next:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 2px;
}

/* sits on the top edge of the box, and comes up from behind it */
.p5d__cancel {
  right: calc(138 * var(--u));
  bottom: calc(237 * var(--u));
  z-index: -1;
  transform: rotate(-4.9deg);
  transform-origin: 100% 100%;
}

.p5d__cancel .p5-btn {
  min-height: max(32px, calc(32 * var(--u)));
  font-size: max(0.8rem, calc(13 * var(--u)));
}

/* ---- narrow screens: the portrait above, the box under it ----------------------------- */
@media (max-width: 640px), (max-width: 900px) and (orientation: portrait) {
  .p5d {
    --w: min(100vw, 560px);
    --u: calc(var(--w) / 390);
    --gap: calc(10 * var(--u));
    --tip: calc(162 * var(--u)) calc(206 * var(--u));
  }

  .p5d__slab {
    clip-path: polygon(0 0, 74% 0, 30% 100%, 0 100%);
  }

  .p5d__slab i {
    clip-path: polygon(0 0, calc(74% - 7px) 0, calc(30% - 7px) 100%, 0 100%);
  }

  .p5d__stage {
    height: calc(430 * var(--u));
  }

  .p5d .p5d__box--wide {
    display: none;
  }

  .p5d .p5d__box--tall {
    display: block;
  }

  .p5d__portrait {
    left: calc(-4 * var(--u));
    top: 0;
    bottom: auto;
    width: calc(268 * var(--u));
    height: calc(310 * var(--u));
    clip-path: polygon(0 -10%, 110% -10%, 98% 62%, 88% 100%, 0 100%);
  }

  .p5d__rim {
    transform: translate(calc(5 * var(--u)), calc(-2 * var(--u)));
  }

  .p5d__tag {
    left: calc(157 * var(--u));
    top: calc(126 * var(--u));
    width: calc(211 * var(--u));
    height: calc(80.5 * var(--u));
  }

  .p5d__name {
    font-size: calc(18 * var(--u));
  }

  .p5d__talk {
    left: calc(28 * var(--u));
    top: calc(279 * var(--u));
    width: calc(330 * var(--u));
  }

  .p5d__line {
    font-size: calc(22 * var(--u));
  }

  .p5d__line.is-long {
    font-size: calc(16 * var(--u));
  }

  .p5d__answer {
    margin-top: calc(6 * var(--u));
  }

  .p5d__answer :deep(input) {
    height: max(44px, calc(44 * var(--u)));
    font-size: max(16px, calc(22 * var(--u)));
  }

  .p5d__next {
    left: calc(266 * var(--u));
    top: calc(357 * var(--u));
    width: calc(120 * var(--u));
    height: calc(83 * var(--u));
  }

  .p5d__cancel {
    right: calc(14 * var(--u));
    bottom: calc(181 * var(--u));
    transform: rotate(-2.6deg);
  }
}

/* ---- motion ------------------------------------------------------------------------------
   Entrance, in ms: 0 the slab sweeps in, 130 the box shoots out of the bolt and lands at 230 with
   the impact of the sound, 215 name tag, 380 the line is typed, 620 field, 740 arrow, 820 cancel.
   The portrait comes as soon as it has loaded. Entrance and exit have their own keyframes, so that
   closing halfway through the entrance starts the exit from its beginning. */
.p5d-enter-active {
  --land: 230ms;
  --wait: 380ms;
}

.p5d-enter-active .p5d__shade {
  animation: p5d-fade-in 160ms linear;
}

.p5d-enter-active .p5d__slab {
  animation: p5d-slab-in 260ms var(--snap);
}

.p5d-enter-active .p5d__slab i {
  animation: p5d-slab-in 300ms var(--snap) 50ms backwards;
}

.p5d__portrait.is-ready {
  animation: p5d-portrait-in 380ms backwards;
}

.p5d__portrait.is-ready .p5d__rim {
  animation: p5d-rim-in 520ms var(--snap) backwards;
}

.p5d-enter-active .p5d__box {
  animation: p5d-box-in 300ms 130ms backwards;
}

.p5d-enter-active .p5d__echo {
  animation: p5d-echo 340ms ease-out var(--land);
}

.p5d-enter-active .p5d__tag {
  animation: p5d-tag-in 280ms var(--pop) 215ms backwards;
}

.p5d-enter-active .p5d__name .is-marked {
  animation: p5d-tile-in 260ms var(--pop) 340ms backwards;
}

.p5d-enter-active .p5d__answer {
  animation: p5d-answer-in 260ms var(--snap) 620ms backwards;
}

.p5d-enter-active .p5d__next svg {
  animation: p5d-next-in 280ms var(--pop) 740ms backwards;
}

.p5d-enter-active .p5d__cancel {
  animation: p5d-cancel-in 220ms var(--pop) 820ms backwards;
}

/* waiting for the answer: the outline shivers like a hand-drawn one, the arrow beckons */
.p5d__ring {
  animation: p5d-shiver 660ms steps(1) infinite;
}

.p5d__tag .p5d__white {
  animation: p5d-shiver 780ms steps(1) -300ms infinite;
}

.p5d__next svg {
  animation: p5d-beckon 1s ease-in-out infinite;
}

/* thinking it over */
.p5d.is-busy .p5d__line i {
  animation:
    p5d-type 110ms ease-out calc(var(--turn) * 70ms) backwards,
    p5d-dot 900ms ease-in-out calc(var(--turn) * 90ms + 400ms) infinite;
}

.p5d.is-busy .p5d__next svg {
  opacity: 0.35;
  animation: none;
}

/* wrong answer */
.p5d.is-error .p5d__stage {
  animation: p5d-jolt 380ms linear var(--land, 0ms);
}

.p5d.is-error .p5d__echo {
  animation: p5d-echo 340ms ease-out var(--land, 0ms);
}

.p5d-leave-active .p5d__shade {
  animation: p5d-fade-out 180ms linear 200ms forwards;
}

.p5d-leave-active .p5d__slab {
  animation: p5d-slab-out 220ms ease-in 160ms forwards;
}

.p5d-leave-active .p5d__portrait {
  animation: p5d-portrait-out 220ms ease-in 100ms forwards;
}

.p5d-leave-active .p5d__box {
  animation: p5d-box-out 180ms ease-in 40ms forwards;
}

.p5d-leave-active .p5d__tag {
  animation: p5d-tag-out 140ms ease-in forwards;
}

.p5d-leave-active :is(.p5d__talk, .p5d__next, .p5d__cancel) {
  animation: p5d-fade-out 70ms linear forwards;
}

.p5d-leave-active,
.p5d-leave-active * {
  pointer-events: none;
}

@keyframes p5d-fade-in {
  from {
    opacity: 0;
  }
}

@keyframes p5d-fade-out {
  to {
    opacity: 0;
  }
}

@keyframes p5d-slab-in {
  from {
    transform: translateX(-75%);
  }
}

@keyframes p5d-slab-out {
  to {
    transform: translateX(-75%);
  }
}

@keyframes p5d-portrait-in {
  from {
    transform: translateX(-105%) rotate(-9deg);
    animation-timing-function: cubic-bezier(0.1, 0.8, 0.3, 1);
  }
  60% {
    transform: rotate(1.6deg);
    animation-timing-function: ease-in-out;
  }
}

@keyframes p5d-portrait-out {
  to {
    transform: translateX(-105%) rotate(-6deg);
  }
}

@keyframes p5d-rim-in {
  from {
    transform: translate(calc(70 * var(--u)), calc(-24 * var(--u)));
  }
}

@keyframes p5d-box-in {
  from {
    transform: scale(0, 0.1) rotate(9deg);
    animation-timing-function: cubic-bezier(0.4, 0.1, 0.8, 0.7);
  }
  34% {
    transform: scale(1.05, 1.16) rotate(-1.6deg);
    animation-timing-function: ease-in-out;
  }
  64% {
    transform: scale(0.985, 0.95) rotate(0.5deg);
    animation-timing-function: ease-in-out;
  }
}

@keyframes p5d-box-out {
  to {
    transform: scale(0, 0.1) rotate(7deg);
  }
}

@keyframes p5d-echo {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
    transform: scale(1.09, 1.4);
  }
}

@keyframes p5d-tag-in {
  from {
    transform: scale(0, 0.4) rotate(40deg);
  }
}

@keyframes p5d-tag-out {
  to {
    transform: scale(0, 0.4) rotate(30deg);
  }
}

@keyframes p5d-tile-in {
  from {
    transform: rotate(-130deg) scale(0);
  }
}

@keyframes p5d-type {
  from {
    opacity: 0;
    transform: translateY(-0.3em) rotate(-14deg) scale(1.6);
  }
}

@keyframes p5d-answer-in {
  from {
    transform: scaleX(0);
  }
}

@keyframes p5d-next-in {
  from {
    opacity: 0;
    transform: translate(60%, -50%) rotate(40deg) scale(0.3);
  }
}

@keyframes p5d-cancel-in {
  from {
    visibility: hidden; /* the box it hides behind is not there yet */
    transform: translateY(130%) rotate(4deg);
  }
}

@keyframes p5d-shiver {
  33% {
    transform: rotate(0.25deg) scaleY(1.018);
  }
  66% {
    transform: rotate(-0.2deg) scale(1.003, 0.984);
  }
}

@keyframes p5d-beckon {
  50% {
    transform: translate(calc(-9 * var(--u)), calc(4 * var(--u)));
  }
}

@keyframes p5d-dot {
  30% {
    transform: translateY(-0.28em);
  }
  60% {
    transform: none;
  }
}

@keyframes p5d-jolt {
  12% {
    transform: translateX(calc(-18 * var(--u))) rotate(-0.8deg);
  }
  32% {
    transform: translateX(calc(14 * var(--u))) rotate(0.7deg);
  }
  54% {
    transform: translateX(calc(-8 * var(--u))) rotate(-0.4deg);
  }
  76% {
    transform: translateX(calc(4 * var(--u)));
  }
}

/* only a short fade, and the text is there at once */
@media (prefers-reduced-motion: reduce) {
  .p5d,
  .p5d * {
    animation: none !important;
  }

  .p5d-enter-active,
  .p5d-leave-active {
    transition: opacity 150ms linear;
  }

  .p5d-enter-from,
  .p5d-leave-to {
    opacity: 0;
  }
}
</style>
