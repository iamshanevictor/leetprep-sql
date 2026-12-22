<template>
  <article class="boss-row">
    <div class="boss-main">
      <p class="boss-eyebrow">Boss challenge</p>
      <h2>{{ bossProblem?.title || module?.boss_problem_title || "Final Challenge" }}</h2>
      <p>
        {{
          bossProblem
            ? lessonsRemaining
              ? "Best tried after this module's lessons."
              : "Final target-style challenge for this module."
            : "Boss problem content will be added later."
        }}
      </p>
    </div>

    <div class="boss-actions">
      <span v-if="bossProblem && status === 'Completed'" class="badge badge-easy">
        Completed
      </span>
      <RouterLink
        v-if="bossProblem"
        class="button"
        :class="{ 'button-primary': !lessonsRemaining }"
        :to="`/roadmap/${moduleId || bossProblem.module_id}/boss`"
      >
        {{ status === "Completed" ? "Review boss" : "Start boss" }}
      </RouterLink>
      <span v-else class="badge">Coming soon</span>
    </div>
  </article>
</template>

<script setup>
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
.boss-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-md);
  background: var(--color-warning-soft);
  padding: 20px;
}

.boss-main {
  display: grid;
  flex: 1 1 320px;
  gap: var(--space-1);
}

.boss-actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

h2,
p {
  margin: 0;
}

h2 {
  font-size: 18px;
  line-height: 1.3;
}

.boss-eyebrow {
  color: var(--color-warning-text);
  font-size: var(--font-xs);
  font-weight: 800;
  text-transform: uppercase;
}
</style>
