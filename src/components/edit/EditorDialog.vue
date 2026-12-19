<script setup>
import { reactive, ref, useId, watch } from 'vue'
import { draftProblem, fromDraft, toDraft } from '../../utils/editForms'
import P5Button from '../ui/P5Button.vue'
import P5Modal from '../ui/P5Modal.vue'

/** A form in a dialog, built from a list of fields (utils/editForms.js). */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, required: true },
  fields: { type: Array, required: true },
  item: { type: Object, default: () => ({}) },
  saving: { type: Boolean, default: false },
  error: { type: String, default: '' }, // from the server
})
const emit = defineEmits(['update:modelValue', 'save'])

const uid = useId()
const draft = reactive({})
const problem = ref('')

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    for (const key of Object.keys(draft)) delete draft[key]
    Object.assign(draft, toDraft(props.fields, props.item))
    problem.value = ''
  },
  { immediate: true }
)

// a message about the old value goes away as soon as something is changed
watch(draft, () => (problem.value = ''), { deep: true })

function submit() {
  if (props.saving) return
  problem.value = draftProblem(props.fields, draft)
  if (!problem.value) emit('save', fromDraft(props.fields, draft, props.item))
}
</script>

<template>
  <!-- persistent: a stray click or Esc must not throw away what was typed -->
  <P5Modal
    :model-value="modelValue"
    :title="title"
    size="wide"
    persistent
    @update:model-value="emit('update:modelValue', $event)"
  >
    <form :id="`${uid}-form`" class="edit-form" novalidate @submit.prevent="submit">
      <template v-for="field in fields" :key="field.key">
        <fieldset v-if="field.type === 'checks'" class="edit-field">
          <legend>{{ field.label }}</legend>
          <div class="check-row">
            <label v-for="option in field.options" :key="option" class="check">
              <input v-model="draft[field.key]" type="checkbox" :value="option" />
              <span>{{ option }}</span>
            </label>
          </div>
        </fieldset>

        <fieldset v-else-if="field.type === 'sections'" class="edit-field">
          <legend>{{ field.label }}</legend>
          <div v-for="(section, i) in draft[field.key]" :key="i" class="sub-section">
            <input v-model="section.heading" type="text" :aria-label="`Section ${i + 1} heading`" placeholder="Heading" />
            <textarea
              v-model="section.text"
              rows="5"
              :aria-label="`Section ${i + 1} text`"
              placeholder="Text (a new line starts a new paragraph)"
            ></textarea>
            <P5Button size="sm" variant="ink" class="sub-remove" @click="draft[field.key].splice(i, 1)">
              Remove section
            </P5Button>
          </div>
          <P5Button size="sm" @click="draft[field.key].push({ heading: '', text: '' })">+ Add section</P5Button>
        </fieldset>

        <div v-else class="edit-field">
          <label :for="`${uid}-${field.key}`">
            {{ field.label }}<span v-if="field.required" aria-hidden="true"> *</span>
          </label>
          <textarea
            v-if="field.type === 'textarea' || field.type === 'list'"
            :id="`${uid}-${field.key}`"
            v-model="draft[field.key]"
            :rows="4"
            :required="field.required"
          ></textarea>
          <input
            v-else
            :id="`${uid}-${field.key}`"
            v-model="draft[field.key]"
            :type="field.type === 'link' ? 'url' : 'text'"
            :required="field.required"
          />
        </div>
      </template>
    </form>

    <template #footer="{ close }">
      <p v-if="problem || error" class="edit-error" role="alert">{{ problem || error }}</p>
      <P5Button variant="ink" :disabled="saving" @click="close">Cancel</P5Button>
      <P5Button type="submit" :form="`${uid}-form`" :loading="saving">
        {{ saving ? 'Saving…' : 'Save' }}
      </P5Button>
    </template>
  </P5Modal>
</template>

<style scoped>
.edit-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.edit-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.edit-field > label,
.edit-field > legend {
  padding: 0;
  font-family: var(--font-p5);
  font-size: 0.9rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.edit-field > legend {
  margin-bottom: 8px;
}

input[type='text'],
input[type='url'],
textarea {
  width: 100%;
  padding: 9px 12px;
  font: inherit;
  color: var(--ink);
  background: var(--paper);
  border: 2px solid var(--paper);
  resize: vertical;
}

input:focus,
textarea:focus {
  outline: 3px solid var(--red);
  outline-offset: 2px;
}

.check-row {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
}

.check {
  display: flex;
  align-items: center;
  gap: 8px;
}

.check input {
  width: 18px;
  height: 18px;
  accent-color: var(--red);
}

.sub-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
  padding-left: 12px;
  border-left: 4px solid var(--red);
}

.sub-remove {
  align-self: flex-end;
}

.edit-error {
  flex-basis: 100%;
  margin: 0;
  padding: 6px 12px;
  color: var(--red-on);
  background: var(--red);
}
</style>
