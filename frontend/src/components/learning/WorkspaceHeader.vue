<template>
  <header class="workspace-header">
    <div class="header-crumbs">
      <RouterLink class="home-link" to="/" aria-label="LeetPrep-SQL dashboard">
        <LogoMark />
      </RouterLink>
      <RouterLink
        class="module-link"
        :to="`/roadmap/${moduleId}`"
        :aria-label="`Back to ${moduleData?.title || 'module'}`"
      >
        <svg class="back-icon" aria-hidden="true" viewBox="0 0 24 24">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        <span class="module-title">{{ moduleData?.title || "Module" }}</span>
      </RouterLink>
      <span class="divider" aria-hidden="true">/</span>
      <span class="current-label">{{ currentLabel }}</span>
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
        <span />
      </RouterLink>
      <RouterLink
        v-if="moduleData.boss_problem"
        class="step step-boss"
        :class="{ 'is-done': bossDone, 'is-current': current === 'boss' }"
        :to="`/roadmap/${moduleId}/boss`"
        :title="moduleData.boss_problem.title"
        :aria-label="`Boss challenge: ${moduleData.boss_problem.title}${bossDone ? ', completed' : ''}`"
        :aria-current="current === 'boss' ? 'step' : undefined"
        @mouseenter="prefetchBossProblem(moduleId)"
        @focus="prefetchBossProblem(moduleId)"
      >
        <span />
      </RouterLink>
    </nav>

    <ThemeToggle class="header-theme" />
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
  gap: 0 var(--space-3);
  border-bottom: 1px solid var(--color-border);
  padding: 6px var(--space-4);
}

.header-crumbs {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.home-link {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--target-size);
  height: var(--target-size);
}

.module-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--target-size);
  min-height: var(--target-size);
  color: var(--color-text-muted);
}

.module-link:hover {
  color: var(--color-primary);
}

.divider {
  color: var(--color-text-muted);
}

.current-label {
  font-weight: 500;
  white-space: nowrap;
}

.stepper {
  display: flex;
  gap: 2px;
}

.step {
  display: flex;
  align-items: center;
  width: var(--target-size);
  height: var(--target-size);
}

.step span {
  width: 100%;
  height: 8px;
  border-radius: 2px;
  background: var(--color-border-strong);
}

.step-boss span {
  border-radius: 999px;
}

.step:hover span {
  background: var(--color-text-muted);
}

.step.is-done span {
  background: var(--color-success);
}

.step.is-current span {
  background: var(--color-primary);
}

.back-icon {
  display: none;
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

@media (max-width: 680px) {
  .workspace-header {
    padding: 4px var(--space-2);
  }

  /* One row on phones: back, place, the module's steps, theme. */
  .header-crumbs {
    gap: var(--space-1);
  }

  .home-link,
  .module-title,
  .divider {
    display: none;
  }

  .back-icon {
    display: block;
  }

  .stepper {
    margin-left: auto;
  }

  .step {
    width: 24px;
  }
}

/* On the narrowest phones the marks say enough; the label stays for readers. */
@media (max-width: 370px) {
  .current-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}
</style>
