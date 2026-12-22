<template>
  <RouterLink
    class="lesson-row"
    :to="`/roadmap/${lesson.module_id}/lessons/${lesson.id}`"
  >
    <span
      class="lesson-index"
      :class="{ 'is-done': status === 'Completed', 'is-next': recommended }"
      aria-hidden="true"
    >
      <svg v-if="status === 'Completed'" viewBox="0 0 24 24">
        <path d="M5 12.5 10 17l9-10" />
      </svg>
      <template v-else>{{ index + 1 }}</template>
    </span>
    <span class="lesson-main">
      <h3>{{ lesson.title }}</h3>
      <span class="lesson-objective">{{ lesson.learning_objective }}</span>
      <span class="lesson-meta">
        {{ lesson.estimated_minutes || 10 }} min.
        {{ status === "Completed" ? "Completed." : "" }}
        <span v-if="recommended" class="badge badge-primary">Suggested next</span>
      </span>
    </span>
    <span class="button" :class="{ 'button-primary': recommended }">{{ action }}</span>
  </RouterLink>
</template>

<script setup>
import { computed } from "vue";
import { RouterLink } from "vue-router";

const props = defineProps({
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

const action = computed(() => (props.status === "Completed" ? "Review" : "Start"));
</script>

<style scoped>
.lesson-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  gap: var(--space-4);
  align-items: center;
  padding: var(--space-4) 20px;
}

.lesson-row:hover {
  background: var(--color-surface-muted);
}

.lesson-index {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  color: var(--color-text-muted);
  font-weight: 800;
}

.lesson-index.is-next {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.lesson-index.is-done {
  border-color: var(--color-success-border);
  background: var(--color-success-soft);
  color: var(--color-success);
}

svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 3;
}

.lesson-main {
  display: grid;
  gap: 2px;
  min-width: 0;
}

h3 {
  margin: 0;
  font-size: 15px;
  line-height: 1.3;
}

.lesson-objective {
  color: var(--color-text-muted);
}

.lesson-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-xs);
  font-weight: 600;
}

@media (max-width: 560px) {
  .lesson-row {
    grid-template-columns: 36px minmax(0, 1fr);
  }

  .lesson-row .button {
    grid-column: 2;
    justify-self: start;
  }
}
</style>
