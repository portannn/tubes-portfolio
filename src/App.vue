<script setup>
import { computed, onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ApiStatusScreen from './components/ApiStatusScreen.vue'
import BgmPlayer from './components/BgmPlayer.vue'
import ComicPageTransition from './components/ComicPageTransition.vue'
import DataSourceBadge from './components/DataSourceBadge.vue'
import ElementalTransition from './components/ElementalTransition.vue'
import IntroVideoOverlay from './components/IntroVideoOverlay.vue'
import P5Background from './components/P5Background.vue'
import P5Footer from './components/ui/P5Footer.vue'
import SfxToggle from './components/SfxToggle.vue'
import TopNavbar from './components/TopNavbar.vue'
import { useCharacters } from './composables/useCharacters'
import { installSfx, playSfx } from './composables/useSfx'
import { TEAM } from './data/team'
import { KIND_TO_SECTION, SECTION_TO_KIND, takeRestoreScroll } from './router'

/**
 * The shell around every screen. Which screen shows is decided by the route (src/router);
 * this component wires each screen's props and events, and plays the comic / elemental
 * transition before every navigation it starts.
 */
const route = useRoute()
const router = useRouter()

// the intro plays when the visitor arrives on the home page, not on a link to a deeper page
const showIntro = ref(typeof window === 'undefined' || window.location.pathname === '/')
const selectPreviewId = ref(null)
const activeSection = ref('about')
const viewRef = ref(null)
const elementalRef = ref(null)
const comicTransRef = ref(null)
const skipScreenFade = ref(false)
const welcomeReading = ref(false) // the welcome screen's featured projects are in view

// team data from the API (mockapi.io); the screens only render once it is ready
const { characters, status: dataStatus, findCharacter, load: loadCharacters } = useCharacters()
loadCharacters()

// ---- state read from the route -------------------------------------------------
const viewMode = computed(() => route.name ?? null) // welcome | projects | select | portfolio | detail

const selectedId = computed(() =>
  viewMode.value === 'portfolio' || viewMode.value === 'detail' ? String(route.params.id) : null
)
const selectedCharacter = computed(() => (selectedId.value ? findCharacter(selectedId.value) : null))

const detail = computed(() => {
  if (viewMode.value !== 'detail') return null
  const kind = SECTION_TO_KIND[route.params.section]
  const index = Number(route.params.index)
  const from = ['welcome', 'projects'].includes(route.query.from) ? route.query.from : 'portfolio'
  return { kind, index, from }
})

const detailItem = computed(() => {
  if (!detail.value || !selectedCharacter.value) return null
  const list = {
    experience: selectedCharacter.value.experience,
    project: selectedCharacter.value.projects,
    certificate: selectedCharacter.value.certificates,
  }[detail.value.kind]
  return list?.[detail.value.index] ?? null
})

// a link to a member or an item that does not exist: go to the nearest page that does
watchEffect(() => {
  if (dataStatus.value !== 'ready' || !selectedId.value) return
  if (!selectedCharacter.value) {
    router.replace({ name: 'select' })
  } else if (viewMode.value === 'detail' && !detailItem.value) {
    router.replace({ name: 'portfolio', params: { id: selectedId.value } })
  }
})

// ---- theme, scroll lock and title ----------------------------------------------
const THEME_VAR_MAP = {
  accent: '--red',
  deep: '--red-deep',
  bright: '--red-bright',
  text: '--red-text',
  onAccent: '--red-on',
  onAccentShadow: '--red-on-shadow',
  onPaper: '--red-on-paper',
  titleShadow: '--red-title-shadow',
  rgb: '--red-rgb',
  hatch: '--red-hatch',
}

const activeCharacterTheme = computed(() => {
  if ((viewMode.value === 'portfolio' || viewMode.value === 'detail') && selectedCharacter.value) {
    return selectedCharacter.value.theme ?? null
  }
  if (viewMode.value === 'select' && selectPreviewId.value) {
    return findCharacter(selectPreviewId.value)?.theme ?? null
  }
  return null
})

function syncThemeVariables(theme) {
  const root = document.documentElement
  for (const [key, cssVar] of Object.entries(THEME_VAR_MAP)) {
    if (theme?.[key]) {
      root.style.setProperty(cssVar, theme[key])
    } else {
      root.style.removeProperty(cssVar)
    }
  }
}

watchEffect(() => {
  syncThemeVariables(activeCharacterTheme.value)
})

watchEffect(() => {
  const locked = showIntro.value || viewMode.value === 'select'
  if (locked) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }
  document.documentElement.classList.toggle('no-scroll-select', locked)
})

watchEffect(() => {
  if (viewMode.value === 'welcome') {
    document.title = `${TEAM.name} — Portfolio`
  } else if (viewMode.value === 'select') {
    document.title = 'Portfolio — Select Your Character'
  } else if (viewMode.value === 'projects') {
    document.title = 'Portfolio — All Projects'
  } else if (viewMode.value === 'detail' && selectedCharacter.value) {
    const displayName = selectedCharacter.value.fullName || selectedCharacter.value.name
    document.title = `${displayName} — Details`
  } else if (selectedCharacter.value) {
    const displayName = selectedCharacter.value.fullName || selectedCharacter.value.name
    document.title = `${displayName} — Portfolio`
  }
})

let removeSfx = null
onMounted(() => {
  removeSfx = installSfx()
})
onUnmounted(() => {
  removeSfx?.()
  syncThemeVariables(null)
  document.documentElement.classList.remove('no-scroll-select')
})

// ---- transitions -----------------------------------------------------------------
let transitionSeq = 0

function runComicTransition(options, onSwap) {
  const token = ++transitionSeq
  if (!comicTransRef.value) {
    onSwap()
    return
  }

  skipScreenFade.value = true
  comicTransRef.value.play(
    options,
    () => {
      if (token !== transitionSeq) return
      onSwap()
    },
    () => {
      if (token === transitionSeq) {
        skipScreenFade.value = false
      }
    }
  )
}

function runElementalTransition(characterId, onSwap) {
  const char = findCharacter(characterId) ?? selectedCharacter.value
  const element = char?.element || 'black-fire'
  const token = ++transitionSeq

  playSfx(`element-${element}`)

  if (!elementalRef.value) {
    onSwap()
    return
  }

  skipScreenFade.value = true
  elementalRef.value.play(
    element,
    () => {
      if (token !== transitionSeq) return
      onSwap()
    },
    () => {
      if (token === transitionSeq) {
        skipScreenFade.value = false
      }
    }
  )
}

const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })

/** Navigate to `location`, then start the new screen at the top. */
function go(location, { replace = false } = {}) {
  return (replace ? router.replace(location) : router.push(location)).then(toTop)
}

// back / forward: the screen comes back at the position it was left
function onViewMounted() {
  const top = takeRestoreScroll()
  if (top !== null) window.scrollTo({ top, left: 0, behavior: 'instant' })
}

// ---- actions from the screens -----------------------------------------------------
function handleIntroDone() {
  if (!showIntro.value) return
  runComicTransition({ direction: 'forward' }, () => {
    showIntro.value = false
    toTop()
  })
}

function enterSelectScreen() {
  if (showIntro.value) return
  playSfx('start')
  welcomeReading.value = false
  runComicTransition({ direction: 'forward' }, () => go({ name: 'select' }))
}

function handleNavbarNavigate(sectionId) {
  playSfx('tab')
  if (viewMode.value === 'portfolio') {
    viewRef.value?.scrollToSection(sectionId)
  }
}

function handleSelectCharacter(characterId) {
  playSfx('confirm')
  runComicTransition({ direction: 'forward' }, () =>
    go({ name: 'portfolio', params: { id: characterId } })
  )
}

function handleSwitchCharacter(characterId) {
  playSfx('tab')
  router.push({ name: 'portfolio', params: { id: characterId } })
}

function handleOpenDetail({ kind, index }) {
  const id = selectedId.value
  runElementalTransition(id, () =>
    go({ name: 'detail', params: { id, section: KIND_TO_SECTION[kind], index } })
  )
}

// a project opened from the featured carousel or from the All Projects screen
function handleOpenTeamProject({ ownerId, index }) {
  const from = viewMode.value === 'projects' ? 'projects' : 'welcome'
  runElementalTransition(ownerId, () =>
    go({ name: 'detail', params: { id: ownerId, section: 'projects', index }, query: { from } })
  )
}

// the member link next to a team project
function handleOpenProjectOwner(characterId) {
  handleSelectCharacter(characterId)
}

function showAllProjects() {
  playSfx('confirm')
  go({ name: 'projects' })
}

// previous / next item inside the detail page: replaces the entry, so "back" still leads out
function handleNavigateDetailItem(newIndex) {
  const id = selectedId.value
  runElementalTransition(id, () =>
    go(
      {
        name: 'detail',
        params: { id, section: route.params.section, index: newIndex },
        query: route.query,
      },
      { replace: true }
    )
  )
}

function handleBackFromDetail() {
  const { from, kind } = detail.value
  runElementalTransition(selectedId.value, () => {
    // came from a page of this site: step back in history (scroll position comes back too)
    if (window.history.state?.back) {
      router.back()
      return
    }
    // opened from a shared link: go to the page it belongs to
    if (from === 'welcome') go({ name: 'welcome' })
    else if (from === 'projects') go({ name: 'projects' })
    else go({ name: 'portfolio', params: { id: selectedId.value }, query: { section: KIND_TO_SECTION[kind] } })
  })
}

function backToWelcome() {
  playSfx('back')
  runComicTransition({ direction: 'reverse' }, () => go({ name: 'welcome' }))
}

// ---- footer -----------------------------------------------------------------------
const footerLinks = computed(() =>
  [
    { key: 'welcome', label: 'Home' },
    { key: 'projects', label: 'All projects' },
    { key: 'select', label: 'The team' },
  ].filter((link) => link.key !== viewMode.value)
)
const showFooter = computed(
  () => dataStatus.value === 'ready' && !showIntro.value && viewMode.value !== 'select'
)

function handleFooterNavigate(key) {
  if (key === 'welcome') backToWelcome()
  else if (key === 'projects') showAllProjects()
  else if (key === 'select') enterSelectScreen()
}

function scrollToTop() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, left: 0, behavior: calm ? 'instant' : 'smooth' })
}

function backToSelect() {
  playSfx('back')
  runComicTransition({ direction: 'reverse' }, () => go({ name: 'select' }))
}

// ---- props and events for the screen of the current route --------------------------
const viewKey = computed(() => {
  // one portfolio instance while switching members (it scrolls itself to the top)
  if (viewMode.value === 'portfolio') return 'portfolio'
  if (viewMode.value === 'detail') return route.path
  return viewMode.value
})

// the portfolio / detail screens need their member (and item) before they can render
const viewReady = computed(() => {
  if (viewMode.value === 'portfolio') return Boolean(selectedCharacter.value)
  if (viewMode.value === 'detail') return Boolean(detailItem.value)
  return true
})

const viewProps = computed(() => {
  switch (viewMode.value) {
    case 'welcome':
      return { ready: !showIntro.value }
    case 'select':
      return { characters: characters.value, pendingSection: '' }
    case 'portfolio':
      return {
        character: selectedCharacter.value,
        allCharacters: characters.value,
        initialSection: typeof route.query.section === 'string' ? route.query.section : '',
      }
    case 'detail':
      return {
        character: selectedCharacter.value,
        kind: detail.value.kind,
        index: detail.value.index,
        backLabel: { welcome: 'Back to welcome', projects: 'Back to all projects' }[detail.value.from] ?? '',
      }
    default:
      return {}
  }
})

const viewEvents = computed(() => {
  switch (viewMode.value) {
    case 'welcome':
      return {
        enter: enterSelectScreen,
        openProject: handleOpenTeamProject,
        showAll: showAllProjects,
        reading: (value) => (welcomeReading.value = value),
      }
    case 'projects':
      return { back: backToWelcome, openProject: handleOpenTeamProject, openMember: handleOpenProjectOwner }
    case 'select':
      return { select: handleSelectCharacter, back: backToWelcome, preview: (id) => (selectPreviewId.value = id) }
    case 'portfolio':
      return {
        backToSelect,
        switchCharacter: handleSwitchCharacter,
        activeSectionChange: (sec) => (activeSection.value = sec),
        openDetail: handleOpenDetail,
      }
    case 'detail':
      return { back: handleBackFromDetail, navigateItem: handleNavigateDetailItem }
    default:
      return {}
  }
})
</script>

<template>
  <div class="app-shell">
    <!-- Persona 5 backdrop shared by every screen -->
    <P5Background
      :thin="viewMode === 'select'"
      :page="
        viewMode === 'portfolio' ||
        viewMode === 'detail' ||
        viewMode === 'projects' ||
        (viewMode === 'welcome' && welcomeReading)
      "
      :night="viewMode === 'welcome' && !welcomeReading"
    />

    <TopNavbar
      v-if="viewMode === 'portfolio' && dataStatus === 'ready'"
      :active-section="activeSection"
      :has-projects="Boolean(selectedCharacter?.projects?.length)"
      :has-certificates="Boolean(selectedCharacter?.certificates?.length)"
      @navigate="handleNavbarNavigate"
    />

    <main class="main-stage">
      <!-- loading / error / empty state of the team data -->
      <ApiStatusScreen v-if="dataStatus !== 'ready'" />

      <RouterView v-else v-slot="{ Component }">
        <Transition
          :name="skipScreenFade ? '' : 'screen-fade'"
          :css="!skipScreenFade"
          :mode="skipScreenFade ? undefined : 'out-in'"
        >
          <component
            :is="Component"
            v-if="Component && viewReady"
            ref="viewRef"
            :key="viewKey"
            v-bind="viewProps"
            v-on="viewEvents"
            @vue:mounted="onViewMounted"
          />
        </Transition>
      </RouterView>

      <P5Footer
        v-if="showFooter"
        :team-name="TEAM.name"
        tagline="Handle with care."
        :links="footerLinks"
        @navigate="handleFooterNavigate"
        @top="scrollToTop"
      />
    </main>

    <!-- Permanently mounted so BGM loops continuously from Intro across every page; button hidden only during Intro -->
    <BgmPlayer :show-ui="!showIntro" />

    <SfxToggle />

    <DataSourceBadge />

    <ElementalTransition ref="elementalRef" />

    <IntroVideoOverlay v-if="showIntro" src="/intro.mp4" @done="handleIntroDone" />

    <ComicPageTransition ref="comicTransRef" />
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  min-height: 100vh;
}

.main-stage {
  position: relative;
  z-index: 1;
}

.p5-bg-enter-active,
.p5-bg-leave-active {
  transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.p5-bg-enter-from,
.p5-bg-leave-to {
  opacity: 0;
}
</style>
