<script setup>
defineProps({
  certificate: {
    type: Object,
    required: true,
  },
  expanded: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <div
    class="cert-stage"
    :class="[
      `type-${certificate.previewType || 'landscape'}`,
      { 'is-expanded': expanded },
    ]"
  >
    <img
      v-if="certificate.imageUrl"
      :src="certificate.imageUrl"
      :alt="certificate.title"
      class="cert-real-image"
      loading="lazy"
    />
  </div>
</template>

<style scoped>
.cert-stage {
  width: 100%;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1a1a1a;
  border: 3px solid #f5f5f5;
  box-shadow: 6px 6px 0 var(--red, #e60012);
}

.cert-stage.is-expanded {
  aspect-ratio: auto;
  min-height: 280px;
  max-height: 480px;
  padding: 10px;
}

.cert-real-image {
  display: block;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.type-prakerin:not(.is-expanded) .cert-real-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.type-csa:not(.is-expanded) {
  padding: 6px;
}

.type-csa:not(.is-expanded) .cert-real-image {
  height: 100%;
  width: auto;
}

.is-expanded.type-csa .cert-real-image {
  max-height: 460px;
  width: auto;
}

.is-expanded.type-prakerin .cert-real-image {
  width: 100%;
  height: auto;
}
</style>
