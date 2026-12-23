<template>
  <section class="feedback-panel" :class="`is-${feedback.status}`" role="status" aria-live="polite">
    <div class="feedback-text">
      <strong>{{ statusLabel }}</strong>
      <p>{{ feedback.message }}</p>
    </div>
    <slot />
    <pre v-if="feedback.error" class="error-detail">{{ feedback.error }}</pre>
  </section>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  feedback: {
    type: Object,
    required: true,
  },
  successLabel: {
    type: String,
    default: "Correct",
  },
});

const statusLabel = computed(() => {
  const labels = {
    neutral: "Working",
    ran: "Query ran",
    success: props.successLabel,
    incorrect: "Not quite",
    error: "Query error",
  };
  return labels[props.feedback.status] || "Feedback";
});
</script>

<style scoped>
.feedback-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--space-3);
}

strong,
p {
  margin: 0;
}

strong {
  font-size: var(--font-base);
  font-weight: 500;
}

.is-success strong {
  color: var(--color-success);
}

.is-error strong {
  color: var(--color-danger);
}

.error-detail {
  width: 100%;
  border-radius: var(--radius-sm);
  background: var(--color-danger-soft);
  color: var(--color-danger);
  font-size: var(--font-sm);
  margin: 0;
  padding: var(--space-3);
  white-space: pre-wrap;
}
</style>
