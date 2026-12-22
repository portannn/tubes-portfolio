<script setup>
import { computed, onUnmounted, ref, useId, watch } from 'vue'
import { useEditMode } from '../../composables/useEditMode'
import { blankItem, FORMS, makeId } from '../../utils/editForms'
import P5Button from '../ui/P5Button.vue'
import P5Dialogue from '../ui/P5Dialogue.vue'
import P5Modal from '../ui/P5Modal.vue'
import EditorDialog from './EditorDialog.vue'

/**
 * Everything about editing a portfolio that is not inside a section: the ? button, the password
 * prompt, the form and the delete confirmation. The portfolio calls add / edit / remove.
 *
 * A `section` is 'about', 'experience', 'education', 'projects', 'skills.hard', 'skills.soft' or 'contact'.
 */
const props = defineProps({
  character: { type: Object, required: true },
})

const { available, editing, unlock, lock, save } = useEditMode()

const busy = ref(false)
const error = ref('')
const notice = ref('')
let noticeTimer = null

// ---- password ------------------------------------------------------------------
const QUESTION = "What's the password?"
const MARKED_LETTER = { triztan: 2, fahmi: 3 } // the black tile on the name tag; others: the first

const promptOpen = ref(false)
const password = ref('')
const refusal = ref('') // why the last password was not accepted
const checking = ref(false)
const passwordId = useId()
let attempt = 0

function openPrompt(reason = '') {
  password.value = ''
  refusal.value = reason
  promptOpen.value = true
}

function cancelPrompt() {
  attempt++ // an answer that is still on its way no longer counts
  checking.value = false
}

async function submitPassword() {
  if (checking.value || !password.value) return
  const mine = ++attempt
  const wanted = () => mine === attempt
  checking.value = true
  try {
    await unlock(password.value, wanted)
    if (wanted()) promptOpen.value = false
  } catch (cause) {
    if (!wanted()) return
    refusal.value = cause.message
    password.value = ''
  } finally {
    if (wanted()) checking.value = false
  }
}

// the picture and the lettering of the dialogue, fetched as soon as someone reaches for the button
function prepare() {
  new Image().src = props.character.cardFrontUrl ?? ''
  document.fonts?.load("900 1em 'Ysabeau'").catch(() => {})
}

// ---- add / edit / delete ---------------------------------------------------------
const target = ref(null) // { section, index }; index -1 = new item
const formOpen = ref(false)
const deleteOpen = ref(false)

const formKey = (section) => section.split('.')[0]

function readList(section) {
  const [key, group] = section.split('.')
  if (key === 'skills') return props.character.skillGroups?.[group] ?? []
  return props.character[key] ?? []
}

/** the change the server expects when `section` becomes `next` */
function patchFor(section, next) {
  const [key, group] = section.split('.')
  if (key !== 'skills') return { [key]: next }
  return { skillGroups: { hard: [], soft: [], ...props.character.skillGroups, [group]: next } }
}

const form = computed(() => (target.value ? FORMS[formKey(target.value.section)] : null))
const item = computed(() => {
  if (!target.value) return {}
  const { section, index } = target.value
  if (section === 'contact') return props.character.contact ?? {}
  if (section === 'about') {
    const about = props.character.about ?? {}
    return {
      ...about,
      fullName: props.character.fullName ?? props.character.name ?? '',
      role: props.character.role ?? '',
      paragraphs: about.paragraphs?.length ? about.paragraphs : about.bio ? [about.bio] : [],
    }
  }
  return index < 0 ? blankItem(formKey(section)) : (readList(section)[index] ?? {})
})
const formTitle = computed(() => {
  if (!form.value) return ''
  const single = ['contact', 'about'].includes(target.value.section)
  return `${target.value.index < 0 && !single ? 'Add' : 'Edit'} ${form.value.noun}`
})

function show(section, index, dialog) {
  target.value = { section, index }
  error.value = ''
  dialog.value = true
}

const add = (section) => show(section, -1, formOpen)
const edit = (section, index = -1) => show(section, index, formOpen)
const remove = (section, index) => show(section, index, deleteOpen)

async function commit(changes, message) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await save(props.character.id, changes)
    formOpen.value = false
    deleteOpen.value = false
    notice.value = message
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => (notice.value = ''), 3000)
  } catch (cause) {
    error.value = cause.message
    if (cause.status === 401) {
      formOpen.value = false
      deleteOpen.value = false
      openPrompt(cause.message)
    }
  } finally {
    busy.value = false
  }
}

function saveItem(value) {
  const { section, index } = target.value
  if (section === 'contact') return commit({ contact: value }, 'Saved')
  if (section === 'about') {
    const { fullName, role, ...about } = value
    return commit({ fullName, role, about }, 'Saved')
  }

  const list = [...readList(section)]
  if (index >= 0) list[index] = value
  else {
    if (section === 'projects' || section === 'experience') {
      value.id = makeId(value.title, list.map((entry) => entry.id))
    }
    list.unshift(value) // newest first
  }
  commit(patchFor(section, list), 'Saved')
}

function confirmDelete() {
  const { section, index } = target.value
  commit(patchFor(section, readList(section).filter((_, i) => i !== index)), 'Deleted')
}

// browser back / forward can change the member behind an open dialog
watch(
  () => props.character.id,
  () => {
    promptOpen.value = false
    cancelPrompt()
    formOpen.value = false
    deleteOpen.value = false
    target.value = null
  }
)

onUnmounted(() => clearTimeout(noticeTimer))

defineExpose({ add, edit, remove })
</script>

<template>
  <Teleport to="body">
    <div v-if="available" class="edit-dock">
      <p v-if="notice" class="edit-notice" role="status">{{ notice }}</p>
      <div v-if="editing" class="edit-bar">
        <span class="edit-label">Edit mode</span>
        <button type="button" class="edit-exit" @click="lock">Exit</button>
      </div>
      <button
        v-else
        type="button"
        class="secret-btn"
        aria-label="Secret door"
        @pointerenter="prepare"
        @focus="prepare"
        @click="openPrompt()"
      >
        ?
      </button>
    </div>
  </Teleport>

  <P5Dialogue
    v-model="promptOpen"
    :speaker="character.name"
    :mark="MARKED_LETTER[character.id] ?? 0"
    :portrait="character.cardFrontUrl"
    :line="refusal || QUESTION"
    :busy="checking"
    :error="Boolean(refusal) && !checking"
    :next-form="`${passwordId}-form`"
    next-label="Enter"
    cancel-label="Never mind"
    @close="cancelPrompt"
  >
    <form :id="`${passwordId}-form`" @submit.prevent="submitPassword">
      <label :for="passwordId" class="sr-only">Password</label>
      <input
        :id="passwordId"
        v-model="password"
        type="password"
        autocomplete="off"
        enterkeyhint="go"
        :readonly="checking"
        :aria-invalid="Boolean(refusal)"
        data-autofocus
      />
    </form>
  </P5Dialogue>

  <EditorDialog
    v-model="formOpen"
    :title="formTitle"
    :fields="form?.fields ?? []"
    :item="item"
    :saving="busy"
    :error="error"
    @save="saveItem"
  />

  <P5Modal v-model="deleteOpen" title="Delete this?" role="alertdialog">
    <p v-if="form">
      “{{ form.name(item) }}” will be removed from {{ character.name }}'s portfolio. This cannot be undone.
    </p>
    <p v-if="error" class="delete-error" role="alert">{{ error }}</p>
    <template #footer="{ close }">
      <P5Button variant="ink" @click="close">Cancel</P5Button>
      <P5Button :loading="busy" @click="confirmDelete">{{ busy ? 'Deleting…' : 'Delete' }}</P5Button>
    </template>
  </P5Modal>
</template>

<style scoped>
.edit-dock {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 140;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}

.secret-btn {
  width: 48px;
  height: 48px;
  font-family: var(--font-p5);
  font-size: 1.8rem;
  line-height: 1;
  color: var(--red-on);
  background: var(--red);
  border: 3px solid var(--paper);
  box-shadow: 4px 4px 0 var(--ink);
  transform: skewX(-8deg) rotate(-6deg);
  transition: transform 180ms var(--ease);
}

.secret-btn:hover,
.secret-btn:focus-visible {
  transform: skewX(-8deg) rotate(6deg) scale(1.1);
}

.secret-btn:focus-visible,
.edit-exit:focus-visible {
  outline: 3px dashed var(--paper);
  outline-offset: 3px;
}

.edit-bar,
.edit-notice {
  display: flex;
  margin: 0;
  font-family: var(--font-p5);
  font-size: 0.9rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 2px solid var(--paper);
  box-shadow: 4px 4px 0 var(--ink);
  transform: skewX(-8deg);
}

.edit-label,
.edit-notice {
  padding: 6px 12px;
  color: var(--red-on);
  background: var(--red);
}

.edit-exit {
  padding: 6px 12px;
  color: var(--ink);
  background: var(--paper);
}

.edit-exit:hover {
  color: var(--paper);
  background: var(--ink);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.delete-error {
  margin: 10px 0 0;
  padding: 6px 12px;
  color: var(--red-on);
  background: var(--red);
}
</style>
