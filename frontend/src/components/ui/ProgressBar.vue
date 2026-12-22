<template>
  <div
    class="progress-track"
    role="progressbar"
    :aria-label="label"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="value"
  >
    <div class="progress-fill" :style="{ width: `${percent}%` }" />
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  value: {
    type: Number,
    required: true,
  },
  max: {
    type: Number,
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
});

const percent = computed(() =>
  props.max > 0 ? Math.min((props.value / props.max) * 100, 100) : 0,
);
</script>

<style scoped>
.progress-track {
  flex: 1;
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--color-track);
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--color-primary);
}
</style>
