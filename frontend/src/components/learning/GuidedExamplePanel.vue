<template>
  <section class="guided-example" aria-label="Worked example">
    <h2>Worked example</h2>
    <p class="reading-text">{{ guidedExample.prompt }}</p>
    <pre class="code-block"><code>{{ formattedSolution }}</code></pre>
    <p class="explanation">{{ guidedExample.explanation }}</p>
    <button
      class="link-button"
      type="button"
      :disabled="busy"
      title="Puts the example in the editor and runs it. Ctrl+Z brings your query back."
      @click="$emit('run', formattedSolution)"
    >
      Run this example
    </button>
  </section>
</template>

<script setup>
import { computed } from "vue";

import { formatSqlForDisplay } from "../../utils/sqlFormatter";

const props = defineProps({
  guidedExample: {
    type: Object,
    required: true,
  },
  busy: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["run"]);

const formattedSolution = computed(() =>
  formatSqlForDisplay(props.guidedExample.solution_query),
);
</script>

<style scoped>
.guided-example {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
}

h2,
p {
  margin: 0;
}

h2 {
  font-size: var(--font-base);
  font-weight: 600;
}

.explanation {
  color: var(--color-text-muted);
}
</style>
