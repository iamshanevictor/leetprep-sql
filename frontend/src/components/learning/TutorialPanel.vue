<template>
  <p>{{ tutorial.explanation }}</p>

  <div class="syntax-block">
    <h2>Syntax</h2>
    <pre class="code-block"><code>{{ formattedSyntax }}</code></pre>
  </div>

  <div class="mental-model">
    <h2>Mental model</h2>
    <p>{{ tutorial.mental_model }}</p>
  </div>
</template>

<script setup>
import { computed } from "vue";

import { formatSqlForDisplay } from "../../utils/sqlFormatter";

const props = defineProps({
  tutorial: {
    type: Object,
    required: true,
  },
});

const formattedSyntax = computed(() => formatSqlForDisplay(props.tutorial.syntax));
</script>

<style scoped>
h2,
p {
  margin: 0;
}

h2 {
  font-size: var(--font-base);
}

.syntax-block,
.mental-model {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.mental-model {
  border: 1px solid var(--color-success-border);
  border-radius: var(--radius-sm);
  background: var(--color-success-soft);
  padding: 12px 14px;
}

.mental-model h2 {
  color: var(--color-success);
}
</style>
