<script setup>
import { computed } from 'vue'
import { NAV_ITEMS } from '../data/characters'

const props = defineProps({
  activeSection: {
    type: String,
    default: '',
  },
  hasCertificates: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['navigate'])

const visibleItems = computed(() => {
  if (props.hasCertificates) {
    const items = [...NAV_ITEMS]
    items.splice(5, 0, { id: 'certificates', label: 'Certificates' })
    return items
  }
  return NAV_ITEMS
})
</script>

<template>
  <header class="navbar-wrapper">
    <nav class="navbar-pill" aria-label="Primary navigation">
      <ul class="nav-list">
        <li v-for="item in visibleItems" :key="item.id">
          <button
            type="button"
            class="nav-link"
            :class="{ 'is-active': activeSection === item.id }"
            :aria-current="activeSection === item.id ? 'true' : null"
            @click="emit('navigate', item.id)"
          >
            {{ item.label }}
          </button>
        </li>
      </ul>
    </nav>
  </header>
</template>

<style scoped>
/* same height and top offset as the music / sound buttons */
.navbar-wrapper {
  position: fixed;
  top: 20px;
  left: 0;
  right: 0;
  z-index: 40;
  display: flex;
  justify-content: center;
  padding: 0 16px;
  pointer-events: none;
}

.navbar-pill {
  pointer-events: auto;
  width: min(760px, 100%);
  height: 44px;
  display: flex;
  align-items: center;
  padding: 0 22px;
  background: var(--ink);
  border: 2px solid var(--paper);
  box-shadow: 5px 5px 0 var(--red);
  transform: skewX(-8deg);
}

.nav-list {
  list-style: none;
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.nav-link {
  padding: 2px 10px;
  font-family: var(--font-p5);
  font-size: 0.95rem;
  line-height: 1.5;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--paper);
  transition:
    transform 160ms var(--ease),
    background-color 160ms var(--ease),
    color 160ms var(--ease);
}

.nav-link:hover,
.nav-link:focus-visible {
  color: var(--ink);
  background: var(--paper);
  transform: translateY(-2px);
}

.nav-link:focus-visible {
  outline: 2px dashed var(--paper);
  outline-offset: 2px;
}

.nav-link.is-active {
  color: var(--paper);
  background: var(--red);
}

/* below this width the bar would run under the sound button in the top-right corner */
@media (max-width: 920px) {
  .navbar-wrapper {
    padding-right: 76px;
  }
}

/* narrow screens: the bar scrolls sideways */
@media (max-width: 700px) {
  .navbar-pill {
    padding: 0 12px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .navbar-pill::-webkit-scrollbar {
    display: none;
  }

  .nav-list {
    justify-content: flex-start;
    gap: 6px;
    min-width: max-content;
  }

  .nav-link {
    font-size: 0.85rem;
  }
}

@media (max-width: 560px) {
  .navbar-wrapper {
    top: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav-link {
    transition: none;
  }

  .nav-link:hover,
  .nav-link:focus-visible {
    transform: none;
  }
}
</style>
