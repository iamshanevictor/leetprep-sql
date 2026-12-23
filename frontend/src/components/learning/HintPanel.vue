<template>
  <div v-if="hints.length" class="hints">
    <ol v-if="shown" aria-live="polite">
      <li v-for="hint in hints.slice(0, shown)" :key="hint">{{ hint }}</li>
    </ol>
    <button v-if="shown < hints.length" class="link-button" type="button" @click="shown += 1">
      {{ shown ? "Show another hint" : "Show a hint" }}
    </button>
  </div>
</template>

<script setup>
import { ref } from "vue";

const props = defineProps({
  hints: {
    type: Array,
    default: () => [],
  },
});

const shown = ref(0);

function revealNext() {
  shown.value = Math.min(shown.value + 1, props.hints.length);
}

defineExpose({ revealNext });
</script>

<style scoped>
ol {
  display: grid;
  gap: var(--space-1);
  margin: var(--space-1) 0 0;
  padding-left: 20px;
}
</style>
