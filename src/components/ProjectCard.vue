<script setup>
import P5Button from './ui/P5Button.vue'
/**
 * One project as a card. Used by the welcome screen showcase (with `owner`, which adds a
 * link to that member's portfolio) and by each member's portfolio (without it).
 */
defineProps({
  project: { type: Object, required: true },
  owner: { type: Object, default: null },
})

const emit = defineEmits(['open', 'openOwner'])
</script>

<template>
  <article class="p5-panel project-card">
    <p class="project-category">{{ project.category }}</p>
    <h3 class="project-title">{{ project.title }}</h3>
    <p class="project-desc">{{ project.description }}</p>

    <ul class="project-tags" aria-label="Technologies">
      <li v-for="tech in project.tech" :key="tech" class="p5-tag">{{ tech }}</li>
    </ul>

    <div class="project-actions">
      <P5Button
        class="view-details-btn"
        :aria-label="`View details of ${project.title}`"
        @click="emit('open')"
      >
        <span>View Details</span>
        <span class="detail-arrow" aria-hidden="true">►</span>
      </P5Button>

      <button
        v-if="owner"
        type="button"
        class="owner-chip"
        :aria-label="`Open ${owner.name}'s portfolio`"
        @click="emit('openOwner', owner.id)"
      >
        <span class="owner-code" aria-hidden="true">{{ owner.code }}</span>
        <span class="owner-name">{{ owner.name }}</span>
      </button>
    </div>
  </article>
</template>

<style scoped>
.project-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition:
    transform 220ms var(--ease),
    box-shadow 220ms var(--ease);
}

.project-card:hover {
  transform: translate(-4px, -4px);
  box-shadow: 12px 12px 0 var(--red);
}

.project-category {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--red-text);
}

.project-title {
  font-family: var(--font-p5);
  font-size: 1.35rem;
  font-weight: 400;
  line-height: 1.3;
  letter-spacing: 0.03em;
  color: var(--paper);
}

.project-desc {
  font-family: var(--font-body);
  font-size: 0.88rem;
  line-height: 1.7;
  color: var(--paper-dim);
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto; /* tags and buttons line up across cards of different length */
  padding-top: 8px;
  list-style: none;
}

.project-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-top: 10px;
}

.detail-arrow {
  font-size: 0.7rem;
  transition: transform 180ms var(--ease);
}

.view-details-btn:hover .detail-arrow {
  transform: translateX(4px);
}

.owner-chip {
  display: inline-flex;
  align-items: stretch;
  min-height: 34px;
  font-family: var(--font-p5);
  font-size: 0.9rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--paper);
  border: 2px solid var(--paper);
  transform: skewX(-8deg);
  transition:
    background-color 180ms var(--ease),
    color 180ms var(--ease);
}

.owner-code {
  display: grid;
  place-items: center;
  padding: 0 8px;
  color: var(--red-on);
  background: var(--red);
}

.owner-name {
  display: grid;
  place-items: center;
  padding: 0 12px;
}

.owner-chip:hover,
.owner-chip:focus-visible {
  color: var(--ink);
  background: var(--paper);
}

.owner-chip:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 4px;
}

@media (prefers-reduced-motion: reduce) {
  .project-card,
  .detail-arrow {
    transition: none;
  }

  .project-card:hover {
    transform: none;
  }
}
</style>
