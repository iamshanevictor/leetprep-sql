<template>
  <RouterLink
    class="exercise-row"
    :to="`/roadmap/${lesson.module_id}/lessons/${lesson.id}`"
  >
    <span
      class="index"
      :class="{ 'is-done': status === 'Completed', 'is-next': recommended }"
      aria-hidden="true"
    >
      {{ String(index + 1).padStart(2, "0") }}
    </span>
    <span class="main">
      <h3>{{ lesson.title }}</h3>
      <span class="detail">{{ lesson.learning_objective }}</span>
      <span class="meta">
        <span>{{ lesson.estimated_minutes || 10 }} min</span>
        <span v-if="status === 'Completed'">Completed</span>
        <span v-if="recommended" class="suggested">Suggested next</span>
      </span>
    </span>
  </RouterLink>
</template>

<script setup>
import { RouterLink } from "vue-router";

defineProps({
  lesson: {
    type: Object,
    required: true,
  },
  index: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    default: "Not Started",
  },
  recommended: {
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
