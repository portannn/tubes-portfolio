<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import ScreenshotFrame from './ScreenshotFrame.vue'
import { useFeaturedProjects } from '../composables/useFeaturedProjects'
import { playSfx } from '../composables/useSfx'

const emit = defineEmits(['openProject', 'showAll', 'backToTop'])

const { slides, active, total, go } = useFeaturedProjects()

const currentTitle = computed(() => slides.value[active.value]?.project.title ?? '')

// The slides sit side by side in a scroll-snapping row, so swiping is the browser's own
// scrolling. Arrows, dots and keys scroll that row; swiping reports back through `scroll`.
const trackRef = ref(null)
let settleTimer = null
let resizeObserver = null

function align(behavior = 'instant') {
  const track = trackRef.value
  track?.scrollTo({ left: active.value * track.clientWidth, behavior })
}

function show(index) {
  // keyboard users stay on the picture: the old one becomes inert and would drop focus
  const hadFocus = trackRef.value?.contains(document.activeElement)
  if (!go(index)) return
  playSfx('tab')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  align(calm ? 'instant' : 'smooth')
  if (hadFocus) {
    nextTick(() =>
      trackRef.value?.querySelector('.slide.is-active .device-open')?.focus({ preventScroll: true })
    )
  }
}

// once scrolling has come to rest, the slide in view becomes the active one
function onScroll() {
  clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    const track = trackRef.value
    if (!track?.clientWidth) return
    if (go(Math.round(track.scrollLeft / track.clientWidth))) playSfx('tab')
  }, 90)
}

// ← / → while focus is inside the carousel
function onKeydown(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  show(active.value + (event.key === 'ArrowRight' ? 1 : -1))
}

onMounted(() => {
  // also runs once on observe: puts the remembered slide back after returning from a detail
  resizeObserver = new ResizeObserver(() => align())
  resizeObserver.observe(trackRef.value)
  align()
})

onUnmounted(() => {
  clearTimeout(settleTimer)
  resizeObserver?.disconnect()
})
</script>

<template>
  <section id="featured-projects" class="featured" tabindex="-1" aria-labelledby="featured-title">
    <div class="featured-inner">
      <div class="p5-heading">
        <h2 id="featured-title" class="p5-heading__title">Featured Projects</h2>
      </div>

      <div
        class="carousel"
        role="group"
        aria-roledescription="carousel"
        aria-label="Featured projects"
        @keydown="onKeydown"
      >
        <div class="viewer">
          <button
            type="button"
            class="p5-btn arrow prev"
            aria-label="Previous project"
            @click="show(active - 1)"
          >
            ◄
          </button>

          <div ref="trackRef" class="track" @scroll.passive="onScroll">
            <div
              v-for="(slide, i) in slides"
              :key="slide.key"
              class="slide"
              :class="{ 'is-active': i === active }"
              :inert="i !== active"
              :aria-hidden="i === active ? null : 'true'"
              role="group"
              aria-roledescription="slide"
              :aria-label="`${i + 1} of ${slides.length}: ${slide.project.title}`"
            >
              <ScreenshotFrame
                :title="slide.project.title"
                :platform="slide.platform"
                :screenshots="slide.screenshots"
                :open-label="`View details of ${slide.project.title}`"
                @open="emit('openProject', { ownerId: slide.owner.id, index: slide.index })"
              />
            </div>
          </div>

          <button
            type="button"
            class="p5-btn arrow next"
            aria-label="Next project"
            @click="show(active + 1)"
          >
            ►
          </button>
        </div>

        <div class="dots" role="group" aria-label="Choose a project">
          <button
            v-for="(slide, i) in slides"
            :key="slide.key"
            type="button"
            class="dot"
            :class="{ 'is-current': i === active }"
            :aria-pressed="i === active"
            :aria-label="slide.project.title"
            @click="show(i)"
          ></button>
        </div>

        <p class="sr-only" aria-live="polite">
          Project {{ active + 1 }} of {{ slides.length }}: {{ currentTitle }}
        </p>
      </div>

      <div class="footer-row">
        <button type="button" class="p5-btn all-btn" @click="emit('showAll')">
          <span>See all {{ total }} projects</span>
          <span aria-hidden="true">►</span>
        </button>
        <button type="button" class="p5-btn p5-btn--ink top-btn" @click="emit('backToTop')">
          <span aria-hidden="true">▲</span>
          <span>Back to top</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.featured {
  /* height of a picture: as tall as the rest of the section leaves room for */
  --shot-h: clamp(300px, calc(100vh - 290px), 640px);

  position: relative;
  z-index: 10;
  min-height: 100vh;
  display: flex;
  align-items: center;
  padding: 72px 24px 24px;
  outline: none; /* focused by script after scrolling here, not a control */
}

.featured-inner {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
}

.featured .p5-heading {
  justify-content: center;
  margin-bottom: 14px;
}

.viewer {
  display: flex;
  align-items: center;
  gap: 6px;
  /* no wider than the widest picture plus the arrows, so the arrows stay next to it */
  max-width: calc(var(--shot-h) * 1.5 + 156px);
  margin-inline: auto;
}

.track {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.track::-webkit-scrollbar {
  display: none;
}

.slide {
  display: flex;
  flex: 0 0 100%;
  justify-content: center;
  align-items: center;
  min-width: 0;
  /* room for the hard shadows, which the scrolling row would otherwise cut */
  padding: 10px 18px 18px;
  scroll-snap-align: center;
  scroll-snap-stop: always; /* one project per swipe */
}

.arrow {
  flex: none;
  min-width: 52px;
  min-height: 56px;
  padding-inline: 12px;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 6px;
}

.dot {
  position: relative;
  width: 26px;
  height: 14px;
  border: 2px solid var(--paper);
  background: var(--ink);
  transform: skewX(-20deg);
  transition:
    width 220ms var(--ease),
    background-color 220ms var(--ease);
}

/* a finger-sized hit area around the small mark */
.dot::after {
  content: '';
  position: absolute;
  inset: -12px -5px;
}

.dot.is-current {
  width: 48px;
  background: var(--red);
}

.dot:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 5px;
}

.footer-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  margin-top: 26px;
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

/* touch screens swipe instead */
@media (hover: none) {
  .arrow {
    display: none;
  }
}

@media (max-width: 700px) {
  .featured {
    --shot-h: clamp(380px, calc(100vh - 280px), 640px);
    --shot-h: clamp(380px, calc(100svh - 280px), 640px);
    padding: 72px 6px 20px;
  }

  .viewer {
    gap: 4px;
    max-width: none;
  }

  .slide {
    padding-inline: 6px 14px;
  }

  /* only reachable in a narrow window with a mouse */
  .arrow {
    min-width: 36px;
    padding-inline: 6px;
  }

  .footer-row {
    gap: 14px;
    margin-top: 20px;
  }

  .footer-row .p5-btn {
    padding-inline: 12px;
    font-size: 0.82rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dot {
    transition: none;
  }
}
</style>
