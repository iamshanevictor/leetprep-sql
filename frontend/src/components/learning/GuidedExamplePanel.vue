<template>
  <details class="guided-example">
    <summary>Guided example</summary>
    <div>
      <p>{{ guidedExample.prompt }}</p>
      <pre class="code-block"><code>{{ formattedSolution }}</code></pre>
      <p class="muted">{{ guidedExample.explanation }}</p>
    </div>
  </details>
</template>

<script setup>
import { computed } from "vue";

import { formatSqlForDisplay } from "../../utils/sqlFormatter";

const props = defineProps({
  guidedExample: {
    type: Object,
    required: true,
  },
});

const formattedSolution = computed(() =>
  formatSqlForDisplay(props.guidedExample.solution_query),
);
</script>

<style scoped>
.guided-example {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--target-size);
  background: var(--color-surface-muted);
  cursor: pointer;
  font-weight: 700;
  padding: 0 14px;
}

summary::after {
  color: var(--color-primary);
  content: "Show";
}

details[open] summary::after {
  content: "Hide";
}

div {
  display: grid;
  gap: var(--space-3);
  padding: 14px;
}

p {
  margin: 0;
}
</style>
