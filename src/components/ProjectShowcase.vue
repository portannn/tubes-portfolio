<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import ProjectCard from './ProjectCard.vue'
import {
  ALL_GROUPS,
  ALL_MEMBERS,
  PROJECT_GROUPS,
  useProjectShowcase,
} from '../composables/useProjectShowcase'
import { playSfx } from '../composables/useSfx'
import { useCharacters } from '../composables/useCharacters'

/** The "All Projects" screen: every member's projects with search and filters. */
const props = defineProps({
  // scroll position to return to, after coming back from a project
  restoreScroll: { type: Number, default: null },
})

const emit = defineEmits(['openProject', 'openMember', 'back'])

const { query, group, member, results, groupCounts, isFiltered, total, reset } =
  useProjectShowcase()

const { characters } = useCharacters()
const membersWithProjects = computed(() =>
  characters.value.filter((person) => person.projects?.length)
)

function pickGroup(name) {
  if (group.value === name) return
  group.value = name
  playSfx('tab')
}

function resetFilters() {
  reset()
  playSfx('tab')
}

// Escape goes back, except inside a field (there it clears or closes the field)
function onKeydown(event) {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  if (event.target.closest?.('input, select')) return
  emit('back')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  if (props.restoreScroll !== null) {
    window.scrollTo({ top: props.restoreScroll, behavior: 'instant' })
  }
})

onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <section id="project-showcase" class="showcase" aria-labelledby="showcase-title">
    <div class="showcase-inner">
      <button type="button" class="p5-btn p5-btn--ink home-btn" @click="emit('back')">
        <span aria-hidden="true">◄</span>
        <span>Back to welcome</span>
      </button>

      <div class="p5-heading">
        <span class="p5-heading__num" aria-hidden="true">{{ total }}</span>
        <h1 id="showcase-title" class="p5-heading__title">All Projects</h1>
      </div>

      <form class="p5-panel toolbar" role="search" @submit.prevent>
        <div class="field search-field">
          <label for="project-search">Search</label>
          <input
            id="project-search"
            v-model="query"
            type="search"
            placeholder="Title, technology, or member..."
            autocomplete="off"
          />
        </div>

        <div class="field">
          <label for="project-member">Member</label>
          <select id="project-member" v-model="member" @change="playSfx('tab')">
            <option :value="ALL_MEMBERS">All members</option>
            <option v-for="person in membersWithProjects" :key="person.id" :value="person.id">
              {{ person.name }}
            </option>
          </select>
        </div>

        <div class="group-row" role="group" aria-label="Filter by category">
          <button
            v-for="name in [ALL_GROUPS, ...PROJECT_GROUPS]"
            :key="name"
            type="button"
            class="p5-btn p5-btn--ink group-btn"
            :class="{ 'is-current': group === name }"
            :aria-pressed="group === name"
            @click="pickGroup(name)"
          >
            <span>{{ name }}</span>
            <span class="group-count">{{ groupCounts[name] }}</span>
          </button>
        </div>
      </form>

      <div class="result-row">
        <p class="result-count" role="status">
          Showing {{ results.length }} of {{ total }} projects
        </p>
        <button v-if="isFiltered" type="button" class="p5-btn reset-btn" @click="resetFilters">
          Reset filters
        </button>
      </div>

      <TransitionGroup v-if="results.length" name="grid" tag="div" class="project-grid">
        <ProjectCard
          v-for="entry in results"
          :key="entry.key"
          :project="entry.project"
          :owner="entry.owner"
          @open="emit('openProject', { ownerId: entry.owner.id, index: entry.index })"
          @open-owner="(id) => emit('openMember', id)"
        />
      </TransitionGroup>

      <div v-else class="p5-panel empty">
        <p class="empty-title">No projects found</p>
        <p class="empty-text">Nothing matches these filters. Try another word or category.</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.showcase {
  position: relative;
  z-index: 10;
  min-height: 100vh;
  padding: 28px 24px 96px;
}

.home-btn {
  margin-bottom: 40px;
}

.showcase-inner {
  max-width: 1080px;
  margin: 0 auto;
}

.toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 20px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-family: var(--font-p5);
  font-size: 0.9rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.field input,
.field select {
  width: 100%;
  min-height: 42px;
  padding: 8px 13px;
  font-family: inherit;
  font-size: 0.9rem;
  color: var(--ink);
  background: var(--paper);
  border: 2px solid var(--paper);
  border-radius: 0;
}

.field input::placeholder {
  color: #5c5c5c;
}

.field input:focus,
.field select:focus {
  outline: 3px solid var(--red);
  outline-offset: 2px;
}

.group-row {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 14px 12px;
}

.group-btn.is-current {
  color: var(--paper);
  background: var(--red);
  box-shadow: 4px 4px 0 var(--paper);
}

.group-count {
  min-width: 1.6em;
  padding: 0 5px;
  font-size: 0.8rem;
  text-align: center;
  color: var(--ink);
  background: var(--paper);
}

.result-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 44px;
  margin: 28px 0 26px;
}

.result-count {
  padding: 3px 14px;
  font-family: var(--font-p5);
  font-size: 0.95rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink);
  background: var(--paper);
  box-shadow: 4px 4px 0 var(--red);
  transform: skewX(-10deg);
}

.project-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr));
  gap: 30px 26px;
}

.empty {
  text-align: center;
}

.empty-title {
  font-family: var(--font-p5);
  font-size: 1.6rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.empty-text {
  font-size: 0.9rem;
  color: var(--paper-dim);
}

/* cards that stay slide to their new place, new ones rise in; removed ones just go */
.grid-move {
  transition: transform 360ms var(--ease);
}

.grid-enter-active {
  transition:
    opacity 260ms ease-out,
    transform 360ms var(--ease);
}

.grid-enter-from {
  opacity: 0;
  transform: translateY(24px);
}

.grid-leave-active {
  display: none;
}

@media (max-width: 700px) {
  .showcase {
    padding: 20px 18px 80px;
  }

  .toolbar {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .grid-move,
  .grid-enter-active {
    transition: none;
  }
}
</style>
