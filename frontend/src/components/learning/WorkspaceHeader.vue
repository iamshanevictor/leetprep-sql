<template>
  <header class="workspace-header">
    <RouterLink class="home-link" :to="`/roadmap/${moduleId}`">
      <LogoMark />
      <span class="home-label">All topics</span>
    </RouterLink>

    <div v-if="exercises.length" ref="picker" class="picker" @keydown.esc="closePicker">
      <button
        ref="pickerButton"
        class="picker-button"
        type="button"
        :aria-expanded="isOpen"
        aria-controls="lesson-list"
        @click="isOpen = !isOpen"
      >
        <span class="picker-module">{{ moduleData.title }}:</span>
        {{ currentLabel }}
        <span aria-hidden="true">▾</span>
      </button>
      <nav v-show="isOpen" id="lesson-list" class="picker-list" aria-label="Lessons in this module">
        <RouterLink
          v-for="exercise in exercises"
          :key="exercise.id"
          :to="exercise.to"
          :class="{ 'is-current': exercise.id === current }"
          :aria-label="exercise.label"
          :aria-current="exercise.id === current ? 'step' : undefined"
          @mouseenter="exercise.prefetch"
          @focus="exercise.prefetch"
          @click="isOpen = false"
        >
          <span class="mark" :class="{ 'is-boss': exercise.boss, 'is-done': exercise.done }" />
          <span>{{ exercise.title }}</span>
          <span v-if="exercise.done" class="done">Done</span>
        </RouterLink>
      </nav>
    </div>
    <span v-else class="picker-fallback">{{ currentLabel }}</span>

    <nav class="pager" aria-label="Previous and next">
      <RouterLink v-if="previous" class="button" :to="previous.to">Previous</RouterLink>
      <RouterLink v-if="next" class="button" :to="next.to">
        {{ next.boss ? "Challenge" : "Next lesson" }}
      </RouterLink>
    </nav>

    <ThemeToggle />
  </header>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

import { prefetchBossProblem, prefetchLesson } from "../../api/roadmap";
import {
  getBossStatus,
  getLessonStatus,
  loadProgress,
  subscribeProgress,
} from "../../services/progressStorage";
import LogoMark from "../layout/LogoMark.vue";
import ThemeToggle from "../layout/ThemeToggle.vue";

const props = defineProps({
  moduleId: {
    type: String,
    required: true,
  },
  moduleData: {
    type: Object,
    default: null,
  },
  // A lesson id, or "boss".
  current: {
    type: String,
    required: true,
  },
});

const progress = ref(loadProgress());
const isOpen = ref(false);
const picker = ref(null);
const pickerButton = ref(null);
let unsubscribeProgress = null;

// The module's lessons, then its challenge.
const exercises = computed(() => {
  const lessons = (props.moduleData?.lessons || []).map((lesson, index) => {
    const done = getLessonStatus(props.moduleId, lesson.id, progress.value) === "Completed";

    return {
      id: lesson.id,
      boss: false,
      done,
      title: `${index + 1}. ${lesson.title}`,
      label: `Lesson ${index + 1}: ${lesson.title}${done ? ", completed" : ""}`,
      to: `/roadmap/${props.moduleId}/lessons/${lesson.id}`,
      prefetch: () => prefetchLesson(props.moduleId, lesson.id),
    };
  });
  const boss = props.moduleData?.boss_problem;

  if (!boss) {
    return lessons;
  }

  const done = getBossStatus(props.moduleId, progress.value) === "Completed";

  return lessons.concat({
    id: "boss",
    boss: true,
    done,
    title: `Challenge: ${boss.title}`,
    label: `Boss challenge: ${boss.title}${done ? ", completed" : ""}`,
    to: `/roadmap/${props.moduleId}/boss`,
    prefetch: () => prefetchBossProblem(props.moduleId),
  });
});
const index = computed(() =>
  exercises.value.findIndex((exercise) => exercise.id === props.current),
);
const previous = computed(() => exercises.value[index.value - 1] || null);
const next = computed(() =>
  index.value < 0 ? null : exercises.value[index.value + 1] || null,
);
const currentLabel = computed(() => {
  if (props.current === "boss") {
    return "Boss challenge";
  }

  const count = props.moduleData?.lessons?.length;

  return index.value >= 0 ? `Lesson ${index.value + 1} of ${count}` : "Lesson";
});

watch(
  () => [props.moduleId, props.current],
  () => {
    isOpen.value = false;
  },
);

function closePicker() {
  isOpen.value = false;
  pickerButton.value.focus();
}

function closeOnOutsideClick(event) {
  if (!picker.value?.contains(event.target)) {
    isOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("pointerdown", closeOnOutsideClick);
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });
});

onUnmounted(() => {
  document.removeEventListener("pointerdown", closeOnOutsideClick);
  unsubscribeProgress?.();
});
</script>

<style scoped>
.workspace-header {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-3);
  min-height: 48px;
  border-bottom: 1px solid var(--color-border);
  padding: 0 var(--space-4);
}

.home-link {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--space-2);
  min-width: var(--control-size);
  min-height: var(--control-size);
  font-weight: 600;
}

.home-link:hover {
  color: var(--color-primary);
}

.picker {
  position: relative;
  min-width: 0;
}

.picker-button {
  display: flex;
  gap: 6px;
  align-items: center;
  max-width: 100%;
  min-height: var(--control-size);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
  white-space: nowrap;
  padding: 0 var(--space-3);
}

.picker-module {
  overflow: hidden;
  text-overflow: ellipsis;
}

.picker-list {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  width: max-content;
  max-width: min(440px, calc(100vw - 32px));
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  padding: var(--space-1);
}

.picker-list a {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--control-size);
  border-radius: var(--radius-sm);
  padding: 4px var(--space-2);
}

.picker-list a:hover,
.picker-list a.is-current {
  background: var(--color-surface-muted);
}

.picker-list a.is-current {
  font-weight: 600;
}

.mark {
  flex: none;
  width: 6px;
  height: 14px;
  border: 1px solid var(--color-text-muted);
}

.mark.is-boss {
  border-radius: 999px;
}

.mark.is-done {
  border-color: var(--color-success);
  background: var(--color-success);
}

.done {
  margin-left: auto;
  color: var(--color-success);
  font-size: var(--font-sm);
  font-weight: 400;
}

.pager {
  display: flex;
  flex: none;
  gap: var(--space-2);
  margin-left: auto;
}

.pager .button {
  padding: 0 var(--space-3);
}

@media (max-width: 680px) {
  .workspace-header {
    gap: var(--space-2);
    padding: 0 var(--space-2);
  }

  .home-link {
    justify-content: center;
    min-width: var(--target-size);
    min-height: var(--target-size);
  }

  .home-label,
  .picker-module {
    display: none;
  }

  /* The list spans the screen, wherever the button sits. */
  .picker {
    position: static;
  }

  .picker-list {
    top: 48px;
    right: var(--space-2);
    left: var(--space-2);
    width: auto;
    max-width: none;
  }

  .picker-button,
  .picker-list a,
  .pager .button {
    min-height: var(--target-size);
  }
}

/* The lesson list also reaches every lesson, so the narrowest phones drop these. */
@media (max-width: 420px) {
  .pager {
    display: none;
  }

  .workspace-header > :last-child {
    margin-left: auto;
  }
}
</style>
