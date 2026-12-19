<script setup>
import { computed, onUnmounted, ref, useId, watch } from 'vue'
import { useEditMode } from '../../composables/useEditMode'
import { blankItem, FORMS, makeId } from '../../utils/editForms'
import P5Button from '../ui/P5Button.vue'
import P5Modal from '../ui/P5Modal.vue'
import EditorDialog from './EditorDialog.vue'

/**
 * Everything about editing a portfolio that is not inside a section: the ? button, the password
 * prompt, the form and the delete confirmation. The portfolio calls add / edit / remove.
 *
 * A `section` is 'experience', 'education', 'projects', 'skills.hard', 'skills.soft' or 'contact'.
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
const promptOpen = ref(false)
const password = ref('')
const passwordId = useId()

function openPrompt() {
  password.value = ''
  error.value = ''
  promptOpen.value = true
}

async function submitPassword() {
  if (busy.value || !password.value) return
  busy.value = true
  error.value = ''
  try {
    await unlock(password.value)
    promptOpen.value = false
  } catch (cause) {
    error.value = cause.message
    password.value = ''
  } finally {
    busy.value = false
  }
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
  return index < 0 ? blankItem(formKey(section)) : (readList(section)[index] ?? {})
})
const formTitle = computed(() => {
  if (!form.value) return ''
  return `${target.value.index < 0 && target.value.section !== 'contact' ? 'Add' : 'Edit'} ${form.value.noun}`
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
      openPrompt()
      error.value = cause.message
    }
  } finally {
    busy.value = false
  }
}

function saveItem(value) {
  const { section, index } = target.value
  if (section === 'contact') return commit({ contact: value }, 'Saved')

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
      <button v-else type="button" class="secret-btn" aria-label="Secret door" @click="openPrompt">?</button>
    </div>
  </Teleport>

  <P5Modal v-model="promptOpen" title="What's the password?">
    <form :id="`${passwordId}-form`" class="password-form" @submit.prevent="submitPassword">
      <label :for="passwordId" class="sr-only">Password</label>
      <input
        :id="passwordId"
        v-model="password"
        type="password"
        autocomplete="off"
        placeholder="…"
        data-autofocus
      />
      <p v-if="error" class="password-error" role="alert">{{ error }}</p>
    </form>
    <template #footer="{ close }">
      <P5Button variant="ink" @click="close">Never mind</P5Button>
      <P5Button type="submit" :form="`${passwordId}-form`" :loading="busy">
        {{ busy ? 'Checking…' : 'Enter' }}
      </P5Button>
    </template>
  </P5Modal>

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
    <p v-if="error" class="password-error" role="alert">{{ error }}</p>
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

.password-form input {
  width: 100%;
  padding: 10px 12px;
  font: inherit;
  color: var(--ink);
  background: var(--paper);
  border: 2px solid var(--paper);
}

.password-form input:focus {
  outline: 3px solid var(--red);
  outline-offset: 2px;
}

.password-error {
  margin: 10px 0 0;
  padding: 6px 12px;
  color: var(--red-on);
  background: var(--red);
}
</style>
