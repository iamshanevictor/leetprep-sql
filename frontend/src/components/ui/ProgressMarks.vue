<template>
  <span class="marks">
    <span
      v-for="(mark, index) in marks"
      :key="index"
      class="mark"
      :class="{ 'is-boss': mark.boss, 'is-done': mark.done, 'is-next': index === next }"
    />
  </span>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  marks: {
    type: Array,
    required: true,
  },
  // Highlights the first unsolved mark, for the module you are working on.
  current: {
    type: Boolean,
    default: false,
  },
});

const next = computed(() =>
  props.current ? props.marks.findIndex((mark) => !mark.done) : -1,
);
</script>

<style scoped>
.marks {
  display: flex;
  gap: 3px;
}

/* A parent sets --mark-width and --mark-height to resize the marks. */
.mark {
  flex: var(--mark-grow, 0) 0 var(--mark-width, 14px);
  height: var(--mark-height, 20px);
  border-radius: 2px;
  background: var(--color-surface-muted);
  box-shadow: inset 0 0 0 1px var(--color-border-strong);
}

.is-boss {
  border-radius: 999px;
}

.is-done {
  background: var(--color-success);
  box-shadow: none;
}

.is-next {
  background: var(--color-primary);
  box-shadow: none;
}
</style>
