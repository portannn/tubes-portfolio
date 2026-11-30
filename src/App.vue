<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watchEffect } from 'vue'
import BgmPlayer from './components/BgmPlayer.vue'
import CharacterPortfolio from './components/CharacterPortfolio.vue'
import CharacterSelect from './components/CharacterSelect.vue'
import DetailPage from './components/DetailPage.vue'
import P5Background from './components/P5Background.vue'
import ProjectShowcase from './components/ProjectShowcase.vue'
import SfxToggle from './components/SfxToggle.vue'
import TopNavbar from './components/TopNavbar.vue'
import WelcomeScreen from './components/WelcomeScreen.vue'
import { installSfx, playSfx } from './composables/useSfx'
import { CHARACTERS } from './data/characters'
import { TEAM } from './data/team'

const viewMode = ref('welcome') // 'welcome' | 'select' | 'projects' | 'portfolio' | 'detail'
const selectedId = ref(null)
const pendingSection = ref('')
const activeSection = ref('about')
const portfolioRef = ref(null)
const welcomeReading = ref(false) // the welcome screen's featured projects are in view
const returnScroll = ref(null) // where to scroll to after coming back from a project

const detailState = reactive({
  kind: 'experience', // 'experience' | 'project' | 'certificate'
  index: 0,
  returnSection: 'experience',
  origin: 'portfolio', // 'portfolio' | 'welcome' | 'projects': where "back" leads
})

const selectedCharacter = computed(
  () => CHARACTERS.find((item) => item.id === selectedId.value) ?? null
)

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
onUnmounted(() => removeSfx?.())

function enterSelectScreen() {
  playSfx('start')
  pendingSection.value = ''
  returnScroll.value = null
  welcomeReading.value = false
  viewMode.value = 'select'
  window.scrollTo({ top: 0, behavior: 'smooth' })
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
  selectedId.value = characterId
  viewMode.value = 'portfolio'
  if (!pendingSection.value) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function handleSwitchCharacter(characterId) {
  playSfx('tab')
  pendingSection.value = ''
  selectedId.value = characterId
}

function handleOpenDetail({ kind, index }) {
  playSfx('confirm')
  detailState.kind = kind
  detailState.index = index
  detailState.returnSection =
    kind === 'experience' ? 'experience' : kind === 'project' ? 'projects' : 'certificates'
  detailState.origin = 'portfolio'
  viewMode.value = 'detail'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// a project opened from the featured carousel or from the All Projects screen
function handleOpenTeamProject({ ownerId, index }) {
  playSfx('confirm')
  returnScroll.value = window.scrollY
  detailState.origin = viewMode.value === 'projects' ? 'projects' : 'welcome'
  selectedId.value = ownerId
  detailState.kind = 'project'
  detailState.index = index
  viewMode.value = 'detail'
  window.scrollTo({ top: 0, behavior: 'smooth' })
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
  playSfx('tab')
  detailState.index = newIndex
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function handleBackFromDetail() {
  playSfx('back')
  if (detailState.origin !== 'portfolio') {
    selectedId.value = null
    viewMode.value = detailState.origin
    return
  }
  pendingSection.value = detailState.returnSection
  viewMode.value = 'portfolio'
}

function backToWelcome() {
  playSfx('back')
  pendingSection.value = ''
  selectedId.value = null
  returnScroll.value = null
  viewMode.value = 'welcome'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function backToSelect() {
  playSfx('back')
  pendingSection.value = ''
  viewMode.value = 'select'
  window.scrollTo({ top: 0, behavior: 'smooth' })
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
      :has-certificates="Boolean(selectedCharacter?.certificates?.length)"
      @navigate="handleNavbarNavigate"
    />

    <main class="main-stage">
      <Transition name="screen-fade" mode="out-in">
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
          :characters="CHARACTERS"
          :pending-section="pendingSection"
          @select="handleSelectCharacter"
          @back="backToWelcome"
        />

        <CharacterPortfolio
          v-else-if="viewMode === 'portfolio' && selectedCharacter"
          ref="portfolioRef"
          key="portfolio"
          :character="selectedCharacter"
          :all-characters="CHARACTERS"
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

    <Transition name="p5-bg">
      <BgmPlayer v-if="['welcome', 'select', 'projects'].includes(viewMode)" />
    </Transition>

    <SfxToggle />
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
