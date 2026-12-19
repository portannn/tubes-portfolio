<script setup>
import P5Button from '../ui/P5Button.vue'

/** The Edit / Delete pair shown on an item while edit mode is on. */
defineProps({
  label: { type: String, required: true }, // what is being edited, for screen readers
})
defineEmits(['edit', 'remove'])
</script>

<template>
  <div class="edit-actions">
    <P5Button size="sm" :aria-label="`Edit ${label}`" @click="$emit('edit')">✎ Edit</P5Button>
    <P5Button size="sm" variant="ink" :aria-label="`Delete ${label}`" @click="$emit('remove')">
      ✕ Delete
    </P5Button>
  </div>
</template>

<style scoped>
.edit-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 14px;
}
</style>
