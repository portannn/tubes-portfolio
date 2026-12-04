<script setup>
import { ref } from 'vue'

/**
 * Persona 5 / Manga-Comic Page-Slide Transition Overlay.
 * Three bold staggered diagonal manga bands:
 *   - Top: Persona Crimson with comic skyscraper skyline & halftone dots
 *   - Middle: Pure jet-black ink with diagonal speedlines (no text)
 *   - Bottom: Stark comic white with mirrored comic skyscraper skyline & halftone dots
 * Slams tightly from alternating sides, fires `onSwap()` at full seal, and tears open cleanly at 60fps.
 */
const active = ref(false)
const phase = ref('idle') // 'idle' | 'in' | 'hold' | 'out'
const reverse = ref(false)

let seq = 0
let timers = []

function clearTimers() {
  for (const id of timers) clearTimeout(id)
  timers = []
}

function play(options = {}, onSwap, onDone) {
  const { direction = 'forward' } = typeof options === 'object' && options ? options : {}

  const token = ++seq
  clearTimers()

  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (reduced) {
    onSwap?.()
    onDone?.()
    return
  }

  reverse.value = direction === 'reverse'
  active.value = true
  phase.value = 'idle'

  // Force one clean initial layout frame before sliding bands in
  requestAnimationFrame(() => {
    if (token !== seq) return
    requestAnimationFrame(() => {
      if (token !== seq) return
      phase.value = 'in'
    })
  })

  // At 310ms all 3 diagonal comic bands seal 100% of viewport -> swap view seamlessly
  timers.push(
    setTimeout(() => {
      if (token !== seq) return
      phase.value = 'hold'
      onSwap?.()
    }, 310)
  )

  // Brief snappy manga beat (85ms), then tear panels open in alternating directions
  timers.push(
    setTimeout(() => {
      if (token !== seq) return
      phase.value = 'out'
    }, 395)
  )

  // Unmount cleanly after exit sweep finishes
  timers.push(
    setTimeout(() => {
      if (token !== seq) return
      active.value = false
      phase.value = 'idle'
      onDone?.()
    }, 760)
  )
}

defineExpose({ play })
</script>

<template>
  <div
    v-if="active"
    class="comic-trans"
    :class="[`is-${phase}`, { 'is-reverse': reverse }]"
    aria-hidden="true"
  >
    <div class="comic-bands">
      <div class="comic-band comic-band--top">
        <div class="band-city band-city--top"></div>
        <div class="band-halftone"></div>
        <div class="band-ink-stripe"></div>
      </div>

      <div class="comic-band comic-band--mid">
        <div class="band-speedlines"></div>
      </div>

      <div class="comic-band comic-band--bot">
        <div class="band-city band-city--bot"></div>
        <div class="band-halftone band-halftone--dark"></div>
        <div class="band-crimson-edge"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comic-trans {
  position: fixed;
  inset: 0;
  z-index: 220;
  overflow: hidden;
  pointer-events: all;
  user-select: none;
}

/* Over-sized rotated container so 3 diagonal bands seal 100% of every corner on any screen ratio */
.comic-bands {
  position: absolute;
  inset: -24vh -22vw;
  display: flex;
  flex-direction: column;
  transform: rotate(-11deg);
}

.comic-band {
  position: relative;
  flex: 1 1 0;
  margin: -2px 0;
  overflow: hidden;
  will-change: transform;
  transition: transform 290ms cubic-bezier(0.16, 1, 0.3, 1);
}

.comic-trans.is-out .comic-band {
  transition: transform 330ms cubic-bezier(0.7, 0, 0.84, 0);
}

/* Band 1: Persona Crimson + Comic City Skyline + Ben-Day Halftone */
.comic-band--top {
  background: #e60012;
  border-bottom: 6px solid #ffffff;
  box-shadow: 0 6px 0 #0a0a0c;
  z-index: 3;
  transform: translate3d(-112%, 0, 0);
  transition-delay: 0ms;
}

/* Band 2: Pure Jet-Black Ink + Dynamic Diagonal Manga Speedlines (no text) */
.comic-band--mid {
  flex: 1.12 1 0;
  background: #0a0a0c;
  border-top: 6px solid #ffffff;
  border-bottom: 6px solid #ffffff;
  z-index: 2;
  transform: translate3d(112%, 0, 0);
  transition-delay: 28ms;
}

/* Band 3: Stark Manga Paper White + Comic City Skyline + Halftone & Crimson Slash */
.comic-band--bot {
  background: #f5f5f7;
  border-top: 6px solid #0a0a0c;
  z-index: 3;
  transform: translate3d(-112%, 0, 0);
  transition-delay: 52ms;
}

/* Reverse direction flips initial off-screen sides */
.comic-trans.is-reverse .comic-band--top,
.comic-trans.is-reverse .comic-band--bot {
  transform: translate3d(112%, 0, 0);
}
.comic-trans.is-reverse .comic-band--mid {
  transform: translate3d(-112%, 0, 0);
}

/* Sealed state: all 3 bands lock tightly across 100% of viewport */
.comic-trans.is-in .comic-band,
.comic-trans.is-hold .comic-band {
  transform: translate3d(0, 0, 0);
}

/* Tear-open exit: bands whip across to opposite edges */
.comic-trans.is-out .comic-band--top {
  transform: translate3d(112%, 0, 0);
  transition-delay: 0ms;
}
.comic-trans.is-out .comic-band--mid {
  transform: translate3d(-112%, 0, 0);
  transition-delay: 24ms;
}
.comic-trans.is-out .comic-band--bot {
  transform: translate3d(112%, 0, 0);
  transition-delay: 44ms;
}

.comic-trans.is-reverse.is-out .comic-band--top,
.comic-trans.is-reverse.is-out .comic-band--bot {
  transform: translate3d(-112%, 0, 0);
}
.comic-trans.is-reverse.is-out .comic-band--mid {
  transform: translate3d(112%, 0, 0);
}

/* Panoramic Black-Ink Comic City Skylines blended cleanly onto red & white bands */
.band-city {
  position: absolute;
  left: 0;
  right: 0;
  background-image: url('/bg/comic-city-wide.jpg');
  background-size: auto 100%;
  background-repeat: repeat-x;
  mix-blend-mode: multiply;
  filter: contrast(1.2);
  pointer-events: none;
}

/* Positioned in the visible lower portion of the top red band */
.band-city--top {
  bottom: 18px;
  height: 82%;
  background-position: 12% bottom;
  opacity: 0.64;
}

/* Positioned from right under the red edge all the way to the bottom edge (zero gap!) */
.band-city--bot {
  top: 24px;
  bottom: 0;
  background-size: auto 100%;
  background-position: 62% top;
  transform: scaleX(-1);
  opacity: 0.84;
}

/* Authentic Manga Screen Textures layered cleanly over the comic cities */
.band-halftone {
  position: absolute;
  inset: 0;
  opacity: 0.24;
  background-image: radial-gradient(circle, #0a0a0c 2.2px, transparent 2.5px);
  background-size: 13px 13px;
}

.band-halftone--dark {
  opacity: 0.14;
}

.band-ink-stripe {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 14px;
  height: 10px;
  background: #0a0a0c;
}

.band-speedlines {
  position: absolute;
  inset: 0;
  opacity: 0.28;
  background: repeating-linear-gradient(
    -14deg,
    transparent 0 22px,
    rgba(230, 0, 18, 0.72) 22px 26px,
    transparent 26px 54px,
    rgba(255, 255, 255, 0.35) 54px 56px
  );
}

.band-crimson-edge {
  position: absolute;
  left: 0;
  right: 0;
  top: 12px;
  height: 12px;
  background: #e60012;
}
</style>
