<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { playSfx } from '../composables/useSfx'
import { CHARACTERS } from '../data/characters'
import { TEAM } from '../data/team'
import FeaturedProjects from './FeaturedProjects.vue'
import ColumnsGrid from './welcome/ColumnsGrid.vue'
import ShardsGrid from './welcome/ShardsGrid.vue'

// `reading` = the featured projects are on screen (the background makes room for them)
const emit = defineEmits(['enter', 'openProject', 'showAll', 'reading'])

// ---- team grid layout ---------------------------------------------------------
// 'shards'  = four irregular glass-shard panels around a shattered red centre
// 'columns' = four slanted full-height columns drawn on the background (default)
// Switch by changing DEFAULT_LAYOUT, passing the `layout` prop, or opening the site with ?layout=shards
const DEFAULT_LAYOUT = 'shards'
const LAYOUTS = { shards: ShardsGrid, columns: ColumnsGrid }

const props = defineProps({
  layout: { type: String, default: '' },
  // scroll position to return to, after coming back from a featured project
  restoreScroll: { type: Number, default: null },
})

const queryLayout =
  typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('layout') : null

const GridComponent = computed(() => {
  const name = props.layout || queryLayout || DEFAULT_LAYOUT
  return LAYOUTS[name] ?? LAYOUTS[DEFAULT_LAYOUT]
})

// The team name as ransom-note lettering. Letters are grouped by word, so the name only
// wraps between words; `i` runs across the whole name.
let letterCount = 0
const TITLE_WORDS = TEAM.name
  .toUpperCase()
  .split(/\s+/)
  .map((word) => Array.from(word).map((char) => ({ char, i: letterCount++ })))

// per-letter tilt and vertical offset
const LETTER_STYLE = [
  { r: -4, y: 0 },
  { r: 3, y: -4 },
  { r: -2, y: 3 },
  { r: 4, y: -2 },
  { r: -3, y: 4 },
  { r: 2, y: -3 },
  { r: -5, y: 1 },
]

function letterStyle(i) {
  const l = LETTER_STYLE[i % LETTER_STYLE.length]
  return { '--i': i, '--r': `${l.r}deg`, '--y': `${l.y}px` }
}

function handleEnter() {
  emit('enter')
}

function handleKeydown(event) {
  // only while the title screen is in view, not while someone is reading the projects
  if (
    event.key === 'Enter' &&
    document.activeElement === document.body &&
    window.scrollY < window.innerHeight / 2
  ) {
    handleEnter()
  }
}

// ---- featured projects below the title screen ------------------------------------
const rootRef = ref(null)
let observer = null

function showProjects() {
  playSfx('tab')
  const section = rootRef.value?.querySelector('#featured-projects')
  if (!section) return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  section.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' })
  section.focus({ preventScroll: true })
}

function backToTop() {
  playSfx('back')
  window.scrollTo({ top: 0, behavior: 'smooth' })
  rootRef.value?.querySelector('.projects-btn')?.focus({ preventScroll: true })
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)

  if (props.restoreScroll !== null) {
    window.scrollTo({ top: props.restoreScroll, behavior: 'instant' })
  }

  // counts as "reading" once the section covers the lower 55% of the viewport
  observer = new IntersectionObserver(
    ([entry]) => emit('reading', entry.isIntersecting),
    { rootMargin: '0px 0px -45% 0px' }
  )
  observer.observe(rootRef.value.querySelector('#featured-projects'))
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  observer?.disconnect()
})
</script>

<template>
  <div ref="rootRef" class="welcome-screen">
    <section class="welcome-section" aria-label="Welcome screen">
      <div class="welcome-content">

        <h1 class="welcome-title">
          <span class="sr-only">{{ TEAM.name }}</span>
          <span class="ransom" aria-hidden="true">
            <span v-for="(word, w) in TITLE_WORDS" :key="w" class="word">
              <span
                v-for="letter in word"
                :key="letter.i"
                class="ltr"
                :class="`tone-${letter.i % 3}`"
                :style="letterStyle(letter.i)"
              >
                {{ letter.char }}
              </span>
            </span>
          </span>
        </h1>

        <p class="slab">developers save <em>THE WORLD.</em></p>

        <p class="welcome-description">{{ TEAM.summary }}</p>

        <div class="team-focus">
          <h2 class="focus-label">Team Focus</h2>
          <ul class="focus-list">
            <li v-for="item in TEAM.focus" :key="item" class="p5-tag p5-tag--solid">{{ item }}</li>
          </ul>
        </div>

        <div class="enter-action">
          <button type="button" class="start-btn" @click="handleEnter">
            <span class="key" aria-hidden="true">ENTER</span>
          </button>
          <button type="button" class="p5-btn projects-btn" @click="showProjects">
            <span>Projects</span>
            <span class="down" aria-hidden="true">▼</span>
          </button>
        </div>
      </div>

      <!-- The team grid. Two layouts are available; see DEFAULT_LAYOUT. -->
      <component :is="GridComponent" :characters="CHARACTERS" @enter="handleEnter" />
    </section>

    <FeaturedProjects
      @open-project="(target) => emit('openProject', target)"
      @show-all="emit('showAll')"
      @back-to-top="backToTop"
    />
  </div>
</template>

<style scoped>
.welcome-section {
  --red: #e60012;
  --ink: #0f0f0f;
  --paper: #f5f5f5;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --font-p5: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;

  position: relative;
  z-index: 10;
  min-height: 100vh;
  overflow-x: clip; /* the columns run off the right edge on purpose */
  /* same inset as a centred 1400px column, but the section itself spans the viewport */
  padding: 64px max(48px, calc((100vw - 1400px) / 2 + 48px)) 64px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
}

.welcome-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 540px; /* stops where the team grid begins */
  position: relative;
  z-index: 1; /* above the column layer */
}

/* ---- text blocks -------------------------------------------------------- */
.eyebrow {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.28em;
  padding: 6px 14px 6px calc(14px + 0.28em);
  margin-bottom: 14px;
  background: var(--ink);
  color: var(--paper);
  border: 2px solid var(--paper);
  transform: skewX(-12deg);
  animation: eyebrowIn 440ms var(--ease) 80ms backwards;
}

.welcome-title {
  margin: 0 0 20px;
}

.ransom {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 0.65em; /* the wide column gap keeps the words apart */
  font-family: var(--font-p5);
  font-size: clamp(2.2rem, 3.8vw, 3.5rem);
  font-weight: 400;
  line-height: 1.05;
}

.word {
  display: flex;
  gap: 5px;
}

.ltr {
  display: inline-block;
  padding: 0.06em 0.14em 0.02em;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 4px 4px 0 rgba(15, 15, 15, 0.7);
  transform: translateY(var(--y)) rotate(var(--r));
  /* drops in with a slight overshoot, staggered per letter */
  animation: letterDrop 560ms cubic-bezier(0.22, 1.4, 0.36, 1) backwards;
  animation-delay: calc(160ms + var(--i) * 32ms);
}

.ltr.tone-1 {
  background: var(--red);
  color: var(--paper);
}

.ltr.tone-2 {
  background: var(--ink);
  color: var(--paper);
  outline: 3px solid var(--paper);
}

.slab {
  margin: 0 0 22px;
  padding: 0.15em 0.7em 0.1em;
  font-family: var(--font-p5);
  font-size: clamp(1.4rem, 2.8vw, 2.4rem);
  line-height: 1.15;
  letter-spacing: 0.03em;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 6px 6px 0 var(--red);
  transform: skewX(-12deg) rotate(-1.5deg);
  animation: slabIn 520ms var(--ease) 560ms backwards;
}

.slab em {
  font-style: normal;
  color: var(--red);
}

.welcome-description {
  max-width: 500px;
  padding: 12px 18px;
  font-size: clamp(0.86rem, 1.35vw, 0.94rem);
  line-height: 1.7;
  color: rgba(245, 245, 245, 0.92);
  background: rgba(15, 15, 15, 0.86);
  border-left: 4px solid var(--red);
  animation: riseIn 520ms var(--ease) 700ms backwards;
}

.team-focus {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
  animation: riseIn 520ms var(--ease) 780ms backwards;
}

.focus-label {
  padding: 2px 12px 0;
  font-family: var(--font-p5);
  font-size: 0.95rem;
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--paper);
  background: var(--ink);
  border: 2px solid var(--paper);
  transform: skewX(-10deg);
}

.focus-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  list-style: none;
}

/* ---- start button ------------------------------------------------------- */
.enter-action {
  margin-top: 30px;
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  justify-content: center;
  gap: 22px;
}

.projects-btn {
  padding-inline: 24px;
  font-size: clamp(1.1rem, 1.7vw, 1.35rem);
  animation: btnIn 520ms var(--ease) 960ms backwards;
}

.down {
  font-size: 0.65em;
}

.start-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  gap: 0.9em;
  padding: 0.5em 1.1em 0.45em 1.3em;
  font-family: var(--font-p5);
  font-size: clamp(1.2rem, 2vw, 1.6rem);
  letter-spacing: 0.06em;
  background: var(--ink);
  color: var(--paper);
  border: 3px solid var(--paper);
  box-shadow: 6px 6px 0 var(--red);
  transform: skewX(-10deg);
  transition: transform 180ms var(--ease);
  animation: btnIn 520ms var(--ease) 860ms backwards;
  touch-action: manipulation;
}

/* periodic diagonal sheen */
.start-btn::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 28%;
  background: rgba(245, 245, 245, 0.3);
  transform: translateX(-250%) skewX(-20deg);
  animation: sheen 3.8s cubic-bezier(0.45, 0, 0.2, 1) 1.8s infinite;
  pointer-events: none;
}

.start-label {
  position: relative;
}

.key {
  position: relative;
  padding: 0.35em 0.6em;
  font-family: var(--font-sans);
  font-size: 0.45em;
  font-weight: 700;
  letter-spacing: 0.1em;
  background: var(--red);
  color: var(--paper);
  animation: blink 1.8s cubic-bezier(0.45, 0, 0.55, 1) infinite;
}

.start-btn:hover,
.start-btn:focus-visible {
  background: var(--paper);
  color: var(--ink);
  transform: skewX(-10deg) translate(-3px, -3px);
}

.start-btn:active {
  transform: skewX(-10deg) translate(3px, 3px);
}

.start-btn:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 6px;
}

.hint {
  margin-top: 22px;
  padding: 6px 12px;
  font-size: 0.75rem;
  color: rgba(245, 245, 245, 0.8);
  background: rgba(15, 15, 15, 0.86);
  animation: riseIn 520ms var(--ease) 1000ms backwards;
}

.hint kbd {
  display: inline-block;
  padding: 1px 6px;
  font-family: inherit;
  font-size: 0.7rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: var(--paper);
}

/* ---- accessibility helper ---------------------------------------------- */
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

/* ---- keyframes (transform + opacity only) ------------------------------ */
@keyframes eyebrowIn {
  from {
    opacity: 0;
    transform: translateX(-30px) skewX(-12deg);
  }
}

@keyframes letterDrop {
  from {
    opacity: 0;
    transform: translateY(-70px) rotate(calc(var(--r) - 22deg)) scale(1.25);
  }
}

@keyframes slabIn {
  from {
    opacity: 0;
    transform: translateX(-70px) skewX(-12deg) rotate(-1.5deg);
  }
}

@keyframes riseIn {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
}

@keyframes btnIn {
  from {
    opacity: 0;
    transform: translateX(-50px) skewX(-10deg);
  }
}

@keyframes sheen {
  0% {
    transform: translateX(-250%) skewX(-20deg);
  }
  55%,
  100% {
    transform: translateX(650%) skewX(-20deg);
  }
}

@keyframes blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.55;
  }
}

/* ---- responsive --------------------------------------------------------- */
/* short laptop screens: tighten the text column so it stays within one view */
@media (min-width: 901px) and (max-height: 760px) {
  .welcome-title {
    margin-bottom: 14px;
  }

  .slab {
    margin-bottom: 14px;
  }

  .team-focus {
    margin-top: 12px;
  }

  .enter-action {
    margin-top: 20px;
  }
}

@media (max-width: 900px) {
  .welcome-section {
    justify-items: center;
    gap: 40px;
    padding: 76px 20px 0; /* top: clear of the music and sound buttons */
  }

  .welcome-content {
    align-items: center;
    text-align: center;
  }

  .welcome-content {
    max-width: 560px;
  }

  .ransom,
  .team-focus,
  .focus-list {
    justify-content: center;
  }

  .welcome-description {
    border-left: 0;
    border-top: 4px solid var(--red);
  }
}

/* ---- reduced motion: static layout, a single gentle fade --------------- */
@media (prefers-reduced-motion: reduce) {
  .eyebrow,
  .ltr,
  .slab,
  .welcome-description,
  .team-focus,
  .start-btn,
  .projects-btn,
  .hint,
  .key,
  .start-btn::after {
    animation: none;
  }

  .welcome-content {
    animation: fadeOnly 240ms ease-out;
  }

  .start-btn {
    transition: none;
  }

  @keyframes fadeOnly {
    from {
      opacity: 0;
    }
  }
}
</style>
