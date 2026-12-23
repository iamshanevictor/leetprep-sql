<template>
  <component
    :is="bossProblem ? RouterLink : 'div'"
    class="exercise-row"
    v-bind="bossProblem ? { to: `/roadmap/${moduleId || bossProblem.module_id}/boss` } : {}"
  >
    <span
      class="index"
      :class="{
        'is-done': status === 'Completed',
        'is-next': bossProblem && !lessonsRemaining && status !== 'Completed',
      }"
      aria-hidden="true"
    >
      Boss
    </span>
    <span class="main">
      <h3>{{ bossProblem?.title || module?.boss_problem_title || "Final Challenge" }}</h3>
      <span class="detail">
        {{
          bossProblem
            ? lessonsRemaining
              ? "Boss challenge. Best tried after this module's lessons."
              : "Boss challenge. Final target-style challenge for this module."
            : "Boss problem content will be added later."
        }}
      </span>
      <span v-if="bossProblem && status === 'Completed'" class="meta">Completed</span>
    </span>
  </component>
</template>

<script setup>
import { RouterLink } from "vue-router";

defineProps({
  bossProblem: {
    type: Object,
    default: null,
  },
  module: {
    type: Object,
    default: null,
  },
  moduleId: {
    type: String,
    default: "",
  },
  status: {
    type: String,
    default: "Not Started",
  },
  lessonsRemaining: {
    type: Boolean,
    default: false,
  },
});
</script>

<style scoped>
.exercise-row {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  gap: var(--space-4);
  align-items: baseline;
  border-bottom: 1px solid var(--color-border);
  padding: var(--space-4) 0;
}

.exercise-row:hover h3 {
  color: var(--color-primary);
}

.index {
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-sm);
}

.index.is-next,
.suggested {
  color: var(--color-primary);
}

.index.is-done {
  color: var(--color-success);
}

.main {
  display: grid;
  gap: 2px;
  min-width: 0;
}

h3 {
  margin: 0;
  font-size: var(--font-md);
  font-weight: 500;
  line-height: 1.4;
}

.detail {
  color: var(--color-text-muted);
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}
</style>
