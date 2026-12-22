<template>
  <div class="tab-bar" role="tablist" :aria-label="label">
    <button
      v-for="(tab, index) in tabs"
      :id="`${idPrefix}-tab-${tab.id}`"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="tab.id === modelValue"
      :aria-controls="`${idPrefix}-panel-${tab.id}`"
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
  gap: var(--space-1);
  border-bottom: 1px solid var(--color-border);
  padding: 0 var(--space-3);
}

button {
  min-height: 46px;
  border: 0;
  border-bottom: 3px solid transparent;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
  font-weight: 700;
  padding: 3px 14px 0;
}

button[aria-selected="true"] {
  border-bottom-color: var(--color-primary);
  color: var(--color-primary);
}

button:focus-visible {
  outline-offset: -3px;
}
</style>
