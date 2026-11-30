import { ref } from 'vue'
import { FEATURED_PROJECTS } from '../data/featuredProjects'
import { PROJECT_ENTRIES } from './useProjectShowcase'

// the featured list joined with the project data; ids that match nothing are skipped
const SLIDES = FEATURED_PROJECTS.flatMap((featured) => {
  const entry = PROJECT_ENTRIES.find((item) => item.project.id === featured.id)
  return entry ? [{ ...entry, platform: featured.platform, screenshots: featured.screenshots }] : []
})

// module-level, so the same slide is showing after coming back from its detail page
const active = ref(0)

/** Shows slide `index`, wrapping around at both ends. Returns true if the slide changed. */
function go(index) {
  const next = ((index % SLIDES.length) + SLIDES.length) % SLIDES.length
  if (next === active.value) return false
  active.value = next
  return true
}

export function useFeaturedProjects() {
  return { slides: SLIDES, active, go, total: PROJECT_ENTRIES.length }
}
