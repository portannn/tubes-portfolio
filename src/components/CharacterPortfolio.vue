<script setup>
import P5Button from './ui/P5Button.vue'
import P5Modal from './ui/P5Modal.vue'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import CertificatePreview from './CertificatePreview.vue'
import EditActions from './edit/EditActions.vue'
import PortfolioEditor from './edit/PortfolioEditor.vue'
import { useEditMode } from '../composables/useEditMode'
import ProjectCard from './ProjectCard.vue'
import { ransomWords } from '../utils/ransom'

const props = defineProps({
  character: {
    type: Object,
    required: true,
  },
  allCharacters: {
    type: Array,
    required: true,
  },
  initialSection: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['backToSelect', 'switchCharacter', 'activeSectionChange', 'openDetail'])

// ---- hero ----------------------------------------------------------------------
const displayName = computed(() => props.character.fullName || props.character.name)

// Ransom-note name: letters grouped by word, two words to a line ("Triztan Fairuz" /
// "Portanio Herangga"); a line that does not fit still wraps between words.
const nameLines = computed(() => {
  const words = ransomWords(displayName.value)
  const lines = []
  for (let k = 0; k < words.length; k += 2) lines.push(words.slice(k, k + 2))
  return lines
})

// The letters have different widths, so the name is sized by measuring: as big as it can be
// (up to MAX_NAME_PX) while its longest line still fits the column. On a narrow screen the lines
// are allowed to wrap between words instead of shrinking below MIN_NAME_PX.
const MAX_NAME_PX = 49.6
const MIN_NAME_PX = 27
const heroInfoRef = ref(null)
const ransomRef = ref(null)

function fitName() {
  const box = ransomRef.value
  const column = heroInfoRef.value
  if (!box || !column) return
  const lines = box.querySelectorAll('.name-line')
  const available = column.clientWidth
  box.classList.remove('is-wrap')
  let size = MAX_NAME_PX
  // the gaps between tiles do not scale with the font, so shrink in a few steps until it fits
  for (let step = 0; step < 6; step++) {
    box.style.setProperty('--fit', size + 'px')
    const widest = Math.max(1, ...Array.from(lines, (line) => line.scrollWidth))
    if (widest <= available) return
    size = Math.floor(((size * available) / widest) * 100) / 100 - 0.2
    if (size < MIN_NAME_PX) break
  }
  if (size < MIN_NAME_PX) {
    size = MIN_NAME_PX
    box.classList.add('is-wrap')
  }
  box.style.setProperty('--fit', size + 'px')
}

let fitObserver = null

const initials = computed(() => props.character.name.slice(0, 2).toUpperCase())
const photoFailed = ref(false)
const { editing } = useEditMode()
const editorRef = ref(null)

// in edit mode the section stays, so a first project can be added
const hasProjects = computed(() => editing.value || Boolean(props.character.projects?.length))
const hasCertificates = computed(() => Boolean(props.character.certificates?.length))

const sectionNumbers = computed(() => {
  let n = 1
  const pad = (val) => String(val).padStart(2, '0')
  const nums = {
    experience: pad(n++),
    education: pad(n++),
  }
  if (hasProjects.value) nums.projects = pad(n++)
  nums.skills = pad(n++)
  if (hasCertificates.value) nums.certificates = pad(n++)
  nums.contact = pad(n++)
  return nums
})

const SKILL_KINDS = [
  { key: 'hard', title: 'Hard Skills', tag: 'p5-tag--solid' },
  { key: 'soft', title: 'Soft Skills', tag: '' },
]

// ---- contact form --------------------------------------------------------------
const form = reactive({
  name: '',
  email: '',
  message: '',
})
const sentOpen = ref(false) // the "message prepared" dialog
const sentName = ref('')
let observer = null

function scrollToSection(sectionId) {
  const el = document.getElementById(`section-${sectionId}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  emit('activeSectionChange', sectionId)
}

function submitMessage() {
  if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return
  sentName.value = form.name.trim()
  sentOpen.value = true
  form.name = ''
  form.email = ''
  form.message = ''
}

function setupObserver() {
  if (observer) observer.disconnect()
  const sectionIds = [
    'about',
    'experience',
    'education',
    'projects',
    'skills',
    'certificates',
    'contact',
  ]
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = entry.target.id.replace('section-', '')
          emit('activeSectionChange', id)
        }
      }
    },
    { rootMargin: '-32% 0px -52% 0px', threshold: 0.05 }
  )

  for (const id of sectionIds) {
    const el = document.getElementById(`section-${id}`)
    if (el) observer.observe(el)
  }
}

onMounted(async () => {
  await nextTick()
  fitName()
  // the lettering fonts come from Google Fonts: measure again once they are in
  document.fonts?.ready.then(fitName)
  fitObserver = new ResizeObserver(fitName)
  if (heroInfoRef.value) fitObserver.observe(heroInfoRef.value)
  setupObserver()
  if (props.initialSection) {
    setTimeout(() => scrollToSection(props.initialSection), 120)
  } else {
    emit('activeSectionChange', 'about')
  }
})

watch(
  () => props.character.id,
  async () => {
    sentOpen.value = false
    photoFailed.value = false
    window.scrollTo({ top: 0, behavior: 'smooth' })
    await nextTick()
    fitName()
    setupObserver()
    emit('activeSectionChange', 'about')
  }
)

watch(displayName, async () => {
  await nextTick()
  fitName()
})

// the projects section can appear or disappear while editing: watch the new set of sections
watch(hasProjects, async () => {
  await nextTick()
  setupObserver()
})

onUnmounted(() => {
  fitObserver?.disconnect()
  if (observer) observer.disconnect()
})

defineExpose({ scrollToSection })
</script>

<template>
  <div class="portfolio-page">
    <!-- Switcher bar below the fixed top navbar -->
    <div class="switcher-bar">
      <P5Button variant="ink" class="switch-back" @click="emit('backToSelect')">
        <svg viewBox="0 0 20 20" fill="none" class="switch-icon" aria-hidden="true">
          <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" stroke-width="2.4" />
        </svg>
        <span>Select Character</span>
      </P5Button>

      <div class="quick-roster" role="group" aria-label="Switch character">
        <P5Button
          v-for="item in allCharacters"
          :key="item.id"
          variant="ink"
          class="roster-chip"
          :class="{ 'is-current': item.id === character.id }"
          :aria-pressed="item.id === character.id"
          @click="emit('switchCharacter', item.id)"
        >
          {{ item.name }}
        </P5Button>
      </div>
    </div>

    <!-- ABOUT / HERO SECTION (keyed so the entrance replays when switching member) -->
    <section id="section-about" :key="character.id" class="section-block hero">
      <div class="hero-visual">
        <span class="hero-num" aria-hidden="true">{{ character.code }}</span>
        <div class="portrait">
          <img
            v-if="character.avatarUrl && !photoFailed"
            :src="character.avatarUrl"
            :alt="`Portrait of ${displayName}`"
            @error="photoFailed = true"
          />
          <div v-else class="portrait-fallback" role="img" :aria-label="`${character.name} initials`">
            <span>{{ initials }}</span>
          </div>
        </div>
        <p class="status">{{ character.about.status }}</p>
      </div>

      <div ref="heroInfoRef" class="hero-info">
        <h1 class="hero-name">
          <span class="sr-only">{{ displayName }}</span>
          <span ref="ransomRef" class="ransom" aria-hidden="true">
            <span v-for="(line, l) in nameLines" :key="l" class="name-line">
              <span v-for="(word, w) in line" :key="w" class="word">
                <span
                  v-for="letter in word"
                  :key="letter.i"
                  class="ltr rn"
                  :class="`rn--${letter.tone}`"
                  :style="letter.style"
                >
                  {{ letter.char }}
                </span>
              </span>
            </span>
          </span>
        </h1>

        <p class="hero-role">{{ character.role }}</p>
      </div>

      <div class="p5-panel hero-about">
        <P5Button v-if="editing" size="sm" class="add-btn" @click="editorRef.edit('about')">
          ✎ Edit profile
        </P5Button>
        <p class="hero-headline">{{ character.about.headline }}</p>
        <template v-if="character.about.paragraphs?.length">
          <p v-for="(paragraph, pIdx) in character.about.paragraphs" :key="pIdx" class="hero-bio">
            {{ paragraph }}
          </p>
        </template>
        <p v-else class="hero-bio">{{ character.about.bio }}</p>

        <dl class="about-details">
          <div class="about-detail">
            <dt>Location</dt>
            <dd>{{ character.about.location }}</dd>
          </div>
          <div class="about-detail">
            <dt>Primary Focus</dt>
            <dd>{{ character.about.focus }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- EXPERIENCE SECTION -->
    <section id="section-experience" class="section-block">
      <div class="p5-heading">
        <span class="p5-heading__num">{{ sectionNumbers.experience }}</span>
        <h2 class="p5-heading__title">Experience</h2>
      </div>
      <P5Button v-if="editing" class="add-btn" @click="editorRef.add('experience')">+ Add experience</P5Button>
      <div class="timeline-list">
        <article v-for="(exp, idx) in character.experience" :key="idx" class="p5-panel">
          <div class="timeline-header">
            <div>
              <h3 class="card-title">{{ exp.title }}</h3>
              <p class="org-name">{{ exp.organization }}</p>
            </div>
            <div class="timeline-badges">
              <span v-if="exp.type" class="p5-tag">{{ exp.type }}</span>
              <span class="p5-tag p5-tag--solid">{{ exp.period }}</span>
            </div>
          </div>
          <p class="card-desc">{{ exp.description }}</p>
          <div class="card-action-row">
            <P5Button
              class="view-details-btn"
              @click="emit('openDetail', { kind: 'experience', index: idx })"
            >
              <span>View Details</span>
              <span class="detail-arrow" aria-hidden="true">►</span>
            </P5Button>
          </div>
          <EditActions
            v-if="editing"
            :label="exp.title"
            @edit="editorRef.edit('experience', idx)"
            @remove="editorRef.remove('experience', idx)"
          />
        </article>
      </div>
    </section>

    <!-- EDUCATION SECTION -->
    <section id="section-education" class="section-block">
      <div class="p5-heading">
        <span class="p5-heading__num">{{ sectionNumbers.education }}</span>
        <h2 class="p5-heading__title">Education</h2>
      </div>
      <P5Button v-if="editing" class="add-btn" @click="editorRef.add('education')">+ Add education</P5Button>
      <div class="timeline-list">
        <article v-for="(edu, idx) in character.education" :key="idx" class="p5-panel">
          <div class="timeline-header">
            <div>
              <h3 class="card-title">{{ edu.degree }}</h3>
              <p class="org-name">{{ edu.institution }}</p>
            </div>
            <div class="timeline-badges">
              <span v-if="edu.type" class="p5-tag">{{ edu.type }}</span>
              <span class="p5-tag p5-tag--solid">{{ edu.period }}</span>
            </div>
          </div>
          <p class="card-desc">{{ edu.highlights }}</p>
          <EditActions
            v-if="editing"
            :label="edu.degree"
            @edit="editorRef.edit('education', idx)"
            @remove="editorRef.remove('education', idx)"
          />
        </article>
      </div>
    </section>

    <!-- PROJECTS SECTION -->
    <section v-if="hasProjects" id="section-projects" class="section-block">
      <div class="p5-heading">
        <span class="p5-heading__num">{{ sectionNumbers.projects }}</span>
        <h2 class="p5-heading__title">Projects</h2>
      </div>
      <P5Button v-if="editing" class="add-btn" @click="editorRef.add('projects')">+ Add project</P5Button>
      <div class="two-column">
        <div v-for="(project, idx) in character.projects" :key="project.id || project.title" class="project-cell">
          <ProjectCard :project="project" @open="emit('openDetail', { kind: 'project', index: idx })" />
          <EditActions
            v-if="editing"
            :label="project.title"
            @edit="editorRef.edit('projects', idx)"
            @remove="editorRef.remove('projects', idx)"
          />
        </div>
      </div>
    </section>

    <!-- SKILLS SECTION -->
    <section id="section-skills" class="section-block">
      <div class="p5-heading">
        <span class="p5-heading__num">{{ sectionNumbers.skills }}</span>
        <h2 class="p5-heading__title">Skills</h2>
      </div>
      <div v-if="character.skillGroups || editing" class="two-column">
        <div v-for="kind in SKILL_KINDS" :key="kind.key" class="p5-panel">
          <h3 class="skill-group-heading">{{ kind.title }}</h3>
          <div class="skill-category-list">
            <div v-for="(group, idx) in character.skillGroups?.[kind.key]" :key="group.category">
              <p class="skill-category-title">{{ group.category }}</p>
              <div class="skill-grid">
                <span v-for="item in group.items" :key="item" class="p5-tag" :class="kind.tag">
                  {{ item }}
                </span>
              </div>
              <EditActions
                v-if="editing"
                :label="group.category"
                @edit="editorRef.edit(`skills.${kind.key}`, idx)"
                @remove="editorRef.remove(`skills.${kind.key}`, idx)"
              />
            </div>
          </div>
          <P5Button v-if="editing" class="add-btn add-group" @click="editorRef.add(`skills.${kind.key}`)">
            + Add group
          </P5Button>
        </div>
      </div>

      <div v-else class="p5-panel skills-panel">
        <div v-for="skill in character.skills" :key="skill.name">
          <div class="skill-bar-header">
            <span class="skill-bar-name">{{ skill.name }}</span>
            <span class="skill-bar-pct">{{ skill.level }}%</span>
          </div>
          <div class="skill-bar-track" aria-hidden="true">
            <div class="skill-bar-fill" :style="{ width: `${skill.level}%` }"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- CERTIFICATES SECTION -->
    <section
      v-if="hasCertificates"
      id="section-certificates"
      class="section-block"
    >
      <div class="p5-heading">
        <span class="p5-heading__num">{{ sectionNumbers.certificates }}</span>
        <h2 class="p5-heading__title">Certificates</h2>
      </div>
      <div class="two-column">
        <article
          v-for="(cert, idx) in character.certificates"
          :key="cert.id || idx"
          class="p5-panel lift-card certificate-card"
        >
          <div class="cert-thumb-wrap">
            <CertificatePreview :certificate="cert" />
          </div>
          <h3 class="card-title">{{ cert.title }}</h3>
          <p class="cert-issuer">{{ cert.issuer }}</p>
          <p class="cert-year"><span class="p5-tag p5-tag--red">{{ cert.year }}</span></p>
          <P5Button
            class="view-details-btn cert-btn"
            @click="emit('openDetail', { kind: 'certificate', index: idx })"
          >
            View Details
          </P5Button>
        </article>
      </div>
    </section>

    <!-- CONTACT SECTION -->
    <section id="section-contact" class="section-block">
      <div class="p5-heading">
        <span class="p5-heading__num">{{ sectionNumbers.contact }}</span>
        <h2 class="p5-heading__title">Contact</h2>
      </div>
      <div class="contact-grid">
        <div class="p5-panel">
          <h3 class="contact-title">Let's work together</h3>
          <p class="card-desc">
            Reach out to {{ character.name }} for collaborations, team inquiries, or project
            discussions.
          </p>
          <P5Button v-if="editing" size="sm" class="add-btn" @click="editorRef.edit('contact')">
            ✎ Edit contact
          </P5Button>
          <div class="contact-links">
            <P5Button :href="`mailto:${character.contact.email}`" class="contact-link email">
              {{ character.contact.email }}
            </P5Button>
            <P5Button external :href="character.contact.github" class="contact-link">
              GitHub
            </P5Button>
            <P5Button external :href="character.contact.linkedin" class="contact-link">
              LinkedIn
            </P5Button>
          </div>
        </div>

        <form class="p5-panel contact-form" @submit.prevent="submitMessage">
          <div class="form-row">
            <label for="contact-name">Name</label>
            <input
              id="contact-name"
              v-model="form.name"
              type="text"
              placeholder="Your name"
              required
            />
          </div>
          <div class="form-row">
            <label for="contact-email">Email</label>
            <input
              id="contact-email"
              v-model="form.email"
              type="email"
              placeholder="you@example.com"
              required
            />
          </div>
          <div class="form-row">
            <label for="contact-msg">Message</label>
            <textarea
              id="contact-msg"
              v-model="form.message"
              rows="3"
              placeholder="Write a quick message..."
              required
            ></textarea>
          </div>
          <P5Button variant="ink" type="submit" class="submit-btn">Send Message</P5Button>
        </form>
      </div>
    </section>

    <PortfolioEditor ref="editorRef" :character="character" />

    <P5Modal v-model="sentOpen" title="Message prepared">
      <p>
        Thanks, {{ sentName }}! Your message for {{ character.name }} is ready.
      </p>
      <template #footer="{ close }">
        <P5Button @click="close">OK</P5Button>
      </template>
    </P5Modal>
  </div>
</template>

<style scoped>
.portfolio-page {
  position: relative;
  z-index: 10;
  font-family: var(--font-body);
  max-width: 1000px;
  margin: 0 auto;
  padding: 104px 24px 96px;
}

/* ---- switcher ------------------------------------------------------------ */
.switcher-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 52px;
}

.switch-icon {
  width: 16px;
  height: 16px;
}

.quick-roster {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.roster-chip {
  min-width: 76px;
}

.roster-chip.is-current {
  color: var(--red-on);
  background: var(--red);
  box-shadow: 4px 4px 0 var(--paper);
}

.section-block {
  scroll-margin-top: 96px;
  margin-bottom: 76px;
}

/* ---- edit mode ----------------------------------------------------------- */
.add-btn {
  margin-bottom: 18px;
}

.add-group {
  margin: 18px 0 0;
}

.project-cell {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.project-cell > :first-child {
  flex: 1;
}

/* ---- hero ---------------------------------------------------------------- */
.hero {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  grid-template-areas:
    'visual info'
    'visual about';
  grid-template-rows: auto 1fr;
  column-gap: 44px;
  row-gap: 28px;
}

.hero-visual {
  grid-area: visual;
  position: relative;
  align-self: start;
}

.hero-num {
  position: absolute;
  top: -34px;
  left: -14px;
  z-index: 2;
  padding: 0 14px;
  font-family: var(--font-p5);
  font-size: 3.6rem;
  line-height: 1.15;
  color: var(--red-on);
  background: var(--red);
  border: 3px solid var(--paper);
  box-shadow: 5px 5px 0 var(--ink);
  transform: skewX(-12deg) rotate(-6deg);
}

.portrait {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--ink);
  border: 5px solid var(--paper);
  box-shadow: 12px 12px 0 var(--red);
  transform: rotate(-2.5deg);
  animation: portraitIn 560ms var(--ease) backwards;
}

.portrait img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 20%;
}

.portrait-fallback {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  background-color: var(--red);
  background-image: radial-gradient(circle, rgba(15, 15, 15, 0.45) 2px, transparent 2.6px);
  background-size: 14px 14px;
}

.portrait-fallback span {
  font-family: var(--font-p5);
  font-size: 7rem;
  line-height: 1;
  color: var(--red-on);
  text-shadow: 7px 7px 0 var(--red-on-shadow);
  transform: rotate(-6deg);
}

.status {
  position: relative;
  width: fit-content;
  max-width: 100%;
  margin: -14px auto 0;
  padding: 5px 16px;
  font-family: var(--font-p5);
  font-size: 0.9rem;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  text-align: center;
  color: var(--ink);
  background: var(--paper);
  box-shadow: 4px 4px 0 var(--ink);
  transform: skewX(-10deg) rotate(-2deg);
}

.hero-info {
  grid-area: info;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
}

.ransom {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: var(--fit, 3.1rem); /* set by fitName() in the script */
  font-weight: 400;
  line-height: 1.05;
}

.name-line {
  display: flex;
  flex-wrap: nowrap;
  gap: 10px 18px;
}

/* too narrow even at the smallest size: let a line wrap between its words */
.is-wrap .name-line {
  flex-wrap: wrap;
}

.word {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* the tile itself is .rn in p5.css; here only the entrance */
.ltr {
  animation: letterDrop 520ms cubic-bezier(0.22, 1.4, 0.36, 1) backwards;
  animation-delay: calc(80ms + var(--i) * 30ms);
}

.hero-role {
  padding: 0.12em 0.8em 0.06em;
  font-family: var(--font-p5);
  font-size: clamp(1.05rem, 2.2vw, 1.5rem);
  line-height: 1.35;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ink);
  background: var(--paper);
  box-shadow: 6px 6px 0 var(--red);
  transform: skewX(-10deg) rotate(-1deg);
}

.hero-about {
  grid-area: about;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.hero-headline {
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--paper);
  border-left: 4px solid var(--red);
  padding-left: 12px;
}

.hero-bio {
  font-size: 0.9rem;
  line-height: 1.75;
  color: var(--paper-dim);
}

.about-details {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 4px;
}

.about-detail {
  padding: 8px 14px;
  background: var(--paper);
  color: var(--ink);
  clip-path: polygon(0 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
  padding-right: 22px;
}

.about-detail dt {
  font-family: var(--font-p5);
  font-size: 0.78rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--red-on-paper);
}

.about-detail dd {
  font-size: 0.84rem;
  font-weight: 700;
}

/* ---- cards --------------------------------------------------------------- */
.timeline-list {
  display: grid;
  gap: 28px;
}

.two-column {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 30px 26px;
}

.timeline-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}

.card-title {
  font-family: var(--font-p5);
  font-size: 1.35rem;
  font-weight: 400;
  line-height: 1.3;
  letter-spacing: 0.03em;
  color: var(--paper);
}

.org-name {
  margin-top: 2px;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--red-text);
}

.timeline-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.card-desc {
  font-size: 0.88rem;
  line-height: 1.7;
  color: var(--paper-dim);
}

.card-action-row {
  display: flex;
  margin-top: 18px;
}

.detail-arrow {
  font-size: 0.7rem;
  transition: transform 180ms var(--ease);
}

.view-details-btn:hover .detail-arrow {
  transform: translateX(4px);
}

.lift-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition:
    transform 220ms var(--ease),
    box-shadow 220ms var(--ease);
}

.lift-card:hover {
  transform: translate(-4px, -4px);
  box-shadow: 12px 12px 0 var(--red);
}

/* ---- skills -------------------------------------------------------------- */
.skill-group-heading {
  width: fit-content;
  margin-bottom: 20px;
  padding: 2px 14px 0;
  font-family: var(--font-p5);
  font-size: 1.15rem;
  font-weight: 400;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--red-on);
  background: var(--red);
  transform: skewX(-10deg);
}

.skill-category-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.skill-category-title {
  margin-bottom: 10px;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--red-text);
}

.skill-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.skills-panel {
  display: grid;
  gap: 20px;
}

.skill-bar-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 7px;
}

.skill-bar-name {
  font-size: 0.88rem;
  font-weight: 700;
}

.skill-bar-pct {
  font-family: var(--font-p5);
  letter-spacing: 0.05em;
  color: var(--red-text);
}

.skill-bar-track {
  height: 14px;
  padding: 2px;
  border: 2px solid var(--paper);
  transform: skewX(-18deg);
}

.skill-bar-fill {
  height: 100%;
  background: repeating-linear-gradient(-60deg, var(--red) 0 10px, var(--red-bright) 10px 14px);
}

/* ---- certificates -------------------------------------------------------- */
.certificate-card {
  align-items: center;
  text-align: center;
}

.cert-thumb-wrap {
  width: 100%;
  margin-bottom: 12px;
}

.cert-issuer {
  max-width: 340px;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--paper-dim);
}

.cert-year {
  margin-bottom: 8px;
}

.cert-btn {
  margin-top: auto;
}

/* ---- contact ------------------------------------------------------------- */
.contact-grid {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  align-items: start;
  gap: 30px 26px;
}

.contact-title {
  margin-bottom: 10px;
  font-family: var(--font-p5);
  font-size: 1.5rem;
  font-weight: 400;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.contact-links {
  display: flex;
  flex-wrap: wrap;
  gap: 16px 14px;
  margin-top: 22px;
}

/* an address stays as typed, and may wrap on narrow screens */
.contact-link.email {
  max-width: 100%;
  font-family: var(--font-sans);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  overflow-wrap: anywhere;
}

.contact-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-row label {
  font-family: var(--font-p5);
  font-size: 0.9rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.form-row input,
.form-row textarea {
  width: 100%;
  padding: 10px 13px;
  border: 2px solid var(--paper);
  border-radius: 0;
  background: var(--paper);
  font-size: 0.88rem;
  color: var(--ink);
  resize: vertical;
}

.form-row input::placeholder,
.form-row textarea::placeholder {
  color: #5c5c5c;
}

.form-row input:focus,
.form-row textarea:focus {
  outline: 3px solid var(--red);
  outline-offset: 2px;
}

.submit-btn {
  align-self: flex-start;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* ---- entrance (transform + opacity only) --------------------------------- */
@keyframes portraitIn {
  from {
    opacity: 0;
    transform: translateX(-50px) rotate(-10deg);
  }
}

@keyframes letterDrop {
  from {
    opacity: 0;
    transform: translateY(-46px) rotate(calc(var(--r) - 20deg)) scale(1.2);
  }
}

/* ---- responsive ---------------------------------------------------------- */
@media (max-width: 760px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'visual'
      'info'
      'about';
    grid-template-rows: auto;
  }

  .hero-visual {
    justify-self: center;
    width: min(260px, 78%);
  }

  .hero-info {
    align-items: center;
    text-align: center;
  }

  .ransom {
    align-items: center;
  }

  .name-line {
    justify-content: center;
  }

  .two-column,
  .contact-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .portfolio-page {
    padding: 88px 18px 80px;
  }

  /* all members on one row */
  .quick-roster {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    width: 100%;
  }

  .roster-chip {
    min-width: 0;
    padding-inline: 4px;
    font-size: 0.85rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .portrait,
  .ltr {
    animation: none;
  }

  .lift-card,
  .detail-arrow {
    transition: none;
  }

  .lift-card:hover {
    transform: none;
  }
}
</style>
