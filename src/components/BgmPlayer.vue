<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useBgmPlayer } from '../composables/useBgmPlayer'

const props = defineProps({
  showUi: {
    type: Boolean,
    default: true,
  },
})

const {
  tracks,
  currentIndex,
  currentTrack,
  isPlaying,
  volume,
  isMuted,
  effectiveVolume,
  playbackMode,
  activeSourceLabel,
  customFiles,
  serverAudioMap,
  togglePlay,
  selectTrack,
  nextTrack,
  prevTrack,
  toggleMute,
  attachLocalFile,
} = useBgmPlayer()

const panelRef = ref(null)
const fileInputRef = ref(null)
const isPanelOpen = ref(false)
const supportsPopover = ref(true)
const liveStatus = ref('')

const volumePercent = computed(() => Math.round(effectiveVolume.value * 100))
// the icon only dances while something can actually be heard
const isAudible = computed(() => isPlaying.value && effectiveVolume.value > 0)

// ---- panel open / close ---------------------------------------------------------
// With popover support the browser does the work and reports it through `toggle`;
// without it, the same state is driven by hand.
function onPanelToggle(event) {
  isPanelOpen.value = event.newState === 'open'
}

function onTriggerClick() {
  if (!supportsPopover.value) isPanelOpen.value = !isPanelOpen.value
}

function closePanel() {
  if (supportsPopover.value) panelRef.value?.hidePopover()
  else isPanelOpen.value = false
}

watch(
  () => props.showUi,
  (visible) => {
    if (!visible && isPanelOpen.value) closePanel()
  }
)

// Escape closes the panel only. Without this the character select screen would also
// treat it as "go back".
function onWindowKeydown(event) {
  if (event.key !== 'Escape' || !isPanelOpen.value) return
  event.preventDefault()
  event.stopPropagation()
  closePanel()
}

// keys used inside the open panel (arrows on the volume slider, say) stay inside it
function onPlayerKeydown(event) {
  if (isPanelOpen.value) event.stopPropagation()
}

onMounted(() => {
  supportsPopover.value = Object.hasOwn(HTMLElement.prototype, 'popover')
  window.addEventListener('keydown', onWindowKeydown, true)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onWindowKeydown, true)
})

// ---- player actions -------------------------------------------------------------
function handleTogglePlay() {
  togglePlay()
  liveStatus.value = isPlaying.value
    ? `Playing ${currentTrack.value.title}`
    : `Paused ${currentTrack.value.title}`
}

function handleSelectTrack(idx) {
  selectTrack(idx, true)
  liveStatus.value = `Now playing ${tracks[idx].title}`
}

function handleVolumeInput(event) {
  const val = parseFloat(event.target.value)
  volume.value = Number.isFinite(val) ? val : 0.35
  if (val > 0 && isMuted.value) {
    toggleMute()
  }
}

function openFilePicker() {
  fileInputRef.value?.click()
}

function onFileChange(event) {
  const file = event.target.files?.[0]
  if (file) {
    attachLocalFile(file)
    liveStatus.value = `Loaded custom audio for ${currentTrack.value.title}`
  }
  event.target.value = ''
}

function trackModeBadge(track) {
  if (customFiles.value[track.id]) return 'LOCAL'
  if (serverAudioMap.value[track.id] || (track.id === currentTrack.value.id && playbackMode.value === 'mp3')) {
    return 'MP3'
  }
  return 'SYNTH'
}
</script>

<template>
  <aside v-show="showUi" class="bgm" aria-label="Background music player" @keydown="onPlayerKeydown">
    <p class="visually-hidden" aria-live="polite">{{ liveStatus }}</p>

    <button
      type="button"
      class="audio-btn bgm-trigger"
      :class="{ 'is-live': isAudible, 'is-open': isPanelOpen }"
      popovertarget="p5-bgm-panel"
      :aria-expanded="isPanelOpen"
      :aria-label="`Music player, ${isPlaying ? 'playing' : 'paused'}: ${currentTrack.title}`"
      title="Music"
      @click="onTriggerClick"
    >
      <svg class="note-main" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M9 5 20 2.5v13.2a3.3 3.3 0 1 1-2-3V7l-7 1.6v9.9a3.3 3.3 0 1 1-2-3V5Z" />
      </svg>
      <svg v-for="n in 2" :key="n" class="note-float" :class="`float-${n}`" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 3h7v5h-4.5v9a4 4 0 1 1-2.5-3.7V3Z" />
      </svg>
    </button>

    <div
      id="p5-bgm-panel"
      ref="panelRef"
      popover="auto"
      class="bgm-panel"
      :class="{ 'is-open-fallback': !supportsPopover && isPanelOpen }"
      @toggle="onPanelToggle"
    >
      <header class="panel-header">
        <span class="panel-badge">PHANTOM RADIO</span>
        <span class="panel-source">{{ activeSourceLabel }}</span>
        <button type="button" class="panel-close" aria-label="Close music player" @click="closePanel">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" stroke-width="2" fill="none" />
          </svg>
        </button>
      </header>

      <div class="now">
        <span class="now-code" aria-hidden="true">{{ currentTrack.code }}</span>
        <div class="now-text">
          <p class="now-title">{{ currentTrack.title }}</p>
          <p class="now-meta">{{ currentTrack.artist }}</p>
          <p class="now-meta">{{ currentTrack.scene }}</p>
        </div>
        <span class="eq" :class="{ 'is-active': isAudible }" aria-hidden="true">
          <i></i><i></i><i></i><i></i>
        </span>
      </div>

      <div class="transport">
        <button type="button" class="skip-btn" aria-label="Previous BGM track" @click="prevTrack">
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M4 4h2.4v12H4zM16 4v12l-8.4-6z" />
          </svg>
        </button>
        <button
          type="button"
          class="play-btn"
          :aria-pressed="isPlaying"
          :aria-label="isPlaying ? `Pause ${currentTrack.title}` : `Play ${currentTrack.title}`"
          @click="handleTogglePlay"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path v-if="isPlaying" d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" />
            <path v-else d="M6 3.5 17 10 6 16.5z" />
          </svg>
          <span>{{ isPlaying ? 'PAUSE' : 'PLAY' }}</span>
        </button>
        <button type="button" class="skip-btn" aria-label="Next BGM track" @click="nextTrack">
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M13.6 4H16v12h-2.4zM4 4l8.4 6L4 16z" />
          </svg>
        </button>
      </div>

      <div class="volume-row">
        <button
          type="button"
          class="mute-btn"
          :aria-pressed="isMuted"
          :aria-label="isMuted ? 'Unmute music' : 'Mute music'"
          @click="toggleMute"
        >
          {{ isMuted ? 'MUTED' : 'VOL' }}
        </button>
        <label for="p5-bgm-volume" class="visually-hidden">BGM Volume</label>
        <input
          id="p5-bgm-volume"
          class="volume-slider"
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="effectiveVolume"
          @input="handleVolumeInput"
        />
        <span class="volume-pct">{{ volumePercent }}%</span>
      </div>

      <ul class="track-list">
        <li v-for="(track, idx) in tracks" :key="track.id">
          <button
            type="button"
            class="track-btn"
            :class="{ 'is-current': idx === currentIndex }"
            :aria-pressed="idx === currentIndex"
            @click="handleSelectTrack(idx)"
          >
            <span class="track-num">{{ track.code }}</span>
            <span class="track-name">{{ track.title }}</span>
            <span class="track-badge">{{ trackModeBadge(track) }}</span>
          </button>
        </li>
      </ul>

      <p v-if="playbackMode === 'synth'" class="panel-hint">
        Memutar Synth Preview bawaan. Taruh file <code>.mp3</code> di <code>public/audio/</code> atau muat file lokal.
      </p>

      <input
        ref="fileInputRef"
        type="file"
        accept="audio/*"
        class="visually-hidden"
        tabindex="-1"
        @change="onFileChange"
      />
      <button type="button" class="load-file-btn" @click="openFilePicker">
        + Load MP3 for "{{ currentTrack.title }}"
      </button>
    </div>
  </aside>
</template>

<style scoped>
.bgm {
  --ink: #0f0f0f;
  --paper: #f5f5f5;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --font-p5: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;

  position: relative;
  z-index: 40;
}

.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}

/* ---- the icon (shared look: .audio-btn in main.css) ---------------------- */
.bgm-trigger {
  right: 76px;
}

.note-main {
  width: 22px;
  height: 22px;
  transform-origin: 50% 85%;
}

.note-float {
  position: absolute;
  width: 11px;
  height: 11px;
  color: var(--red);
  opacity: 0;
  pointer-events: none;
}

.float-1 {
  left: -3px;
  top: 6px;
}

.float-2 {
  right: -3px;
  top: 2px;
}

/* while music plays: the note rocks to the beat, small notes drift off, a red ring pulses */
.bgm-trigger.is-live .note-main {
  animation: noteRock 0.72s ease-in-out infinite alternate;
}

.bgm-trigger.is-live .note-float {
  animation: noteDrift 1.8s ease-out infinite;
}

.bgm-trigger.is-live .float-1 {
  --dx: -12px;
}

.bgm-trigger.is-live .float-2 {
  --dx: 10px;
  animation-delay: 0.9s;
}

.bgm-trigger.is-live::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 2px solid var(--red);
  transform: skewX(-8deg);
  animation: ringPulse 1.44s ease-out infinite;
  pointer-events: none;
}

/* ---- the player panel ---------------------------------------------------- */
.bgm-panel {
  position: fixed;
  inset: 78px 20px auto auto;
  margin: 0;
  width: min(330px, calc(100vw - 24px));
  max-height: calc(100vh - 94px);
  max-height: calc(100dvh - 94px);
  overflow-y: auto;
  padding: 14px;
  background: var(--ink);
  color: var(--paper);
  border: 2px solid var(--paper);
  box-shadow: 6px 6px 0 var(--red);
}

@supports not selector(:popover-open) {
  .bgm-panel[popover]:not(.is-open-fallback) {
    display: none;
  }
}

.bgm-panel[popover]:is(:popover-open, .is-open-fallback) {
  display: flex;
  flex-direction: column;
  gap: 12px;
  animation: panelIn 240ms var(--ease);
}

/* keep the flex children at their natural height when the panel has to scroll */
.bgm-panel > * {
  flex: none;
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-badge {
  font-family: var(--font-p5);
  font-size: 0.95rem;
  letter-spacing: 0.08em;
  padding: 2px 10px;
  color: var(--red-on, var(--paper));
  background: var(--red);
  transform: skewX(-10deg);
}

.panel-source {
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 2px 6px;
  border: 1px solid rgba(245, 245, 245, 0.35);
}

.panel-close {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  margin-left: auto;
  color: var(--paper);
}

.panel-close svg {
  width: 14px;
  height: 14px;
}

.panel-close:hover {
  background: var(--paper);
  color: var(--ink);
}

/* now playing */
.now {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--paper);
  color: var(--ink);
  clip-path: polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%);
}

.now-code {
  font-family: var(--font-p5);
  font-size: 1.9rem;
  line-height: 1;
  color: var(--red-on-paper, var(--red));
  transform: skewX(-10deg);
}

.now-text {
  flex: 1 1 auto;
  min-width: 0;
}

.now-title {
  font-family: var(--font-p5);
  font-size: 1.05rem;
  line-height: 1.2;
  letter-spacing: 0.03em;
}

.now-meta {
  font-size: 0.68rem;
  line-height: 1.5;
  color: #4a4a4a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.eq {
  flex: none;
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 22px;
  margin-right: 6px;
}

.eq i {
  width: 3px;
  height: 100%;
  background: var(--red);
  transform-origin: bottom;
  transform: scaleY(0.2);
}

.eq.is-active i {
  animation: eqPulse 0.72s ease-in-out infinite alternate;
}

.eq.is-active i:nth-child(2) {
  animation-delay: -0.5s;
}

.eq.is-active i:nth-child(3) {
  animation-delay: -0.25s;
}

.eq.is-active i:nth-child(4) {
  animation-delay: -0.62s;
}

/* transport */
.transport {
  display: flex;
  justify-content: center;
  align-items: stretch;
  gap: 8px;
}

.skip-btn,
.play-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  color: var(--paper);
  border: 2px solid var(--paper);
  transform: skewX(-8deg);
  transition: background-color 160ms var(--ease), color 160ms var(--ease);
}

.skip-btn {
  width: 52px;
}

.skip-btn svg,
.play-btn svg {
  width: 16px;
  height: 16px;
}

.play-btn {
  flex: 1 1 auto;
  font-family: var(--font-p5);
  font-size: 1.05rem;
  letter-spacing: 0.1em;
  color: var(--red-on, var(--paper));
  background: var(--red);
}

.skip-btn:hover,
.play-btn:hover {
  background: var(--paper);
  color: var(--ink);
}

/* volume */
.volume-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mute-btn {
  min-width: 56px;
  min-height: 28px;
  font-family: var(--font-p5);
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  color: var(--paper);
  border: 1.5px solid rgba(245, 245, 245, 0.4);
}

.mute-btn:hover,
.mute-btn[aria-pressed='true'] {
  background: var(--paper);
  color: var(--ink);
}

.volume-slider {
  flex: 1 1 auto;
  min-width: 0;
  min-block-size: 28px;
  accent-color: var(--red);
  color-scheme: dark;
  cursor: pointer;
}

.volume-pct {
  width: 36px;
  text-align: right;
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  color: rgba(245, 245, 245, 0.82);
}

/* track list */
.track-list {
  list-style: none;
  max-height: 190px;
  overflow-y: auto;
  border-top: 1px solid rgba(245, 245, 245, 0.18);
  border-bottom: 1px solid rgba(245, 245, 245, 0.18);
  padding: 4px 0;
}

.track-btn {
  width: 100%;
  min-block-size: 36px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 8px;
  text-align: left;
  color: var(--paper);
  border-left: 3px solid transparent;
  transition: background-color 160ms var(--ease);
}

.track-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.track-btn.is-current {
  background: rgba(var(--red-rgb, 230, 0, 18), 0.22);
  border-left-color: var(--red);
}

.track-num {
  flex: none;
  width: 20px;
  font-family: var(--font-p5);
  font-size: 0.85rem;
  color: rgba(245, 245, 245, 0.6);
}

.track-btn.is-current .track-num {
  color: var(--paper);
}

.track-name {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track-badge {
  flex: none;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: rgba(245, 245, 245, 0.6);
}

.panel-hint {
  font-size: 0.72rem;
  line-height: 1.45;
  color: rgba(245, 245, 245, 0.82);
  padding: 7px 9px;
  background: rgba(var(--red-rgb, 230, 0, 18), 0.14);
  border-left: 3px solid var(--red);
}

.panel-hint code {
  font-size: 0.68rem;
  padding: 1px 4px;
  background: rgba(255, 255, 255, 0.12);
}

.load-file-btn {
  width: 100%;
  min-block-size: 32px;
  padding: 5px 10px;
  font-size: 0.72rem;
  font-weight: 600;
  color: rgba(245, 245, 245, 0.85);
  border: 1px dashed rgba(245, 245, 245, 0.35);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 160ms var(--ease), border-color 160ms var(--ease);
}

.load-file-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: var(--paper);
}

.bgm-panel :where(button, input):focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 2px;
}

@keyframes noteRock {
  from {
    transform: rotate(-14deg) translateY(1px);
  }
  to {
    transform: rotate(12deg) translateY(-2px);
  }
}

@keyframes noteDrift {
  0% {
    opacity: 0;
    transform: translate(0, 4px) scale(0.5);
  }
  25% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), -16px) scale(1) rotate(16deg);
  }
}

@keyframes ringPulse {
  from {
    opacity: 0.9;
    transform: skewX(-8deg) scale(1);
  }
  to {
    opacity: 0;
    transform: skewX(-8deg) scale(1.45);
  }
}

@keyframes eqPulse {
  from {
    transform: scaleY(0.2);
  }
  to {
    transform: scaleY(1);
  }
}

@keyframes panelIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
}

@media (max-width: 560px) {
  .bgm-trigger {
    right: 66px;
  }

  .bgm-panel {
    inset: 68px 12px auto auto;
    max-height: calc(100dvh - 84px);
  }
}

/* no motion: a static red dot marks "playing" instead */
@media (prefers-reduced-motion: reduce) {
  .bgm-trigger.is-live .note-main,
  .bgm-trigger.is-live .note-float,
  .eq.is-active i,
  .bgm-panel[popover]:is(:popover-open, .is-open-fallback) {
    animation: none;
  }

  .eq.is-active i {
    transform: scaleY(0.7);
  }

  .bgm-trigger.is-live::after {
    animation: none;
    inset: auto -3px -3px auto;
    width: 10px;
    height: 10px;
    border: 0;
    background: var(--red);
    transform: none;
  }

  .skip-btn,
  .play-btn,
  .track-btn,
  .load-file-btn {
    transition: none;
  }
}
</style>
