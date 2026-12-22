<template>
  <RouterLink
    class="module-row"
    :class="{ 'is-recommended': recommended }"
    :to="`/roadmap/${module.id}`"
  >
    <div class="module-title-line">
      <h2>{{ module.title }}</h2>
      <span class="module-badges">
        <span v-if="recommended" class="badge badge-primary">Suggested next</span>
        <span
          class="badge"
          :class="{ 'badge-easy': status === 'Completed', 'badge-medium': status === 'In Progress' }"
        >
          {{ status }}
        </span>
      </span>
    </div>
    <p>{{ module.goal }}</p>
    <p class="module-meta">
      {{ module.lessons_count || 0 }} lessons and a boss challenge.
      <template v-if="module.difficulty">{{ module.difficulty }}.</template>
    </p>

    <div v-if="recommended || status === 'In Progress'" class="module-footer">
      <div class="module-progress">
        <ProgressBar
          :value="completedLessons"
          :max="module.lessons_count || 0"
          :label="`Lessons completed in ${module.title}`"
        />
        <span>{{ completedLessons }} of {{ module.lessons_count || 0 }}</span>
      </div>
      <!-- The whole card is the link; this only shows where it leads. -->
      <span v-if="recommended" class="button button-primary">
        {{ status === "Not Started" ? "Start module" : "Continue module" }}
      </span>
    </div>
  </RouterLink>
</template>

<script setup>
import { RouterLink } from "vue-router";

import ProgressBar from "../ui/ProgressBar.vue";

defineProps({
  module: {
    type: Object,
    required: true,
  },
  status: {
    type: String,
    default: "Not Started",
  },
  completedLessons: {
    type: Number,
    default: 0,
  },
  recommended: {
    type: Boolean,
    default: false,
  },
});
</script>

<style scoped>
.module-row {
  display: grid;
  flex: 1;
  gap: var(--space-1);
  min-width: 0;
  margin-bottom: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  padding: 14px 18px;
}

.module-row:hover {
  border-color: var(--color-primary);
}

.module-row.is-recommended {
  border: 2px solid var(--color-primary);
}

.module-title-line,
.module-badges,
.module-footer,
.module-progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.module-title-line,
.module-footer {
  justify-content: space-between;
}

h2,
p {
  margin: 0;
}

h2 {
  font-size: var(--font-md);
  line-height: 1.3;
}

p {
  color: var(--color-text-muted);
}

.module-meta {
  font-size: var(--font-xs);
  font-weight: 600;
}

.module-footer {
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.module-progress {
  flex: 1 1 240px;
  flex-wrap: nowrap;
  max-width: 360px;
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  font-weight: 600;
  white-space: nowrap;
}
</style>
