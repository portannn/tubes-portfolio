<script setup>
import { ref, useId } from 'vue'
import { useDialog } from '../../composables/useDialog'
import { playSfx } from '../../composables/useSfx'
import P5Button from './P5Button.vue'

/**
 * Accessible dialog in the Persona 5 style.
 *
 *   <P5Modal v-model="open" title="Message sent">
 *     <p>Thank you!</p>
 *     <template #footer><P5Button @click="open = false">Close</P5Button></template>
 *   </P5Modal>
 *
 * - Teleported to <body>, so no parent's overflow or z-index can cover it.
 * - Esc and a click on the backdrop close it (turn off with `persistent`, for a dialog that
 *   needs an explicit answer such as "discard your draft?").
 * - Focus moves into the dialog, Tab stays inside it, and focus returns to the element that
 *   opened it. The page behind does not scroll while it is open.
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, required: true },
  /** smaller text under the title (also read by screen readers as the description) */
  description: { type: String, default: '' },
  /** ignore Esc and backdrop clicks */
  persistent: { type: Boolean, default: false },
  /** hide the corner close button (use together with `persistent` and a footer) */
  hideClose: { type: Boolean, default: false },
  /** 'default' or 'wide' */
  size: { type: String, default: 'default', validator: (v) => ['default', 'wide'].includes(v) },
  /** 'alert' for an error or a blocking question: screen readers announce it right away */
  role: { type: String, default: 'dialog', validator: (v) => ['dialog', 'alertdialog'].includes(v) },
})
const emit = defineEmits(['update:modelValue', 'close', 'opened'])

const uid = useId()
const titleId = `${uid}-title`
const descId = `${uid}-desc`
const panelRef = ref(null)

function close() {
  emit('update:modelValue', false)
  emit('close')
}

function requestClose() {
  if (!props.persistent) close()
}

const { onKeydown } = useDialog({
  isOpen: () => props.modelValue,
  panel: panelRef,
  close,
  persistent: () => props.persistent,
  // the first field or button inside the body, else in the footer
  firstFocus: (panel) =>
    panel.querySelector('[data-autofocus]') ??
    panel.querySelector('.modal-body :is(input, textarea, select, a[href], button)') ??
    panel.querySelector('.modal-footer :is(button, a[href])'),
  onOpen: () => playSfx('confirm'),
  onClose: () => playSfx('back'),
  onFocused: () => emit('opened'),
})
</script>

<template>
  <Teleport to="body">
    <Transition name="p5-modal">
      <div v-if="modelValue" class="p5-modal" @keydown="onKeydown">
        <!-- mousedown.prevent: a click here must not take focus out of the dialog -->
        <div class="p5-modal__backdrop" @mousedown.prevent @click="requestClose"></div>
        <div
          ref="panelRef"
          class="p5-modal__panel"
          :class="`is-${size}`"
          :role="role"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="description ? descId : undefined"
          tabindex="-1"
        >
          <header class="modal-head">
            <h2 :id="titleId" class="modal-title">{{ title }}</h2>
            <P5Button
              v-if="!hideClose"
              variant="ink"
              size="sm"
              class="modal-close"
              aria-label="Close dialog"
              @click="close"
            >
              ✕
            </P5Button>
          </header>
          <div class="modal-body">
            <p v-if="description" :id="descId" class="modal-desc">{{ description }}</p>
            <slot />
          </div>
          <footer v-if="$slots.footer" class="modal-footer">
            <slot name="footer" :close="close" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.p5-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 20px;
  font-family: var(--font-body);
}

.p5-modal__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(8, 8, 10, 0.82);
}

.p5-modal__panel {
  position: relative;
  width: min(480px, 100%);
  max-height: calc(100dvh - 40px);
  display: flex;
  flex-direction: column;
  color: var(--paper);
  background: var(--ink);
  border: 3px solid var(--paper);
  box-shadow: 8px 8px 0 var(--red);
  transform: rotate(-0.6deg);
  outline: none;
}

.p5-modal__panel.is-wide {
  width: min(760px, 100%);
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 18px;
  color: var(--red-on);
  background: var(--red);
}

.modal-title {
  margin: 0;
  font-family: var(--font-p5);
  font-size: 1.5rem;
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.modal-body {
  padding: 20px 22px;
  overflow-y: auto;
  line-height: 1.6;
}

.modal-desc {
  margin: 0 0 12px;
  opacity: 0.8;
}

.modal-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
  padding: 0 22px 20px;
}

/* the close button sits on the red bar: keep it readable and not skewed out of the frame */
.modal-close {
  flex: none;
  min-width: 32px;
  padding: 2px 10px;
  margin-right: 4px;
}

.p5-modal-enter-active,
.p5-modal-leave-active {
  transition: opacity 180ms var(--ease);
}

.p5-modal-enter-active .p5-modal__panel,
.p5-modal-leave-active .p5-modal__panel {
  transition: transform 220ms var(--ease);
}

.p5-modal-enter-from,
.p5-modal-leave-to {
  opacity: 0;
}

.p5-modal-enter-from .p5-modal__panel {
  transform: rotate(-3deg) scale(0.92) translateY(14px);
}

.p5-modal-leave-to .p5-modal__panel {
  transform: rotate(0.6deg) scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .p5-modal-enter-active,
  .p5-modal-leave-active,
  .p5-modal-enter-active .p5-modal__panel,
  .p5-modal-leave-active .p5-modal__panel {
    transition: none;
  }
}
</style>
