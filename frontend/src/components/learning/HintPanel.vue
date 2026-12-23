<template>
  <p v-if="!hints.length" class="muted">There are no hints for this one.</p>
  <template v-else>
    <p class="muted">
      Reveal one hint at a time, so you only take as much help as you need.
    </p>
    <ol aria-live="polite">
      <li v-for="(hint, index) in hints.slice(0, shown)" :key="hint">
        <strong>Hint {{ index + 1 }}</strong>
        {{ hint }}
      </li>
    </ol>
    <button v-if="shown < hints.length" class="button" type="button" @click="shown += 1">
      Show next hint
    </button>
  </template>
</template>

<script setup>
import { ref } from "vue";

defineProps({
  hints: {
    type: Array,
    default: () => [],
  },
});

const shown = ref(1);
</script>

<style scoped>
p {
  margin: 0;
}

ol {
  display: grid;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--space-4);
}

strong {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  font-weight: 500;
}

.button {
  justify-self: start;
}
</style>
