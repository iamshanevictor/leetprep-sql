<template>
  <details class="guided-example">
    <summary>Worked example</summary>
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
summary {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: fit-content;
  min-height: var(--target-size);
  color: var(--color-primary);
  cursor: pointer;
  list-style: none;
}

summary::-webkit-details-marker {
  display: none;
}

summary::before {
  content: "+";
  width: 12px;
}

details[open] summary::before {
  content: "-";
}

div {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  padding-top: var(--space-2);
}

p {
  margin: 0;
}
</style>
