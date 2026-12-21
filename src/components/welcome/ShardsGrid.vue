<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import CharacterAvatar from '../CharacterAvatar.vue'
import CallingCard from './CallingCard.vue'
import WallSlab from './WallSlab.vue'
import { useRevealGrid } from '../../composables/useRevealGrid'
import { createSpring } from '../../composables/useSpring'
import {
  CRUMBS,
  DEBRIS,
  EDGE,
  FOCUS_LINES,
  FRONT_PIECES,
  HOLES,
  PIECES,
  WALL,
} from '../../utils/shardWall'

/**
 * Welcome-screen layout "shards": a cracked red wall with a member behind each of its four
 * holes, after the Persona 5 splash art. A calling card is stuck where it hit the wall.
 * Idle = the member stands in the dark, only mask and eyes catch the light.
 * Hover, keyboard focus or a first tap = the picture only, in colour, bursting out of the hole.
 * Sits next to the "columns" layout (see WelcomeScreen.vue).
 *
 * The shapes come from src/utils/shardWall.js, in wall units (1000 x 880 = what you see), and
 * stretch with the screen. The pictures and the card keep their proportions.
 */
const props = defineProps({
  characters: { type: Array, required: true },
})

const emit = defineEmits(['enter'])

const {
  openIndex,
  photoFailed,
  photoUrl,
  onTileEnter,
  onTileLeave,
  onTileFocus,
  onTileBlur,
  onTileClick,
} = useRevealGrid(() => emit('enter'))

const members = computed(() => props.characters.slice(0, HOLES.length))
const openMember = computed(() => members.value[openIndex.value] ?? null)

// ---- pictures ---------------------------------------------------------------------
// One per hole. face = middle of the face in the picture (%), at = where that point goes on the
// wall, width = width of the picture (wall units), glint = where the light flashes (% of picture).
const FIGURES = [
  { face: [50, 41], at: [428, 179], width: 850, glint: [44.5, 40.5] },
  { face: [48, 42], at: [773, 214], width: 795, glint: [51, 38.5] },
  { face: [49, 43], at: [316, 678], width: 963, glint: [57.5, 33] },
  { face: [46, 32], at: [826, 609], width: 529, glint: [52, 27] },
]

const HOLE_STYLES = HOLES.map(({ box, clip, leanOut }, i) => {
  const { face, at, width } = FIGURES[i]
  return {
    left: `${(box.x / WALL.width) * 100}%`,
    top: `${(box.y / WALL.height) * 100}%`,
    width: `${(box.width / WALL.width) * 100}%`,
    height: `${(box.height / WALL.height) * 100}%`,
    '--i': i,
    '--clip': clip,
    '--lean-out': leanOut,
    '--x': `${((at[0] - box.x) / box.width) * 100}%`,
    '--y': `${((at[1] - box.y) / box.height) * 100}%`,
    '--face-x': `${-face[0]}%`,
    '--face-y': `${-face[1]}%`,
    // between "as wide as on the drawing" and "as tall as on the drawing"
    '--width': `calc(${(width / box.width) * 50}cqw + ${(width / box.height) * 50}cqh)`,
  }
})

function holeStyle(member, i) {
  return { ...HOLE_STYLES[i], '--accent': member.theme?.accent, '--deep': member.theme?.deep }
}

// The wide shoulder portrait if there is one, else the cut-out: both have a transparent
// background. With neither, a plain photo; with no picture at all, a bust and the emblem.
const cutOutOf = (member) => member.shardAvatarUrl || member.cardFrontUrl

const pictureOf = (member) =>
  photoFailed.value[member.id] ? '' : cutOutOf(member) || photoUrl(member)

const isCutOut = (member) => Boolean(pictureOf(member) && cutOutOf(member))

// ---- the wall ---------------------------------------------------------------------
// the pieces around a revealed member give way a little
function pieceStyle(piece) {
  const style = { '--far': `${Math.round(piece.distance * 0.25)}ms`, '--closed': piece.closed }
  const hole = HOLES[openIndex.value]
  if (hole) {
    const dx = piece.x - hole.x
    const dy = piece.y - hole.y
    const distance = Math.hypot(dx, dy)
    const push = 15 * Math.min(1, (560 - distance) / 320)
    if (push > 0) {
      style.transform = `translate(${(dx / distance) * push}px, ${(dy / distance) * push}px)`
    }
  }
  return style
}

const flightStyle = ({ dx, dy, turn }) => ({
  '--dx': `${dx}px`,
  '--dy': `${dy}px`,
  '--turn': `${turn}deg`,
})

const calm =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The holes start filled in; the shards that fill them leave the page once they have flown off.
// With the last one the entrance is over.
const plugsLeft = ref(calm ? 0 : HOLES.reduce((sum, hole) => sum + hole.plugs.length, 0))

// ---- keyboard focus ring ------------------------------------------------------------
const ringIndex = ref(-1)

function onFocus(i, event) {
  onTileFocus(i, event)
  if (event.target.matches(':focus-visible')) ringIndex.value = i
}

function onBlur(i) {
  onTileBlur(i)
  ringIndex.value = -1
}

// ---- depth: the layers shift a little with the mouse ----------------------------------
const rootRef = ref(null)

const spring = createSpring(2, ([x, y]) => {
  for (const layer of rootRef.value.querySelectorAll('[data-depth]')) {
    const depth = Number(layer.dataset.depth)
    layer.style.translate = `${(x * depth).toFixed(2)}px ${(y * depth * 0.7).toFixed(2)}px`
  }
})

function onPointerMove(event) {
  if (event.pointerType !== 'mouse') return
  const x = (event.clientX / window.innerWidth) * 2 - 1
  const y = (event.clientY / window.innerHeight) * 2 - 1
  spring.to([x, y], { k: 70, c: 15 })
}

onMounted(() => {
  if (!calm) window.addEventListener('pointermove', onPointerMove, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove)
  spring.stop()
})
</script>

<template>
  <div
    ref="rootRef"
    class="shards"
    :class="{ 'has-open': openMember, 'is-breaking': plugsLeft > 0 }"
    role="group"
    aria-label="Team members"
  >
    <!-- shared definitions: the "dark room" light and the comic-print dots -->
    <svg class="defs" aria-hidden="true" focusable="false">
      <!-- Brightness becomes ink, then crimson, then white. Brightness is mostly read from the blue
           channel, which is low in skin and high in a white mask, so only mask and eyes light up. -->
      <filter id="dark-room" color-interpolation-filters="sRGB">
        <feColorMatrix
          values=".1 .3 .6 0 .02  .1 .3 .6 0 .02  .1 .3 .6 0 .02  0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR
            type="table"
            tableValues=".055 .055 .055 .055 .055 .055 .07 .1 .14 .18 .22 .27 .33 .39 .43 .47 .51 .55 .57 .59 .95 .96 .96 .96 .96 .96"
          />
          <feFuncG
            type="table"
            tableValues=".055 .055 .055 .055 .055 .055 .045 .03 .015 0 0 0 0 0 0 0 0 0 0 0 .93 .96 .96 .96 .96 .96"
          />
          <feFuncB
            type="table"
            tableValues=".055 .055 .055 .055 .055 .055 .05 .04 .035 .03 .03 .03 .035 .04 .04 .04 .05 .05 .05 .05 .93 .96 .96 .96 .96 .96"
          />
        </feComponentTransfer>
      </filter>
      <pattern
        id="wall-dots"
        width="11"
        height="11"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(28)"
      >
        <circle cx="5.5" cy="5.5" r="2.7" fill="#a8000e" />
      </pattern>
    </svg>

    <svg
      class="layer debris"
      :viewBox="`0 0 ${WALL.width} ${WALL.height}`"
      preserveAspectRatio="none"
      data-depth="-16"
      aria-hidden="true"
      focusable="false"
    >
      <WallSlab v-for="(stone, k) in DEBRIS" :key="k" class="stone" :slab="stone" />
    </svg>

    <!-- behind the wall: what you see through each hole -->
    <button
      v-for="(member, i) in members"
      :key="member.id"
      type="button"
      class="hole"
      :class="{ 'is-open': openIndex === i }"
      :style="holeStyle(member, i)"
      data-sfx-hover="off"
      :aria-label="`${member.name}, ${member.role}`"
      @pointerenter="onTileEnter(i, $event)"
      @pointerleave="onTileLeave(i, $event)"
      @focus="onFocus(i, $event)"
      @blur="onBlur(i)"
      @click="onTileClick(i)"
    >
      <span class="room"></span>
      <span class="room room--lit"></span>
      <svg
        class="layer lines"
        viewBox="-100 -100 200 200"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <path :d="FOCUS_LINES" />
      </svg>

      <span class="depth" data-depth="9">
        <span
          class="figure figure--dark"
          :class="{ 'is-cut-out': isCutOut(member) }"
          aria-hidden="true"
        >
          <img v-if="pictureOf(member)" :src="pictureOf(member)" alt="" draggable="false" />
          <svg v-else class="bust" viewBox="0 0 120 140" focusable="false">
            <path d="M60 14a28 28 0 0 1 15 52l3 14c24 6 40 26 42 62H0c2-36 18-56 42-62l3-14a28 28 0 0 1 15-52Z" />
          </svg>
          <svg
            v-if="isCutOut(member)"
            class="glint"
            :style="{ left: `${FIGURES[i].glint[0]}%`, top: `${FIGURES[i].glint[1]}%` }"
            viewBox="-50 -50 100 100"
            focusable="false"
          >
            <path d="M0 -50L7 -7L50 0L7 7L0 50L-7 7L-50 0L-7 -7Z" />
          </svg>
        </span>
      </span>

      <!-- the hard shadow the wall throws into the hole -->
      <svg
        class="layer shadow"
        :viewBox="`${HOLES[i].box.x} ${HOLES[i].box.y} ${HOLES[i].box.width} ${HOLES[i].box.height}`"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path :d="HOLES[i].shadow" />
      </svg>
      <span class="flash"></span>
    </button>

    <!-- the wall itself -->
    <svg
      class="layer wall"
      :viewBox="`0 0 ${WALL.width} ${WALL.height}`"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path class="edge" :d="EDGE" />
      <WallSlab
        v-for="piece in PIECES"
        :key="piece.id"
        class="piece"
        :slab="piece"
        :style="pieceStyle(piece)"
      />
      <WallSlab v-for="(crumb, k) in CRUMBS" :key="k" class="crumb" :slab="crumb" />
      <!-- fills the holes until the card hits -->
      <g v-if="plugsLeft > 0" @animationend="plugsLeft--">
        <template v-for="(hole, i) in HOLES" :key="i">
          <path
            v-for="(plug, k) in hole.plugs"
            :key="k"
            class="plug"
            :d="plug.face"
            :style="flightStyle(plug)"
          />
        </template>
      </g>
      <path v-if="openMember" class="rim" :d="HOLES[openIndex].outline" />
    </svg>

    <!-- in front of the wall: the revealed member, leaning out of the hole -->
    <div
      v-for="(member, i) in members"
      :key="member.id"
      class="outside"
      :class="{ 'is-open': openIndex === i, 'leans-out': isCutOut(member) }"
      :style="holeStyle(member, i)"
      aria-hidden="true"
    >
      <span class="depth" data-depth="4">
        <span class="figure" :class="{ 'is-cut-out': isCutOut(member) }">
          <img
            v-if="pictureOf(member)"
            :src="pictureOf(member)"
            alt=""
            draggable="false"
            @error="photoFailed[member.id] = true"
          />
          <span v-else class="emblem"><CharacterAvatar :character="member" size="md" /></span>
        </span>
      </span>
    </div>

    <!-- the calling card, and the two pieces it is stuck behind -->
    <div class="card-slot" aria-hidden="true">
      <div class="depth" data-depth="-5">
        <svg class="impact" viewBox="-50 -50 100 100" focusable="false">
          <path d="M0 -50L9 -16L34 -38L18 -9L50 0L18 9L36 36L9 17L0 50L-10 17L-34 37L-17 9L-50 0L-17 -10L-36 -35L-9 -16Z" />
        </svg>
        <div class="card-throw">
          <CallingCard
            :answered="Boolean(openMember)"
            :accent="openMember?.theme?.accent"
            :on-accent="openMember?.theme?.onAccent"
          />
        </div>
      </div>
    </div>

    <svg
      class="layer wall"
      :viewBox="`0 0 ${WALL.width} ${WALL.height}`"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <WallSlab
        v-for="piece in FRONT_PIECES"
        :key="piece.id"
        class="piece"
        :slab="piece"
        :style="pieceStyle(piece)"
      />
    </svg>

    <svg
      v-if="openMember"
      :key="openIndex"
      class="layer wall"
      :viewBox="`0 0 ${WALL.width} ${WALL.height}`"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <WallSlab
        v-for="(splinter, k) in HOLES[openIndex].splinters"
        :key="k"
        class="splinter"
        :slab="splinter"
        :style="flightStyle(splinter)"
      />
      <path v-if="ringIndex === openIndex" class="ring" :d="HOLES[openIndex].outline" />
    </svg>
  </div>
</template>

<style scoped>
/* The zone: from the left end of the broken edge to the right side of the screen, full height.
   Everything inside is placed in percent of it. */
.shards {
  --hit: 620ms; /* when the card hits the wall; everything else follows from it */
  --snap: cubic-bezier(0.2, 1.5, 0.4, 1); /* overshoots, then settles */

  position: absolute;
  top: 0;
  bottom: 0;
  left: 36vw;
  right: 0;
  z-index: 0;
  container-type: size;
  pointer-events: none; /* only the holes take hits */
}

.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.defs {
  position: absolute;
  width: 0;
  height: 0;
}

.depth {
  position: absolute;
  inset: 0;
  display: block;
}

[data-depth] {
  will-change: translate;
}

/* ---- the holes ------------------------------------------------------------- */
.hole,
.outside {
  position: absolute;
  container-type: size; /* the figure sizes itself to the hole (cqw, cqh) */
}

.hole {
  padding: 0;
  clip-path: var(--clip); /* also shapes the hit area */
  background: #1a0003;
  pointer-events: auto;
  cursor: pointer;
  outline: none; /* it would be clipped; .ring takes its place */
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}

.outside {
  clip-path: var(--clip);
  opacity: 0;
  transition: opacity 160ms ease-out;
}

.outside.leans-out {
  clip-path: var(--lean-out);
}

.outside.is-open {
  opacity: 1;
  transition-duration: 60ms;
}

/* what is behind the member: a dim red room, or their own colour once revealed */
.room {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle, rgba(15, 15, 15, 0.5) 1.5px, transparent 2.1px) 0 0 / 10px 10px,
    radial-gradient(circle at var(--x) var(--y), #b3000e 0, #7a0009 40%, #1a0003 105%);
}

.room--lit {
  background: var(--accent, #e60012);
  opacity: 0;
  transition: opacity 200ms ease-out;
}

/* halftone in the darker tone of the same colour */
.room--lit::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, var(--deep, #7a0009) 1.8px, transparent 2.4px) 0 0 / 11px 11px;
  opacity: 0.4;
}

.hole.is-open .room--lit {
  opacity: 1;
  transition-duration: 60ms;
}

.lines {
  fill: #0f0f0f;
  opacity: 0.5;
}

.hole.is-open .lines {
  fill: #fff;
  opacity: 0.4;
}

.shadow {
  fill: #7a0009;
  fill-rule: evenodd;
  mix-blend-mode: multiply;
}

.hole.is-open .shadow {
  fill: #555;
}

/* with one member revealed, the others step back: their light turns from white to red */
.hole::after {
  content: '';
  position: absolute;
  inset: 0;
  background: #b3000e;
  mix-blend-mode: multiply;
  opacity: 0;
  transition: opacity 240ms ease-out;
}

.shards.has-open .hole:not(.is-open)::after {
  opacity: 1;
}

.flash {
  position: absolute;
  inset: 0;
  background: #fff;
  opacity: 0;
}

.hole.is-open .flash {
  animation: flash 280ms ease-out;
}

/* ---- the members ------------------------------------------------------------ */
.figure {
  position: absolute;
  inset: 0;
  transform-origin: 50% 80%;
}

.figure img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 20%;
  user-select: none;
}

/* a cut-out: the middle of the face (--face-x/-y) is pinned to a fixed point of the hole (--x/--y) */
.figure.is-cut-out {
  inset: var(--y) auto auto var(--x);
  width: var(--width);
  translate: var(--face-x) var(--face-y);
}

.figure.is-cut-out img {
  height: auto;
}

.figure--dark {
  transition: opacity 200ms ease-out;
}

/* a thin red light runs around the dark figure */
.figure--dark img,
.bust {
  filter: url(#dark-room) drop-shadow(2px 0 0 #ff2b3b) drop-shadow(-1px -1px 0 #ff2b3b);
}

.hole.is-open .figure--dark {
  opacity: 0;
  transition-duration: 0ms;
}

.outside .figure {
  scale: 1.06;
}

.outside.is-open .figure {
  animation: burst 440ms var(--snap);
}

/* no picture at all: a plain bust in the dark, the member's emblem when revealed */
.bust {
  position: absolute;
  left: 20%;
  bottom: -4%;
  width: 60%;
}

.emblem {
  position: absolute;
  left: 50%;
  top: 52%;
  width: 96px;
  height: 96px;
  margin: -48px 0 0 -48px;
  transform: scale(1.7);
}

/* a short flash on mask or eyes, one member after the other */
.glint {
  position: absolute;
  width: 10%;
  margin: -5% 0 0 -5%;
  fill: #fff;
  opacity: 0;
  animation: glint 7s linear calc(var(--hit) + 700ms + var(--i) * 420ms) infinite;
}

/* ---- the wall ----------------------------------------------------------------- */
.edge {
  fill: none;
  stroke: var(--paper);
  stroke-width: 12;
}

.piece,
.plug,
.stone,
.splinter {
  transform-box: fill-box;
  transform-origin: center;
}

.piece {
  transition: transform 420ms var(--snap);
}

.plug {
  fill: #e60012;
  stroke: #0f0f0f;
  stroke-width: 2;
  stroke-linejoin: round;
}

.rim {
  fill: none;
  stroke: var(--paper);
  stroke-width: 4;
}

.ring {
  fill: none;
  stroke: var(--paper);
  stroke-width: 7;
  stroke-dasharray: 20 10;
}

.splinter {
  animation: fly-off 620ms cubic-bezier(0.1, 0.5, 0.5, 1) both;
}

/* ---- the calling card ------------------------------------------------------------ */
.card-slot {
  position: absolute;
  left: 51.6%;
  top: 41%;
  width: min(15cqw, 17cqh);
  aspect-ratio: 5 / 7;
  translate: -50% -50%;
  rotate: -13deg;
}

.card-throw {
  position: absolute;
  inset: 0;
  perspective: 900px;
}

.impact {
  position: absolute;
  left: -60%;
  top: -20%;
  width: 220%;
  fill: #fff;
  overflow: visible;
  transform: scale(0); /* only there for a moment, when the card hits */
}

/* ---- the entrance -------------------------------------------------------------------- */
/* The card hits the wall and the wall breaks. Nothing here may end later than the plugs: when
   the last one is gone, so is .is-breaking. (It has to go: a finished animation that stays on an
   element keeps later transitions of the same property off the GPU.) */
.is-breaking {
  animation: jolt 340ms linear var(--hit);
}

.is-breaking .card-throw {
  animation:
    throw 360ms cubic-bezier(0.45, 0.05, 0.9, 0.6) calc(var(--hit) - 360ms) backwards,
    quiver 620ms ease-out var(--hit);
}

.is-breaking .impact {
  animation: impact 300ms ease-out var(--hit);
}

.is-breaking .plug {
  animation: fly-off 620ms cubic-bezier(0.15, 0.5, 0.45, 1) var(--hit) both;
}

.is-breaking .piece {
  animation: crack-open 440ms var(--snap) calc(var(--hit) + var(--far)) backwards;
}

/* nothing but flat wall until the hit */
.is-breaking .piece :deep(:is(.side, .hairline)),
.is-breaking .crumb {
  animation: appear 60ms linear var(--hit) backwards;
}

.is-breaking .stone {
  animation: blow-out 620ms cubic-bezier(0.1, 0.8, 0.3, 1) var(--hit) backwards;
}

.is-breaking .figure--dark {
  animation: step-in 620ms var(--ease) var(--hit) backwards;
}

/* ---- keyframes ----------------------------------------------------------------------- */
@keyframes throw {
  from {
    transform: translate(-90cqw, -70cqh) rotate(-760deg) scale(2.6);
  }
}

/* "rotate", not "transform": two animations of the same property on one element cannot run on the
   GPU, and the card would arrive late on a slow computer */
@keyframes quiver {
  0% {
    rotate: 7deg;
  }
  20% {
    rotate: -5deg;
  }
  40% {
    rotate: 3.4deg;
  }
  60% {
    rotate: -2deg;
  }
  80% {
    rotate: 1deg;
  }
}

@keyframes impact {
  from {
    transform: scale(0.2) rotate(-20deg);
  }
  40% {
    transform: scale(1.5);
  }
  to {
    transform: scale(0) rotate(30deg);
  }
}

@keyframes jolt {
  0%,
  100% {
    transform: none;
  }
  15% {
    transform: translate(-9px, 6px);
  }
  35% {
    transform: translate(7px, -6px);
  }
  55% {
    transform: translate(-4px, 4px);
  }
  78% {
    transform: translate(2px, -2px);
  }
}

/* until the hit the pieces are a little too big, which closes the cracks between them */
@keyframes crack-open {
  from {
    transform: scale(var(--closed));
  }
}

/* shards get smaller as they fly instead of fading: hard shapes to the end */
@keyframes fly-off {
  to {
    transform: translate(var(--dx), var(--dy)) rotate(var(--turn)) scale(0);
  }
}

@keyframes blow-out {
  from {
    opacity: 0;
    transform: translate(240px, 120px) rotate(-200deg) scale(0.3);
  }
}

@keyframes step-in {
  from {
    transform: scale(1.22);
  }
}

@keyframes appear {
  from {
    opacity: 0;
  }
}

@keyframes glint {
  0%,
  91% {
    opacity: 0;
    transform: scale(0) rotate(-60deg);
  }
  95.5% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0) rotate(60deg);
  }
}

@keyframes flash {
  from {
    opacity: 0.95;
  }
}

@keyframes burst {
  from {
    scale: 0.9;
  }
}

/* ---- small screens: below the text, same composition, full width ---------------------- */
@media (max-width: 900px) {
  .shards {
    --height: min(120vw, max(75svh, 75vw));

    position: relative;
    left: auto;
    justify-self: stretch;
    height: var(--height);
    /* above and below: room for the ragged edges; sides: undo the section padding (full bleed) */
    margin: calc(var(--height) * 0.1 - 12px) -20px calc(var(--height) * 0.12);
  }

  .card-slot {
    width: min(18cqw, 17cqh);
  }
}

/* ---- reduced motion: no entrance (see `calm`), nothing moves; the two states crossfade --- */
@media (prefers-reduced-motion: reduce) {
  .shards {
    animation: appear 240ms ease-out;
  }

  .shards :is(.glint, .flash, .figure) {
    animation: none !important;
  }

  .splinter {
    display: none;
  }

  .piece {
    transform: none !important;
  }

  .shards :is(.room--lit, .figure--dark, .outside) {
    transition-duration: 180ms !important;
  }
}
</style>
