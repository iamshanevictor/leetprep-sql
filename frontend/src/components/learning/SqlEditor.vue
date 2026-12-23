<template>
  <div ref="host" class="editor-host" :class="{ 'is-disabled': disabled }" />
</template>

<script setup>
import { isolateHistory } from "@codemirror/commands";
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";

import { createSqlEditor, readOnlyExtensions } from "./sqlEditorSetup";

const props = defineProps({
  modelValue: {
    type: String,
    default: "",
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
        // Its own undo step, so Ctrl+Z after a reset restores what was typed.
        annotations: isolateHistory.of("full"),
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

function insert(text) {
  const editor = view.value;
  if (editor && !props.disabled) {
    editor.dispatch(editor.state.replaceSelection(text));
    editor.focus();
  }
}

defineExpose({ insert });
</script>

<style scoped>
.editor-host {
  --editor-bg: var(--color-bg);
  height: 132px;
  min-height: 96px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  overflow: hidden;
  resize: vertical;
  background: var(--editor-bg);
}

.editor-host:focus-within {
  box-shadow: inset 0 0 0 2px var(--color-primary);
}

.editor-host.is-disabled {
  opacity: 0.7;
}

@media (max-width: 900px) {
  .editor-host {
    height: 200px;
  }
}
</style>
