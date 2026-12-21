<script setup>
/** One slab of the cracked wall (see src/utils/shardWall.js): its two visible sides and its face. */
defineProps({
  slab: { type: Object, required: true },
})
</script>

<template>
  <g>
    <path v-if="slab.edge" class="edge" :d="slab.edge" />
    <path class="side" :d="slab.dark" />
    <path class="side side--light" :d="slab.light" />
    <path class="face" :class="`face--${slab.tone ?? 0}`" :d="slab.face" />
    <path v-if="slab.tone === 1" class="print" :d="slab.face" />
    <path v-if="slab.hairline" class="hairline" :d="slab.hairline" />
  </g>
</template>

<style scoped>
.side,
.face {
  stroke: #0f0f0f;
  stroke-width: 1.5;
  stroke-linejoin: round;
}

.side {
  fill: #5a0007;
}

.side--light {
  fill: #8f000b;
}

/* the broken edge of the wall: a white line around it, half of it under the face */
.edge {
  fill: none;
  stroke: var(--paper);
  stroke-width: 12;
}

/* three reds that are almost the same, so the slabs do not look like one flat shape */
.face {
  fill: #e60012;
  stroke-width: 2;
}

.face--1 {
  fill: #dd0011;
}

.face--2 {
  fill: #ee0a1b;
}

/* comic-print dots on some of them (pattern in ShardsGrid.vue) */
.print {
  fill: url(#wall-dots);
}

.hairline {
  fill: none;
  stroke: #0f0f0f;
  stroke-width: 1.6;
  stroke-linejoin: round;
}
</style>
