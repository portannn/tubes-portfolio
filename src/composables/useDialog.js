import { nextTick, onBeforeUnmount, watch } from 'vue'

/**
 * What every dialog does, whatever it looks like (P5Modal, P5Dialogue): the page behind stops
 * scrolling, focus moves in and Tab stays inside, Esc asks to close, and focus returns to the
 * element that opened it.
 *
 *   const { onKeydown } = useDialog({ isOpen: () => props.modelValue, panel: panelRef, close })
 *
 *   isOpen      () => boolean
 *   panel       ref of the element with role="dialog" (needs tabindex="-1")
 *   close       called for Esc
 *   persistent  () => boolean; true = Esc does nothing
 *   firstFocus  (panel) => the element that gets focus on opening; the panel itself if none
 *   onOpen / onClose   run at the moment it opens / closes (sounds)
 *   onFocused          runs once focus has moved in
 *
 * Put `onKeydown` on an element around the whole dialog.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// ---- page scroll lock ------------------------------------------------------------------
// One count for the whole page. When one dialog hands over to another (the edit form to the
// password prompt), the page stays locked, and is released only after the last one has closed.
let locks = 0
let before = null

function lockPage() {
  if (locks++) return
  const { style } = document.body
  before = { overflow: style.overflow, paddingRight: style.paddingRight }
  const bar = window.innerWidth - document.documentElement.clientWidth
  style.overflow = 'hidden'
  if (bar > 0) style.paddingRight = `${bar}px` // keep the layout from jumping
}

function unlockPage() {
  if (!locks || --locks) return
  Object.assign(document.body.style, before)
}

// ---- focus -----------------------------------------------------------------------------
function focusables(panel) {
  return [...(panel?.querySelectorAll(FOCUSABLE) ?? [])].filter((el) => {
    const style = getComputedStyle(el)
    return style.display !== 'none' && style.visibility !== 'hidden'
  })
}

export function useDialog({
  isOpen,
  panel,
  close,
  persistent = () => false,
  firstFocus = () => null,
  onOpen,
  onClose,
  onFocused,
}) {
  let opener = null
  let locked = false

  function release() {
    if (!locked) return
    unlockPage()
    locked = false
  }

  watch(
    isOpen,
    async (open, wasOpen) => {
      if (open) {
        opener = document.activeElement
        lockPage()
        locked = true
        onOpen?.()
        await nextTick()
        if (!isOpen() || !panel.value) return // closed again before it was on the page
        const target = firstFocus(panel.value) ?? panel.value
        target.focus({ preventScroll: true })
        onFocused?.()
      } else if (wasOpen) {
        release()
        onClose?.()
        if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true })
        opener = null
      }
    },
    { immediate: true }
  )

  onBeforeUnmount(release)

  function onKeydown(event) {
    if (event.key === 'Escape') {
      if (persistent()) return
      event.stopPropagation()
      close()
      return
    }
    if (event.key !== 'Tab') return

    const items = focusables(panel.value)
    if (!items.length) {
      event.preventDefault()
      panel.value?.focus()
      return
    }
    // from the last element, or from the dialog itself, Tab would leave: wrap around instead
    const at = items.indexOf(document.activeElement)
    if (event.shiftKey ? at <= 0 : at === -1 || at === items.length - 1) {
      event.preventDefault()
      items[event.shiftKey ? items.length - 1 : 0].focus()
    }
  }

  return { onKeydown }
}
