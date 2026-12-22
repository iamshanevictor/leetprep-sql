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
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  padding: 12px 14px;
}

strong,
p {
  margin: 0;
}

.is-success {
  border-color: var(--color-success-border);
  background: var(--color-success-soft);
}

.is-success strong {
  color: var(--color-success);
}

.is-incorrect {
  border-color: var(--color-warning-border);
  background: var(--color-warning-soft);
}

.is-incorrect strong {
  color: var(--color-warning-text);
}

.is-error {
  border-color: var(--color-danger-border);
  background: var(--color-danger-soft);
}

.is-error strong {
  color: var(--color-danger);
}

.error-detail {
  width: 100%;
  border-radius: var(--radius-sm);
  background: #3b1111;
  color: #ffe4e4;
  margin: 0;
  padding: var(--space-2);
  white-space: pre-wrap;
}
</style>
