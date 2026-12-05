<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watchEffect } from 'vue'
import BgmPlayer from './components/BgmPlayer.vue'
import CharacterPortfolio from './components/CharacterPortfolio.vue'
import CharacterSelect from './components/CharacterSelect.vue'
import ComicPageTransition from './components/ComicPageTransition.vue'
import DataSourceBadge from './components/DataSourceBadge.vue'
import DetailPage from './components/DetailPage.vue'
import ElementalTransition from './components/ElementalTransition.vue'
import IntroVideoOverlay from './components/IntroVideoOverlay.vue'
import P5Background from './components/P5Background.vue'
import ProjectShowcase from './components/ProjectShowcase.vue'
import SfxToggle from './components/SfxToggle.vue'
import TopNavbar from './components/TopNavbar.vue'
import WelcomeScreen from './components/WelcomeScreen.vue'
import { installSfx, playSfx } from './composables/useSfx'
import ApiStatusScreen from './components/ApiStatusScreen.vue'
import { useCharacters } from './composables/useCharacters'
import { TEAM } from './data/team'

const viewMode = ref('welcome') // 'welcome' | 'select' | 'projects' | 'portfolio' | 'detail'
const showIntro = ref(true)
const selectedId = ref(null)
const selectPreviewId = ref(null)
const pendingSection = ref('')
const activeSection = ref('about')
const portfolioRef = ref(null)
const elementalRef = ref(null)
const comicTransRef = ref(null)
const skipScreenFade = ref(false)
const welcomeReading = ref(false) // the welcome screen's featured projects are in view
const returnScroll = ref(null) // where to scroll to after coming back from a project

// team data from the API (mockapi.io); the screens only render once it is ready
const { characters, status: dataStatus, findCharacter, load: loadCharacters } = useCharacters()
loadCharacters()

const detailState = reactive({
  kind: 'experience', // 'experience' | 'project' | 'certificate'
  index: 0,
  returnSection: 'experience',
  origin: 'portfolio', // 'portfolio' | 'welcome' | 'projects': where "back" leads
})

const selectedCharacter = computed(
  () => findCharacter(selectedId.value)
)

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
    const previewCharacter = findCharacter(selectPreviewId.value)
    return previewCharacter?.theme ?? null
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

function handleIntroDone() {
  if (!showIntro.value) return
  runComicTransition({ direction: 'forward' }, () => {
    showIntro.value = false
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  })
}

function enterSelectScreen() {
  if (showIntro.value) return
  playSfx('start')
  runComicTransition({ direction: 'forward' }, () => {
    pendingSection.value = ''
    returnScroll.value = null
    welcomeReading.value = false
    viewMode.value = 'select'
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  })
}

function handleNavbarNavigate(sectionId) {
  playSfx('tab')
  if (viewMode.value === 'welcome') {
    pendingSection.value = sectionId
    viewMode.value = 'select'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }

  if (viewMode.value === 'portfolio') {
    portfolioRef.value?.scrollToSection(sectionId)
  }
}

function handleSelectCharacter(characterId) {
  playSfx('confirm')
  runComicTransition({ direction: 'forward' }, () => {
    selectedId.value = characterId
    viewMode.value = 'portfolio'
    if (!pendingSection.value) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
  })
}

function handleSwitchCharacter(characterId) {
  playSfx('tab')
  pendingSection.value = ''
  selectedId.value = characterId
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

function handleOpenDetail({ kind, index }) {
  runElementalTransition(selectedId.value, () => {
    detailState.kind = kind
    detailState.index = index
    detailState.returnSection =
      kind === 'experience' ? 'experience' : kind === 'project' ? 'projects' : 'certificates'
    detailState.origin = 'portfolio'
    viewMode.value = 'detail'
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
}

// a project opened from the featured carousel or from the All Projects screen
function handleOpenTeamProject({ ownerId, index }) {
  returnScroll.value = window.scrollY
  const origin = viewMode.value === 'projects' ? 'projects' : 'welcome'
  runElementalTransition(ownerId, () => {
    detailState.origin = origin
    selectedId.value = ownerId
    detailState.kind = 'project'
    detailState.index = index
    viewMode.value = 'detail'
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
}

// the member link next to a team project
function handleOpenProjectOwner(characterId) {
  pendingSection.value = ''
  returnScroll.value = null
  handleSelectCharacter(characterId)
}

function showAllProjects() {
  playSfx('confirm')
  returnScroll.value = null
  viewMode.value = 'projects'
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function handleNavigateDetailItem(newIndex) {
  runElementalTransition(selectedId.value, () => {
    detailState.index = newIndex
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
}

function handleBackFromDetail() {
  const charId = selectedId.value
  runElementalTransition(charId, () => {
    if (detailState.origin !== 'portfolio') {
      selectedId.value = null
      viewMode.value = detailState.origin
      return
    }
    pendingSection.value = detailState.returnSection
    viewMode.value = 'portfolio'
  })
}

function backToWelcome() {
  playSfx('back')
  runComicTransition({ direction: 'reverse' }, () => {
    pendingSection.value = ''
    selectedId.value = null
    returnScroll.value = null
    viewMode.value = 'welcome'
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  })
}

function backToSelect() {
  playSfx('back')
  runComicTransition({ direction: 'reverse' }, () => {
    pendingSection.value = ''
    viewMode.value = 'select'
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  })
}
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
    />

    <TopNavbar
      v-if="viewMode === 'portfolio'"
      :active-section="activeSection"
      :has-projects="Boolean(selectedCharacter?.projects?.length)"
      :has-certificates="Boolean(selectedCharacter?.certificates?.length)"
      @navigate="handleNavbarNavigate"
    />

    <main class="main-stage">
      <!-- loading / error / empty state of the team data -->
      <ApiStatusScreen v-if="dataStatus !== 'ready'" />

      <Transition
        v-else
        :name="skipScreenFade ? '' : 'screen-fade'"
        :css="!skipScreenFade"
        :mode="skipScreenFade ? undefined : 'out-in'"
      >
        <WelcomeScreen
          v-if="viewMode === 'welcome'"
          key="welcome"
          :restore-scroll="returnScroll"
          @enter="enterSelectScreen"
          @open-project="handleOpenTeamProject"
          @show-all="showAllProjects"
          @reading="(value) => (welcomeReading = value)"
        />

        <ProjectShowcase
          v-else-if="viewMode === 'projects'"
          key="projects"
          :restore-scroll="returnScroll"
          @back="backToWelcome"
          @open-project="handleOpenTeamProject"
          @open-member="handleOpenProjectOwner"
        />

        <CharacterSelect
          v-else-if="viewMode === 'select'"
          key="select"
          :characters="characters"
          :pending-section="pendingSection"
          @select="handleSelectCharacter"
          @back="backToWelcome"
          @preview="(id) => (selectPreviewId = id)"
        />

        <CharacterPortfolio
          v-else-if="viewMode === 'portfolio' && selectedCharacter"
          ref="portfolioRef"
          key="portfolio"
          :character="selectedCharacter"
          :all-characters="characters"
          :initial-section="pendingSection"
          @back-to-select="backToSelect"
          @switch-character="handleSwitchCharacter"
          @active-section-change="(sec) => (activeSection = sec)"
          @open-detail="handleOpenDetail"
        />

        <DetailPage
          v-else-if="viewMode === 'detail' && selectedCharacter"
          :key="`detail-${detailState.kind}-${detailState.index}`"
          :character="selectedCharacter"
          :kind="detailState.kind"
          :index="detailState.index"
          :back-label="
            { welcome: 'Back to welcome', projects: 'Back to all projects' }[detailState.origin]
          "
          @back="handleBackFromDetail"
          @navigate-item="handleNavigateDetailItem"
        />
      </Transition>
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
