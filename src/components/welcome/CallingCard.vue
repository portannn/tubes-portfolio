<script setup>
/**
 * The calling card stuck in the cracked wall: a playing-card "4" (the team) with a "?" on it.
 * While a member is revealed it flips to a "!" in that member's colour. Decorative only.
 */
defineProps({
  answered: { type: Boolean, default: false },
  accent: { type: String, default: '#e60012' },
  onAccent: { type: String, default: '#f5f5f5' }, // text colour that stays readable on `accent`
})

// cut with straight lines only, like paper; units of a 250 x 350 card
const PAPER = 'M4 6L246 0L250 344L0 350Z'
const FRAME = 'M17 19L233 14L236 331L14 336Z'
const QUESTION =
  'M44 120L84 60L150 30L214 70L204 134L154 174L126 244L96 180L110 150L150 122L156 98L136 82L112 92L92 138Z' +
  'M102 270L134 252L156 278L128 312Z'
const ANSWER = 'M96 36L172 24L146 226L116 230Z' + 'M110 256L146 248L158 296L116 308Z'
</script>

<template>
  <div class="card" :class="{ 'is-answered': answered }" aria-hidden="true">
    <svg class="side" viewBox="0 0 250 350" focusable="false">
      <defs>
        <pattern
          id="card-dots"
          width="11"
          height="11"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <circle cx="5.5" cy="5.5" r="3.6" fill="#e60012" />
        </pattern>
        <linearGradient id="card-fade" x1="0" y1="1" x2="0.8" y2="0.15">
          <stop offset="0.1" stop-color="#fff" />
          <stop offset="0.65" stop-color="#000" />
        </linearGradient>
        <mask id="card-fade-mask">
          <rect width="250" height="350" fill="url(#card-fade)" />
        </mask>
      </defs>
      <path class="shadow" :d="PAPER" transform="translate(11 13)" />
      <path class="paper" :d="PAPER" />
      <path class="ink" :d="FRAME" />
      <path :d="FRAME" fill="url(#card-dots)" mask="url(#card-fade-mask)" />
      <path class="frame" :d="FRAME" />
      <path class="red" :d="QUESTION" transform="translate(8 9)" />
      <path class="paper" :d="QUESTION" />
      <text x="27" y="64">4</text>
      <text x="27" y="64" transform="rotate(180 125 175)">4</text>
    </svg>

    <svg class="side back" viewBox="0 0 250 350" focusable="false">
      <path class="shadow" :d="PAPER" transform="translate(11 13)" />
      <path class="paper" :d="PAPER" />
      <path :d="FRAME" :fill="accent" />
      <path class="frame" :d="FRAME" />
      <path :d="ANSWER" :fill="onAccent" transform="translate(8 9)" opacity="0.35" />
      <path :d="ANSWER" :fill="onAccent" />
      <text x="27" y="64" :style="{ fill: onAccent }">4</text>
      <text x="27" y="64" :style="{ fill: onAccent }" transform="rotate(180 125 175)">4</text>
    </svg>
  </div>
</template>

<style scoped>
.card {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 420ms cubic-bezier(0.2, 1.3, 0.4, 1);
}

.card.is-answered {
  transform: rotateY(180deg);
}

.side {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  backface-visibility: hidden;
}

.back {
  transform: rotateY(180deg);
}

.shadow,
.ink {
  fill: #0f0f0f;
}

.paper {
  fill: #f5f5f5;
}

.red {
  fill: #e60012;
}

.frame {
  fill: none;
  stroke: #0f0f0f;
  stroke-width: 3;
}

text {
  font-family: var(--font-p5);
  font-size: 46px;
  fill: #f5f5f5;
}

@media (prefers-reduced-motion: reduce) {
  .card {
    transition: none;
  }
}
</style>
