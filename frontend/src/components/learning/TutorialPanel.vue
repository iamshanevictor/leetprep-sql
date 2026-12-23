<template>
  <p>{{ tutorial.explanation }}</p>
  <pre class="code-block" aria-label="Syntax"><code>{{ formattedSyntax }}</code></pre>
  <p class="muted">{{ tutorial.mental_model }}</p>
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
p,
pre {
  margin: 0;
}
</style>
