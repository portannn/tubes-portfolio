import { computed, ref } from 'vue'
import { FEATURED_PROJECTS } from '../data/featuredProjects'
import { projectEntries } from './useProjectShowcase'

// the featured list joined with the project data from the API; ids that match nothing are skipped
const slides = computed(() =>
  FEATURED_PROJECTS.flatMap((featured) => {
    const entry = projectEntries.value.find((item) => item.project.id === featured.id)
    return entry ? [{ ...entry, platform: featured.platform, screenshots: featured.screenshots }] : []
  })
)

const total = computed(() => projectEntries.value.length)

// module-level, so the same slide is showing after coming back from its detail page
const active = ref(0)

/** Shows slide `index`, wrapping around at both ends. Returns true if the slide changed. */
function go(index) {
  const count = slides.value.length
  if (!count) return false
  const next = ((index % count) + count) % count
  if (next === active.value) return false
  active.value = next
  return true
}

export function useFeaturedProjects() {
  return { slides, active, go, total }
}
