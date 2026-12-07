<script setup>
import { computed } from 'vue'

/**
 * Persona 5 button. Renders an <a> when `href` is given, otherwise a <button>.
 * Any extra attribute or listener (class, @click, aria-*, ...) lands on that root element.
 *
 *   <P5Button @click="save">Save</P5Button>
 *   <P5Button variant="ink" size="sm">Back</P5Button>
 *   <P5Button href="https://github.com/..." external>GitHub</P5Button>
 *
 * Styles live in assets/p5.css (.p5-btn and its modifiers), next to the other tokens.
 */
const props = defineProps({
  /** 'paper' = white, 'ink' = dark; both turn red on hover */
  variant: { type: String, default: 'paper', validator: (v) => ['paper', 'ink'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  href: { type: String, default: '' },
  /** open the link in a new tab (adds rel="noreferrer") */
  external: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
  /** shows a busy state and ignores clicks, e.g. while a request is running */
  loading: { type: Boolean, default: false },
  block: { type: Boolean, default: false },
})

const isLink = computed(() => Boolean(props.href))
const blocked = computed(() => props.disabled || props.loading)

const classes = computed(() => [
  'p5-btn',
  props.variant === 'ink' && 'p5-btn--ink',
  props.size === 'sm' && 'p5-btn--sm',
  props.block && 'p5-btn--block',
  props.loading && 'is-loading',
])

// a link cannot be "disabled" natively: drop the href and mark it instead
const attrs = computed(() => {
  if (isLink.value) {
    return {
      href: blocked.value ? undefined : props.href,
      target: props.external ? '_blank' : undefined,
      rel: props.external ? 'noreferrer' : undefined,
      'aria-disabled': blocked.value ? 'true' : undefined,
    }
  }
  return { type: props.type, disabled: blocked.value, 'aria-busy': props.loading ? 'true' : undefined }
})
</script>

<template>
  <component :is="isLink ? 'a' : 'button'" :class="classes" v-bind="attrs">
    <slot />
  </component>
</template>
