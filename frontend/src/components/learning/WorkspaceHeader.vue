<template>
  <header class="workspace-header">
    <div class="header-crumbs">
      <RouterLink class="brand-mark" to="/" aria-label="LeetPrep-SQL dashboard">
        <img src="/favicon.png" alt="" />
      </RouterLink>
      <RouterLink class="module-link" :to="`/roadmap/${moduleId}`">
        {{ moduleData?.title || "Module" }}
      </RouterLink>
      <span class="muted" aria-hidden="true">/</span>
      <strong>{{ currentLabel }}</strong>
    </div>

    <nav v-if="moduleData" class="stepper" aria-label="Lessons in this module">
      <RouterLink
        v-for="(lesson, index) in moduleData.lessons"
        :key="lesson.id"
        class="step"
        :class="{ 'is-done': isDone(lesson.id), 'is-current': lesson.id === current }"
        :to="`/roadmap/${moduleId}/lessons/${lesson.id}`"
        :title="lesson.title"
        :aria-label="`Lesson ${index + 1}: ${lesson.title}${isDone(lesson.id) ? ', completed' : ''}`"
        :aria-current="lesson.id === current ? 'step' : undefined"
        @mouseenter="prefetchLesson(moduleId, lesson.id)"
        @focus="prefetchLesson(moduleId, lesson.id)"
      >
        <svg v-if="isDone(lesson.id) && lesson.id !== current" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M5 12.5 10 17l9-10" />
        </svg>
        <template v-else>{{ index + 1 }}</template>
      </RouterLink>
      <RouterLink
        v-if="moduleData.boss_problem"
        class="step step-boss"
        :class="{ 'is-current': current === 'boss' }"
        :to="`/roadmap/${moduleId}/boss`"
        :title="moduleData.boss_problem.title"
        :aria-label="`Boss challenge: ${moduleData.boss_problem.title}${bossDone ? ', completed' : ''}`"
        :aria-current="current === 'boss' ? 'step' : undefined"
        @mouseenter="prefetchBossProblem(moduleId)"
        @focus="prefetchBossProblem(moduleId)"
      >
        <svg v-if="bossDone" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M5 12.5 10 17l9-10" />
        </svg>
        Boss
      </RouterLink>
    </nav>

    <ThemeToggle />
  </header>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";

import { prefetchBossProblem, prefetchLesson } from "../../api/roadmap";
import {
  getBossStatus,
  getLessonStatus,
  loadProgress,
  subscribeProgress,
} from "../../services/progressStorage";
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
let unsubscribeProgress = null;

const currentLabel = computed(() => {
  if (props.current === "boss") {
    return "Boss challenge";
  }

  const index = (props.moduleData?.lessons || []).findIndex(
    (lesson) => lesson.id === props.current,
  );

  return index >= 0 ? `Lesson ${index + 1}` : "Lesson";
});
const bossDone = computed(
  () => getBossStatus(props.moduleId, progress.value) === "Completed",
);

function isDone(lessonId) {
  return getLessonStatus(props.moduleId, lessonId, progress.value) === "Completed";
}

onMounted(() => {
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });
});

onUnmounted(() => {
  unsubscribeProgress?.();
});
</script>

<style scoped>
.workspace-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  padding: 6px var(--space-4);
}

.header-crumbs {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.brand-mark {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--target-size);
  height: var(--target-size);
}

.brand-mark img {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.module-link {
  display: inline-flex;
  align-items: center;
  min-height: var(--target-size);
  color: var(--color-text-muted);
  font-weight: 600;
}

.module-link:hover {
  color: var(--color-primary);
}

.stepper {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  min-width: 40px;
  height: 40px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  color: var(--color-text-muted);
  font-weight: 700;
}

.step:hover {
  border-color: var(--color-primary);
}

.step.is-done {
  border-color: var(--color-success-border);
  background: var(--color-success-soft);
  color: var(--color-success);
}

.step-boss {
  border-color: var(--color-warning-border);
  color: var(--color-warning-text);
  padding: 0 14px;
}

.step.is-current {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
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

@media (max-width: 680px) {
  .workspace-header {
    padding: 4px var(--space-2);
  }

  .module-link,
  .module-link + span {
    display: none;
  }

  .stepper {
    order: 3;
    width: 100%;
    padding: 0 var(--space-1) var(--space-1);
  }
}
</style>
