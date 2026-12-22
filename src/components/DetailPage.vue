<script setup>
import P5Button from './ui/P5Button.vue'
import { computed, onMounted, onUnmounted } from 'vue'
import CertificatePreview from './CertificatePreview.vue'
import ScreenshotFrame from './ScreenshotFrame.vue'
import { getProjectVisuals } from '../data/featuredProjects'

const props = defineProps({
  character: {
    type: Object,
    required: true,
  },
  kind: {
    type: String,
    required: true, // 'experience' | 'project' | 'certificate'
  },
  index: {
    type: Number,
    required: true,
  },
  // text of the back button; defaults to "Back to <member>"
  backLabel: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['back', 'navigateItem'])

const itemsList = computed(() => {
  if (props.kind === 'experience') return props.character.experience || []
  if (props.kind === 'project') return props.character.projects || []
  if (props.kind === 'certificate') return props.character.certificates || []
  return []
})

const item = computed(() => itemsList.value[props.index] || null)

const kindLabel = computed(() => {
  if (props.kind === 'experience') return 'Experience Detail'
  if (props.kind === 'project') return 'Project Detail'
  return 'Certificate Detail'
})

const itemTitle = computed(() => {
  if (!item.value) return ''
  return item.value.title || ''
})

const itemSubtitle = computed(() => {
  if (!item.value) return ''
  if (props.kind === 'experience') return item.value.organization
  if (props.kind === 'project') return item.value.category
  return item.value.issuer
})

const itemBadges = computed(() => {
  if (!item.value) return []
  const list = []
  if (props.kind === 'experience') {
    if (item.value.type) list.push(item.value.type)
    if (item.value.period) list.push(item.value.period)
  } else if (props.kind === 'project') {
    if (item.value.role) list.push(item.value.role)
    if (item.value.period) list.push(item.value.period)
  } else if (props.kind === 'certificate') {
    if (item.value.year) list.push(`Issued ${item.value.year}`)
    if (item.value.competenceField) list.push(item.value.competenceField)
  }
  return list
})

const detailSections = computed(() => {
  if (!item.value) return []
  if (item.value.details?.length) return item.value.details
  return [
    {
      heading: 'Overview',
      paragraphs: [item.value.description || 'Details coming soon.'],
    },
  ]
})

const tags = computed(() => {
  if (!item.value) return []
  if (props.kind === 'experience') return item.value.tools || []
  if (props.kind === 'project') return item.value.tech || []
  return []
})

const projectVisuals = computed(() =>
  props.kind === 'project' ? getProjectVisuals(item.value) : null
)

const hasPrev = computed(() => props.index > 0)
const hasNext = computed(() => props.index < itemsList.value.length - 1)
const prevItem = computed(() => (hasPrev.value ? itemsList.value[props.index - 1] : null))
const nextItem = computed(() => (hasNext.value ? itemsList.value[props.index + 1] : null))

function slugify(text, idx) {
  return `detail-sec-${idx}-${text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
}

function scrollToDetailSection(id) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    emit('back')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <article v-if="item" class="detail-page">
    <!-- Top action bar -->
    <div class="detail-topbar">
      <P5Button variant="ink" class="back-btn" @click="emit('back')">
        <svg viewBox="0 0 20 20" fill="none" class="btn-icon" aria-hidden="true">
          <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" stroke-width="2.4" />
        </svg>
        <span>{{ backLabel || `Back to ${character.fullName || character.name}` }}</span>
      </P5Button>

      <div class="kind-pill">{{ kindLabel }}</div>
    </div>

    <!-- Hero header card -->
    <header class="p5-panel detail-hero">
      <div class="hero-badges">
        <span v-for="badge in itemBadges" :key="badge" class="p5-tag p5-tag--red">
          {{ badge }}
        </span>
      </div>

      <h1 class="detail-title">{{ itemTitle }}</h1>
      <p class="detail-subtitle">{{ itemSubtitle }}</p>

      <div v-if="tags.length" class="hero-tags">
        <span v-for="tag in tags" :key="tag" class="p5-tag">{{ tag }}</span>
      </div>

      <!-- Certificate preview & credential grid inside hero -->
      <div v-if="kind === 'certificate'" class="certificate-hero-layout">
        <div class="certificate-visual-box">
          <CertificatePreview :certificate="item" expanded />
          <div v-if="item.imageUrl || item.pdfUrl" class="certificate-actions">
            <P5Button
              v-if="item.imageUrl"
              variant="ink"
              external
              :href="item.imageUrl"
              class="cert-file-btn"
            >
              View Full Image
            </P5Button>
            <P5Button v-if="item.pdfUrl" external :href="item.pdfUrl" class="cert-file-btn">
              Open Official PDF
            </P5Button>
          </div>
        </div>
        <div class="certificate-meta-grid">
          <div v-if="item.recipient" class="cred-item">
            <span class="cred-label">Recipient</span>
            <span class="cred-value">{{ item.recipient }}</span>
          </div>
          <div v-if="item.credentialNo" class="cred-item">
            <span class="cred-label">Certificate No.</span>
            <span class="cred-value">{{ item.credentialNo }}</span>
          </div>
          <div v-if="item.registrationNo" class="cred-item">
            <span class="cred-label">Registration No.</span>
            <span class="cred-value">{{ item.registrationNo }}</span>
          </div>
          <div v-if="item.qualification" class="cred-item">
            <span class="cred-label">Qualification</span>
            <span class="cred-value">{{ item.qualification }}</span>
          </div>
          <div v-if="item.hostInstitution" class="cred-item">
            <span class="cred-label">Host Institution</span>
            <span class="cred-value">{{ item.hostInstitution }}</span>
          </div>
          <div v-if="item.duration" class="cred-item">
            <span class="cred-label">Duration</span>
            <span class="cred-value">{{ item.duration }}</span>
          </div>
          <div v-if="item.validity" class="cred-item">
            <span class="cred-label">Validity</span>
            <span class="cred-value">{{ item.validity }}</span>
          </div>
        </div>
      </div>
    </header>

    <!-- Project screenshot showcase (shown whenever the project has images) -->
    <section
      v-if="projectVisuals"
      class="p5-panel detail-visuals"
      aria-labelledby="detail-visuals-heading"
    >
      <div class="visuals-head">
        <div class="p5-heading visuals-heading">
          <h2 id="detail-visuals-heading" class="p5-heading__title sec-heading">
            Project Preview
          </h2>
        </div>
        <span class="p5-tag p5-tag--red">
          {{ projectVisuals.screenshots.length }}
          {{ projectVisuals.screenshots.length === 1 ? 'Screen' : 'Screens' }}
        </span>
      </div>

      <ScreenshotFrame
        :title="itemTitle"
        :platform="projectVisuals.platform"
        :screenshots="projectVisuals.screenshots"
      />
    </section>

    <!-- Quick jump pills when multiple sections exist -->
    <nav
      v-if="detailSections.length > 1"
      class="section-jump-bar"
      aria-label="Detail sections"
    >
      <P5Button
        v-for="(sec, idx) in detailSections"
        :key="sec.heading"
        variant="ink"
        class="jump-pill"
        @click="scrollToDetailSection(slugify(sec.heading, idx))"
      >
        <span class="jump-num">{{ String(idx + 1).padStart(2, '0') }}</span>
        <span>{{ sec.heading }}</span>
      </P5Button>
    </nav>

    <!-- Full-page detailed sections -->
    <div class="detail-sections">
      <section
        v-for="(sec, idx) in detailSections"
        :id="slugify(sec.heading, idx)"
        :key="sec.heading"
        class="p5-panel detail-section-card"
      >
        <div class="p5-heading sec-header">
          <span class="p5-heading__num">{{ String(idx + 1).padStart(2, '0') }}</span>
          <h2 class="p5-heading__title sec-heading">{{ sec.heading }}</h2>
        </div>

        <div class="sec-body">
          <p v-for="(paragraph, pIdx) in sec.paragraphs" :key="pIdx" class="sec-paragraph">
            {{ paragraph }}
          </p>
        </div>
      </section>
    </div>

    <!-- Prev / Next switcher within same category -->
    <footer class="detail-footer-nav">
      <button
        v-if="hasPrev"
        type="button"
        class="pager-btn prev"
        @click="emit('navigateItem', index - 1)"
      >
        <span class="pager-dir">← Previous</span>
        <span class="pager-title">{{ prevItem.title }}</span>
      </button>
      <div v-else></div>

      <button
        v-if="hasNext"
        type="button"
        class="pager-btn next"
        @click="emit('navigateItem', index + 1)"
      >
        <span class="pager-dir">Next →</span>
        <span class="pager-title">{{ nextItem.title }}</span>
      </button>
    </footer>
  </article>
</template>

<style scoped>
.detail-page {
  position: relative;
  z-index: 10;
  font-family: var(--font-body);
  max-width: 980px;
  margin: 0 auto;
  padding: 36px 24px 96px;
}

/* below this width the top bar would sit under the music + sound buttons in the top-right corner */
@media (max-width: 1240px) {
  .detail-page {
    padding-top: 84px;
  }
}

.detail-topbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 40px;
}

.btn-icon {
  flex: none;
  width: 16px;
  height: 16px;
}

.kind-pill {
  padding: 4px 18px 2px;
  font-family: var(--font-p5);
  font-size: 1.05rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink);
  background: var(--paper);
  box-shadow: 5px 5px 0 var(--red);
  transform: skewX(-12deg) rotate(1.5deg);
}

.detail-hero {
  padding: 32px;
  margin-bottom: 32px;
  animation: detailReveal 520ms var(--ease) 100ms backwards;
}

.hero-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
}

.detail-title {
  margin-bottom: 10px;
  font-family: var(--font-p5);
  font-size: clamp(1.9rem, 4.4vw, 3.1rem);
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--paper);
  text-shadow: 4px 4px 0 var(--red-title-shadow, var(--red));
}

.detail-subtitle {
  font-size: 1.02rem;
  font-weight: 700;
  color: var(--red-text);
}

.hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 22px;
}

.detail-visuals {
  --shot-h: clamp(300px, 56vh, 520px);
  padding: 28px 28px 30px;
  margin-bottom: 32px;
  animation: detailReveal 520ms var(--ease) 140ms backwards;
}

.visuals-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
}

.visuals-heading {
  margin: 0;
}

.certificate-hero-layout {
  margin-top: 28px;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 28px;
  align-items: center;
}

.certificate-visual-box {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.certificate-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

.certificate-meta-grid {
  display: grid;
  gap: 12px;
}

.cred-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 22px 9px 14px;
  color: var(--ink);
  background: var(--paper);
  clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
}

.cred-label {
  font-family: var(--font-p5);
  font-size: 0.78rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--red-on-paper);
}

.cred-value {
  font-size: 0.86rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.section-jump-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 12px;
  margin-bottom: 40px;
}

.jump-pill {
  font-size: 0.85rem;
}

.jump-num {
  color: var(--red-text);
}

.jump-pill:hover .jump-num,
.jump-pill:focus-visible .jump-num {
  color: var(--red-on);
}

.detail-sections {
  display: flex;
  flex-direction: column;
  gap: 34px;
}

.detail-section-card {
  scroll-margin-top: 28px;
  padding: 30px 28px;
  animation: detailReveal 520ms var(--ease) 180ms backwards;
}

.sec-header {
  margin-bottom: 20px;
}

.sec-heading {
  font-size: clamp(1.15rem, 2.4vw, 1.5rem);
}

.sec-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sec-paragraph {
  font-size: 0.94rem;
  line-height: 1.8;
  color: var(--paper-dim);
}

.detail-footer-nav {
  margin-top: 44px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
}

.pager-btn {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 22px;
  color: var(--ink);
  background: var(--paper);
  border: 2px solid var(--paper);
  box-shadow: 6px 6px 0 var(--red);
  transition:
    transform 180ms var(--ease),
    background-color 180ms var(--ease),
    color 180ms var(--ease);
}

.pager-btn.prev {
  text-align: left;
  align-items: flex-start;
  clip-path: none;
}

.pager-btn.next {
  text-align: right;
  align-items: flex-end;
}

.pager-btn:hover,
.pager-btn:focus-visible {
  color: var(--red-on);
  background: var(--red);
  box-shadow: 6px 6px 0 var(--paper);
  transform: translate(-3px, -3px);
}

.pager-dir {
  font-family: var(--font-p5);
  font-size: 0.85rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--red-on-paper);
}

.pager-btn:hover .pager-dir,
.pager-btn:focus-visible .pager-dir {
  color: var(--red-on);
}

.pager-title {
  font-size: 0.95rem;
  font-weight: 700;
}

@media (max-width: 760px) {
  .certificate-hero-layout,
  .detail-footer-nav {
    grid-template-columns: 1fr;
  }

  .detail-hero,
  .detail-visuals,
  .detail-section-card {
    padding: 26px 20px;
  }
}

@keyframes detailReveal {
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.985);
  }
}

@media (prefers-reduced-motion: reduce) {
  .detail-hero,
  .detail-visuals,
  .detail-section-card {
    animation: none;
  }

  .pager-btn {
    transition: none;
  }

  .pager-btn:hover,
  .pager-btn:focus-visible {
    transform: none;
  }
}
</style>
