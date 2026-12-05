import { createRouter, createWebHistory } from 'vue-router'
import CharacterPortfolio from '../components/CharacterPortfolio.vue'
import CharacterSelect from '../components/CharacterSelect.vue'
import DetailPage from '../components/DetailPage.vue'
import ProjectShowcase from '../components/ProjectShowcase.vue'
import WelcomeScreen from '../components/WelcomeScreen.vue'

/**
 * Site map → routes.
 *
 *   /                                   welcome (team identity + featured projects)
 *   /projects                           all projects (search, filters)
 *   /select                             character select
 *   /members/:id                        a member's portfolio      (?section=projects jumps there)
 *   /members/:id/:section/:index        detail of one experience / project / certificate
 *                                       (?from=welcome|projects: where it was opened from)
 *
 * The screens' props and events are wired in App.vue, which also plays the comic / elemental
 * transitions before each push. Components are imported eagerly so a screen can swap in the
 * middle of a transition without waiting for a download.
 */
const routes = [
  { path: '/', name: 'welcome', component: WelcomeScreen },
  { path: '/projects', name: 'projects', component: ProjectShowcase },
  { path: '/select', name: 'select', component: CharacterSelect },
  { path: '/members/:id', name: 'portfolio', component: CharacterPortfolio },
  {
    path: '/members/:id/:section(experience|projects|certificates)/:index(\\d+)',
    name: 'detail',
    component: DetailPage,
  },
  // anything else goes home
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

// URL section ↔ the `kind` the detail page and the data use
export const SECTION_TO_KIND = { experience: 'experience', projects: 'project', certificates: 'certificate' }
export const KIND_TO_SECTION = { experience: 'experience', project: 'projects', certificate: 'certificates' }

const history = createWebHistory(import.meta.env.BASE_URL)

export const router = createRouter({
  history,
  routes,
  // scrolling is handled by the app (takeRestoreScroll below), because screens swap mid-transition
  scrollBehavior: () => false,
})

// ---- scroll position per history entry ------------------------------------------
// Back / forward (popstate) returns to where the page was left; a new navigation starts at the top.
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

const savedScroll = new Map()
let poppingHistory = false
let restoreTop = null

// history.listen fires only for back / forward (popstate), inside the router's own handler and
// before the navigation it starts has finished. (A plain window 'popstate' listener can run too
// late: the router may complete the navigation in the promise callbacks that run before it.)
history.listen(() => {
  poppingHistory = true
})

router.beforeEach((to, from) => {
  if (from.matched.length) savedScroll.set(from.fullPath, window.scrollY)
})

router.afterEach((to) => {
  restoreTop = poppingHistory ? (savedScroll.get(to.fullPath) ?? 0) : null
  poppingHistory = false
})

/** Where to scroll once the new screen is on the page: a saved position after back/forward, else null. */
export function takeRestoreScroll() {
  const top = restoreTop
  restoreTop = null
  return top
}
