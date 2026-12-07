<script setup>
import P5Button from './P5Button.vue'

/**
 * Site footer: team name, a line of context, shortcut buttons and a back-to-top button.
 * It knows nothing about routes: the parent passes `links` and handles `navigate`.
 *
 *   <P5Footer
 *     team-name="The Phantom Thieves"
 *     :links="[{ key: 'projects', label: 'All projects' }]"
 *     @navigate="go"
 *     @top="scrollToTop"
 *   />
 */
defineProps({
  teamName: { type: String, required: true },
  /** shown under the name */
  tagline: { type: String, default: '' },
  /** [{ key, label }]; the button reports its key through `navigate` */
  links: { type: Array, default: () => [] },
  year: { type: Number, default: () => new Date().getFullYear() },
})
const emit = defineEmits(['navigate', 'top'])
</script>

<template>
  <footer class="p5-footer">
    <div class="footer-inner">
      <div class="footer-id">
        <p class="footer-name">{{ teamName }}</p>
        <p v-if="tagline" class="footer-tagline">{{ tagline }}</p>
      </div>

      <nav v-if="links.length" class="footer-links" aria-label="Footer">
        <P5Button
          v-for="link in links"
          :key="link.key"
          variant="ink"
          size="sm"
          @click="emit('navigate', link.key)"
        >
          {{ link.label }}
        </P5Button>
      </nav>

      <P5Button size="sm" class="footer-top" @click="emit('top')">
        <span aria-hidden="true">▲</span>
        <span>Back to top</span>
      </P5Button>
    </div>
    <p class="footer-fine">© {{ year }} {{ teamName }}</p>
  </footer>
</template>

<style scoped>
.p5-footer {
  position: relative;
  z-index: 10;
  margin-top: 40px;
  padding: 28px 24px 32px;
  font-family: var(--font-body);
  color: var(--paper);
  background: rgba(15, 15, 15, 0.92);
  border-top: 3px solid var(--red);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 18px 28px;
  max-width: 1000px;
  margin: 0 auto;
}

.footer-name {
  margin: 0;
  font-family: var(--font-p5);
  font-size: 1.4rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.footer-tagline {
  margin: 4px 0 0;
  font-size: 0.82rem;
  opacity: 0.7;
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.footer-fine {
  max-width: 1000px;
  margin: 20px auto 0;
  font-size: 0.74rem;
  opacity: 0.5;
}

@media (max-width: 640px) {
  .footer-inner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
