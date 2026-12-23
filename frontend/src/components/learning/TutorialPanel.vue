<template>
  <p class="reading-text">{{ tutorial.explanation }}</p>
  <p class="reading-text">{{ tutorial.mental_model }}</p>
  <pre
    v-if="showSyntax"
    class="code-block"
    aria-label="Syntax"
  ><code>{{ formattedSyntax }}</code></pre>
</template>

<script setup>
import { computed } from "vue";

import { formatSqlForDisplay } from "../../utils/sqlFormatter";

const props = defineProps({
  tutorial: {
    type: Object,
    required: true,
  },
  // The worked example's query, which is often the syntax over again.
  exampleQuery: {
    type: String,
    default: "",
  },
});

const formattedSyntax = computed(() => formatSqlForDisplay(props.tutorial.syntax));
const showSyntax = computed(
  () => formattedSyntax.value !== formatSqlForDisplay(props.exampleQuery),
);
</script>

<style scoped>
p,
pre {
  margin: 0;
}
</style>
