<script setup>
import { computed, onMounted, ref } from 'vue'
import { useBgmPlayer } from '../composables/useBgmPlayer'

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
const fallbackOpen = ref(false)
const supportsPopover = ref(true)
const liveStatus = ref('')

const volumePercent = computed(() => Math.round(effectiveVolume.value * 100))

onMounted(() => {
  supportsPopover.value = Object.hasOwn(HTMLElement.prototype, 'popover')
})

function onPanelToggle(event) {
  isPanelOpen.value = event.newState === 'open'
}

function onTriggerClick() {
  if (!supportsPopover.value) {
    fallbackOpen.value = !fallbackOpen.value
    isPanelOpen.value = fallbackOpen.value
  }
}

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
  volume.value = Number.isFinite(val) ? val : 0.45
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
  <aside class="bgm-dock" aria-label="Background music player">
    <p class="visually-hidden" aria-live="polite">{{ liveStatus }}</p>

    <div class="bgm-bar">
      <button
        type="button"
        class="bgm-btn bgm-play"
        :aria-pressed="isPlaying"
        :aria-label="isPlaying ? `Pause ${currentTrack.title}` : `Play ${currentTrack.title}`"
        @click="handleTogglePlay"
      >
        <span class="eq-bars" :class="{ 'is-active': isPlaying }" aria-hidden="true">
          <i></i><i></i><i></i><i></i>
        </span>
        <span class="play-text">{{ isPlaying ? 'PAUSE' : 'PLAY' }}</span>
      </button>

      <div class="bgm-track-meta">
        <div class="bgm-title-row">
          <span class="bgm-code">{{ currentTrack.code }}</span>
          <span class="bgm-title">{{ currentTrack.title }}</span>
        </div>
        <div class="bgm-sub-row">
          <span class="bgm-scene">{{ currentTrack.scene }}</span>
          <span class="bgm-mode-tag">{{ activeSourceLabel }}</span>
        </div>
      </div>

      <div class="bgm-nav-group">
        <button
          type="button"
          class="bgm-btn bgm-icon-btn"
          aria-label="Previous BGM track"
          @click="prevTrack"
        >
          <svg viewBox="0 0 20 20" fill="none" class="btn-svg" aria-hidden="true">
            <path d="M5 5V15M14.5 5.5L8 10L14.5 14.5V5.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          class="bgm-btn bgm-icon-btn"
          aria-label="Next BGM track"
          @click="nextTrack"
        >
          <svg viewBox="0 0 20 20" fill="none" class="btn-svg" aria-hidden="true">
            <path d="M15 5V15M5.5 5.5L12 10L5.5 14.5V5.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          class="bgm-btn bgm-trigger"
          popovertarget="p5-bgm-panel"
          :aria-expanded="isPanelOpen"
          aria-label="Choose Persona 5 BGM track"
          @click="onTriggerClick"
        >
          <span>BGM</span>
          <svg
            viewBox="0 0 16 16"
            fill="none"
            class="chevron-svg"
            :class="{ 'is-flipped': isPanelOpen }"
            aria-hidden="true"
          >
            <path d="M4 10L8 6L12 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </div>
    </div>

    <div
      id="p5-bgm-panel"
      ref="panelRef"
      popover="auto"
      class="bgm-panel"
      :class="{ 'is-open-fallback': !supportsPopover && fallbackOpen }"
      @toggle="onPanelToggle"
    >
      <div class="panel-header">
        <div class="panel-brand">
          <span class="panel-badge">PHANTOM RADIO</span>
          <span class="panel-sub">Persona 5 BGM Selector</span>
        </div>
        <span class="panel-source-pill">{{ activeSourceLabel }}</span>
      </div>

      <p v-if="playbackMode === 'synth'" class="panel-hint">
        Memutar Synth Preview bawaan. Taruh file <code>.mp3</code> di <code>public/audio/</code> atau muat file lokal.
      </p>

      <ul class="track-list">
        <li v-for="(track, idx) in tracks" :key="track.id" class="track-li">
          <button
            type="button"
            class="track-btn"
            :class="{ 'is-current': idx === currentIndex }"
            :aria-pressed="idx === currentIndex"
            @click="handleSelectTrack(idx)"
          >
            <span class="track-num">{{ track.code }}</span>
            <span class="track-info">
              <span class="track-name">{{ track.title }}</span>
              <span class="track-detail">{{ track.scene }} · {{ track.bpm }} BPM</span>
            </span>
            <span class="track-badge">{{ trackModeBadge(track) }}</span>
          </button>
        </li>
      </ul>

      <div class="panel-controls">
        <div class="volume-row">
          <button
            type="button"
            class="bgm-btn bgm-mute-btn"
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
            :style="{ '--progress': `${volumePercent}%` }"
            @input="handleVolumeInput"
          />
          <span class="volume-pct">{{ volumePercent }}%</span>
        </div>

        <div class="custom-file-row">
          <input
            ref="fileInputRef"
            type="file"
            accept="audio/*"
            class="visually-hidden"
            @change="onFileChange"
          />
          <button type="button" class="load-file-btn" @click="openFilePicker">
            + Load MP3 for "{{ currentTrack.title }}"
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.bgm-dock {
  --red: #e60012;
  --ink: #0f0f0f;
  --paper: #f5f5f5;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --font-p5: 'Anton', 'Bebas Neue', Impact, 'Arial Narrow', sans-serif;

  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 40;
  max-width: calc(100vw - 24px);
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

.bgm-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: rgba(15, 15, 15, 0.94);
  border: 2px solid var(--paper);
  box-shadow: 5px 5px 0 var(--red);
  color: var(--paper);
}

.bgm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-inline-size: 32px;
  min-block-size: 32px;
  padding: 4px 10px;
  font-family: var(--font-p5);
  letter-spacing: 0.06em;
  background: rgba(255, 255, 255, 0.08);
  color: var(--paper);
  border: 1.5px solid rgba(245, 245, 245, 0.28);
  transition: background-color 180ms var(--ease), color 180ms var(--ease), transform 180ms var(--ease);
}

.bgm-btn:hover {
  background: var(--paper);
  color: var(--ink);
}

.bgm-play {
  background: var(--red);
  border-color: var(--paper);
  padding: 4px 12px;
  transform: skewX(-8deg);
}

.bgm-play:hover {
  background: var(--paper);
  color: var(--ink);
}

.play-text {
  font-size: 0.92rem;
  line-height: 1;
}

.eq-bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.eq-bars i {
  display: block;
  width: 2.5px;
  height: 4px;
  background: currentColor;
}

.eq-bars.is-active i {
  animation: eqPulse 0.75s ease-in-out infinite alternate;
}

.eq-bars.is-active i:nth-child(2) {
  animation-delay: 0.18s;
}

.eq-bars.is-active i:nth-child(3) {
  animation-delay: 0.36s;
}

.eq-bars.is-active i:nth-child(4) {
  animation-delay: 0.12s;
}

@keyframes eqPulse {
  from {
    height: 3px;
  }
  to {
    height: 12px;
  }
}

.bgm-track-meta {
  min-width: 0;
  max-width: 178px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bgm-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.bgm-code {
  flex: none;
  font-family: var(--font-p5);
  font-size: 0.72rem;
  line-height: 1;
  padding: 2px 5px;
  background: var(--paper);
  color: var(--ink);
  transform: skewX(-10deg);
}

.bgm-title {
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bgm-sub-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.68rem;
  color: rgba(245, 245, 245, 0.72);
}

.bgm-scene {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bgm-mode-tag {
  flex: none;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 1px 5px;
  background: rgba(230, 0, 18, 0.25);
  border: 1px solid rgba(230, 0, 18, 0.7);
  color: var(--paper);
}

.bgm-nav-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.bgm-icon-btn {
  padding: 4px;
}

.btn-svg {
  width: 15px;
  height: 15px;
}

.bgm-trigger {
  anchor-name: --bgm-trigger;
  font-size: 0.85rem;
  padding: 4px 10px;
}

.chevron-svg {
  width: 13px;
  height: 13px;
  transition: transform 200ms var(--ease);
}

.chevron-svg.is-flipped {
  transform: rotate(180deg);
}

/* ---- Popover tracklist panel -------------------------------------------- */
.bgm-panel {
  width: min(350px, calc(100vw - 24px));
  padding: 14px;
  background: rgba(15, 15, 15, 0.97);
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
  gap: 10px;
}

@supports (position-area: block-start) {
  .bgm-panel[popover] {
    position-anchor: --bgm-trigger;
    inset: auto;
    margin: 0 0 12px 0;
    position-area: block-start span-inline-start;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }
}

@supports not (position-area: block-start) {
  .bgm-panel[popover] {
    position: fixed;
    inset: auto 20px 80px auto;
    margin: 0;
  }
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(245, 245, 245, 0.16);
}

.panel-brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.panel-badge {
  font-family: var(--font-p5);
  font-size: 0.85rem;
  letter-spacing: 0.06em;
  padding: 2px 8px;
  background: var(--red);
  color: var(--paper);
  transform: skewX(-10deg);
}

.panel-sub {
  font-size: 0.72rem;
  color: rgba(245, 245, 245, 0.75);
}

.panel-source-pill {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 2px 7px;
  border: 1px solid rgba(245, 245, 245, 0.35);
}

.panel-hint {
  font-size: 0.72rem;
  line-height: 1.45;
  color: rgba(245, 245, 245, 0.82);
  padding: 7px 9px;
  background: rgba(230, 0, 18, 0.14);
  border-left: 3px solid var(--red);
}

.panel-hint code {
  font-size: 0.68rem;
  padding: 1px 4px;
  background: rgba(255, 255, 255, 0.12);
}

.track-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-height: 220px;
  overflow-y: auto;
}

.track-btn {
  width: 100%;
  min-block-size: 38px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 9px;
  text-align: left;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(245, 245, 245, 0.12);
  color: var(--paper);
  transition: background-color 160ms var(--ease), border-color 160ms var(--ease);
}

.track-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(245, 245, 245, 0.4);
}

.track-btn.is-current {
  background: rgba(230, 0, 18, 0.24);
  border-color: var(--red);
}

.track-num {
  flex: none;
  font-family: var(--font-p5);
  font-size: 0.88rem;
  padding: 2px 6px;
  background: var(--paper);
  color: var(--ink);
  transform: skewX(-10deg);
}

.track-btn.is-current .track-num {
  background: var(--red);
  color: var(--paper);
}

.track-info {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.track-name {
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track-detail {
  font-size: 0.68rem;
  color: rgba(245, 245, 245, 0.68);
}

.track-badge {
  flex: none;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 5px;
  border: 1px solid rgba(245, 245, 245, 0.25);
  color: rgba(245, 245, 245, 0.82);
}

.panel-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(245, 245, 245, 0.16);
}

.volume-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bgm-mute-btn {
  font-size: 0.74rem;
  padding: 2px 8px;
  min-inline-size: 48px;
}

.volume-slider {
  flex: 1 1 auto;
  min-block-size: 28px;
  accent-color: var(--red);
  color-scheme: dark;
  cursor: pointer;
}

@supports not (accent-color: #e60012) {
  .volume-slider {
    -webkit-appearance: none;
    appearance: none;
    background: transparent;
  }

  .volume-slider::-webkit-slider-runnable-track {
    height: 6px;
    background: linear-gradient(to right, var(--red) var(--progress, 45%), rgba(245, 245, 245, 0.25) var(--progress, 45%));
    border-radius: 3px;
  }

  .volume-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--red);
    margin-top: -4px;
  }
}

.volume-pct {
  width: 36px;
  text-align: right;
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  color: rgba(245, 245, 245, 0.82);
}

.custom-file-row {
  display: flex;
}

.load-file-btn {
  width: 100%;
  min-block-size: 32px;
  padding: 5px 10px;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--paper);
  background: rgba(255, 255, 255, 0.06);
  border: 1px dashed rgba(245, 245, 245, 0.35);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 160ms var(--ease), border-color 160ms var(--ease);
}

.load-file-btn:hover {
  background: rgba(255, 255, 255, 0.14);
  border-color: var(--paper);
}

:where(button, input):focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 3px;
}

@media (max-width: 560px) {
  .bgm-dock {
    right: 12px;
    bottom: 12px;
  }

  .bgm-track-meta {
    max-width: 112px;
  }

  .bgm-sub-row {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .eq-bars.is-active i {
    animation: none;
    height: 9px;
  }

  .bgm-btn,
  .chevron-svg,
  .track-btn,
  .load-file-btn {
    transition: none;
  }
}
</style>
