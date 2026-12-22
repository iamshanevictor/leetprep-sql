<template>
  <div class="sql-editor">
    <span v-if="label" class="editor-label" @click="view?.focus()">{{ label }}</span>
    <div ref="host" class="editor-host" :class="{ 'is-disabled': disabled }" />
    <small>
      Only SELECT and WITH queries are allowed. Ctrl/Cmd+Enter runs; Tab accepts a
      suggestion.
    </small>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";

import { createSqlEditor, readOnlyExtensions } from "./sqlEditorSetup";

const props = defineProps({
  modelValue: {
    type: String,
    default: "",
  },
  label: {
    type: String,
    default: "SQL editor",
  },
  placeholder: {
    type: String,
    default: "SELECT ...\nFROM ...;",
  },
  schema: {
    type: Array,
    default: () => [],
  },
  disabled: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["update:modelValue", "run"]);

const host = ref(null);
const view = shallowRef(null);

onMounted(() => {
  view.value = createSqlEditor({
    parent: host.value,
    doc: props.modelValue,
    placeholder: props.placeholder,
    schema: props.schema,
    disabled: props.disabled,
    onChange: (text) => emit("update:modelValue", text),
    onRun: () => {
      if (!props.disabled) {
        emit("run");
      }
    },
  });
});

onBeforeUnmount(() => {
  view.value?.destroy();
});

watch(
  () => props.modelValue,
  (text) => {
    const editor = view.value;
    if (editor && text !== editor.state.doc.toString()) {
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: text },
      });
    }
  },
);

watch(
  () => props.disabled,
  (disabled) => {
    view.value?.dispatch({ effects: readOnlyExtensions.reconfigure(disabled) });
  },
);
</script>

<style scoped>
.sql-editor {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.editor-label {
  color: var(--color-text);
  font-size: var(--font-sm);
  font-weight: 800;
}

.editor-host {
  height: 190px;
  min-height: 190px;
  overflow: hidden;
  resize: vertical;
  border: 1px solid var(--color-code-border);
  border-radius: var(--radius-sm);
  background: var(--color-code-bg);
}

.editor-host:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-primary) 22%, transparent);
}

.editor-host.is-disabled {
  opacity: 0.7;
}

small {
  color: var(--color-text-muted);
  font-size: var(--font-xs);
  font-weight: 600;
}
</style>
