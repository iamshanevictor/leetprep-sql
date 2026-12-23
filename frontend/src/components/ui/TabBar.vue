<template>
  <div class="tab-bar" role="tablist" :aria-label="label">
    <button
      v-for="(tab, index) in tabs"
      :id="`${idPrefix}-tab-${tab.id}`"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="tab.id === modelValue"
      :aria-controls="tab.controls || `${idPrefix}-panel-${tab.id}`"
      :tabindex="tab.id === modelValue ? 0 : -1"
      @click="$emit('update:modelValue', tab.id)"
      @keydown.right.prevent="move(index + 1, $event)"
      @keydown.left.prevent="move(index - 1, $event)"
    >
      {{ tab.label }}
    </button>
  </div>
</template>

<script setup>
const props = defineProps({
  tabs: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: String,
    required: true,
  },
  idPrefix: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(["update:modelValue"]);

function move(index, event) {
  const next = (index + props.tabs.length) % props.tabs.length;
  emit("update:modelValue", props.tabs[next].id);
  event.target.parentElement.children[next].focus();
}
</script>

<style scoped>
.tab-bar {
  display: flex;
  flex: none;
  gap: 24px;
}

button {
  min-height: var(--target-size);
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  font-size: var(--font-base);
  padding: 2px 0 0;
}

button:hover {
  color: var(--color-primary);
}

button[aria-selected="true"] {
  border-bottom-color: var(--color-text);
  color: var(--color-text);
  font-weight: 500;
}

button:focus-visible {
  outline-offset: -3px;
}
</style>
