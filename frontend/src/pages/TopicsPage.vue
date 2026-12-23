<template>
  <section class="topics" :class="{ 'has-selection': route.params.moduleId }">
    <header class="topics-header">
      <RouterLink class="brand" to="/">
        <LogoMark />
        <span>LeetPrep-SQL</span>
      </RouterLink>
      <div class="header-end">
        <span v-if="streak" class="muted">{{ streak }} day streak</span>
        <span v-if="exerciseTotal" class="muted total">
          {{ solvedTotal }} of {{ exerciseTotal }} exercises done
        </span>
        <ThemeToggle />
        <RouterLink v-if="continueTo" class="button button-primary" :to="continueTo">
          {{ continueLabel }}
        </RouterLink>
      </div>
    </header>

    <LoadingState v-if="isLoading" class="topics-state" message="Loading topics..." />
    <ErrorState
      v-else-if="errorMessage"
      class="topics-state"
      title="Could not load topics"
      :message="errorMessage"
    />
    <EmptyState
      v-else-if="!modules.length"
      class="topics-state"
      title="No topics yet"
      message="Add module metadata in the backend roadmap JSON to start building the path."
    />

    <div v-else class="topics-body">
      <div class="topic-column">
        <nav class="topic-list" aria-label="Topics">
          <RouterLink
            v-for="row in rows"
            :key="row.module.id"
            :to="`/roadmap/${row.module.id}`"
            :class="{ 'is-selected': row.module.id === selectedId }"
            :aria-current="row.module.id === selectedId ? 'true' : undefined"
            @mouseenter="prefetchModule(row.module.id)"
            @focus="prefetchModule(row.module.id)"
          >
            <span>{{ row.module.order }}. {{ row.module.title }}</span>
            <span class="count" :aria-label="`${row.solved} of ${row.total} done`">
              {{ row.solved }} / {{ row.total }}
            </span>
          </RouterLink>
        </nav>
        <footer class="credit">
          <a href="https://svictor.vercel.app" target="_blank" rel="noopener noreferrer">
            By Shane Victor
          </a>
          <span>Progress is saved in this browser.</span>
        </footer>
      </div>

      <div class="exercise-column">
        <RouterLink class="back-link" to="/">All topics</RouterLink>
        <LoadingState v-if="isLoadingModule" message="Loading lessons..." />
        <ErrorState
          v-else-if="moduleError"
          title="Could not load module"
          :message="moduleError"
        />
        <div v-else-if="moduleData" class="exercises">
          <h1>{{ moduleData.title }}</h1>
          <p class="goal">{{ moduleData.goal }}</p>
          <p v-if="moduleData.concepts?.length" class="concepts">
            {{ moduleData.concepts.join(", ") }}
          </p>
          <ol>
            <li v-for="exercise in exercises" :key="exercise.id">
              <RouterLink
                :to="exercise.to"
                :class="{ 'is-next': exercise.next }"
                @mouseenter="exercise.prefetch"
                @focus="exercise.prefetch"
              >
                <span
                  class="mark"
                  :class="{
                    'is-boss': exercise.boss,
                    'is-done': exercise.done,
                    'is-next': exercise.next,
                  }"
                />
                <span>{{ exercise.title }}</span>
                <span v-if="exercise.done" class="note done">Done</span>
                <span v-else-if="exercise.next" class="note">Up next</span>
              </RouterLink>
            </li>
          </ol>
          <p v-if="!exercises.length" class="muted">
            Lessons for this module will be added later.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import {
  fetchModule,
  fetchRoadmap,
  prefetchBossProblem,
  prefetchLesson,
  prefetchModule,
} from "../api/roadmap";
import LogoMark from "../components/layout/LogoMark.vue";
import ThemeToggle from "../components/layout/ThemeToggle.vue";
import EmptyState from "../components/ui/EmptyState.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import {
  getBossStatus,
  getLessonStatus,
  getProgressSummary,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";
import { pickContinueModule, pickNextStep } from "../utils/learningPath";
import { countSolved, moduleMarks } from "../utils/progressMarks";

const route = useRoute();
const roadmap = ref(null);
const isLoading = ref(true);
const errorMessage = ref("");
// The selected topic's detail, and the one to carry on with, which may differ.
const moduleData = ref(null);
const continueModule = ref(null);
const isLoadingModule = ref(false);
const moduleError = ref("");
const progress = ref(loadProgress());
let unsubscribeProgress = null;

const modules = computed(() => roadmap.value?.modules || []);
const rows = computed(() =>
  modules.value.map((module) => {
    const marks = moduleMarks(module, progress.value);

    return { module, total: marks.length, solved: countSolved(marks) };
  }),
);
const solvedTotal = computed(() => rows.value.reduce((sum, row) => sum + row.solved, 0));
const exerciseTotal = computed(() => rows.value.reduce((sum, row) => sum + row.total, 0));
const streak = computed(() => getProgressSummary([], progress.value).currentStreak);

const continueId = computed(
  () => pickContinueModule(modules.value, progress.value)?.id || "",
);
const selectedId = computed(
  () => route.params.moduleId || continueId.value || modules.value[0]?.id || "",
);
const nextStep = computed(() =>
  continueModule.value?.id === continueId.value && continueModule.value
    ? pickNextStep(continueModule.value, progress.value)
    : null,
);
const continueTo = computed(() => {
  if (!nextStep.value) {
    return "";
  }

  const base = `/roadmap/${continueId.value}`;

  return nextStep.value.type === "boss"
    ? `${base}/boss`
    : `${base}/lessons/${nextStep.value.lesson.id}`;
});
const continueLabel = computed(() => {
  if (nextStep.value?.type === "boss") {
    return "Open boss challenge";
  }

  const hasStarted = Boolean(progress.value.lastVisited) || solvedTotal.value > 0;

  return hasStarted ? "Continue lesson" : "Start lesson";
});

const exercises = computed(() => {
  const detail = moduleData.value;

  if (!detail) {
    return [];
  }

  const step = detail.id === continueId.value ? nextStep.value : null;
  const lessons = (detail.lessons || []).map((lesson) => ({
    id: lesson.id,
    boss: false,
    title: lesson.title,
    to: `/roadmap/${detail.id}/lessons/${lesson.id}`,
    done: getLessonStatus(detail.id, lesson.id, progress.value) === "Completed",
    next: step?.lesson?.id === lesson.id,
    prefetch: () => prefetchLesson(detail.id, lesson.id),
  }));

  if (!detail.boss_problem) {
    return lessons;
  }

  return lessons.concat({
    id: "boss",
    boss: true,
    title: `Challenge: ${detail.boss_problem.title}`,
    to: `/roadmap/${detail.id}/boss`,
    done: getBossStatus(detail.id, progress.value) === "Completed",
    next: step?.type === "boss",
    prefetch: () => prefetchBossProblem(detail.id),
  });
});

watch(
  selectedId,
  async (moduleId) => {
    moduleData.value = null;
    moduleError.value = "";

    if (!moduleId) {
      return;
    }

    isLoadingModule.value = true;

    try {
      const data = await fetchModule(moduleId);

      if (moduleId === selectedId.value) {
        moduleData.value = data.module;
      }
    } catch (error) {
      if (moduleId === selectedId.value) {
        moduleError.value = error.message;
      }
    } finally {
      if (moduleId === selectedId.value) {
        isLoadingModule.value = false;
      }
    }
  },
  { immediate: true },
);

// Without it there is no Continue button, which the lists do not need.
watch(continueId, async (moduleId) => {
  if (!moduleId) {
    return;
  }

  try {
    continueModule.value = (await fetchModule(moduleId)).module;
  } catch {
    continueModule.value = null;
  }
});

onMounted(async () => {
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });

  try {
    roadmap.value = await fetchRoadmap();
    modules.value.forEach((module) => prefetchModule(module.id));
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isLoading.value = false;
  }
});

onUnmounted(() => {
  unsubscribeProgress?.();
});
</script>

<style scoped>
.topics {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

h1,
p {
  margin: 0;
}

.topics-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 var(--space-3);
  min-height: 48px;
  border-bottom: 1px solid var(--color-border);
  padding: 0 var(--space-4);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--control-size);
  font-weight: 600;
  white-space: nowrap;
}

.header-end {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
}

.topics-state {
  margin: var(--space-4);
}

.topics-body {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
}

.topic-column {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--color-border);
  background: var(--color-surface-muted);
}

.topic-list {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-2);
}

.topic-list a {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 36px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  padding: 4px 10px;
}

.topic-list a:hover {
  color: var(--color-primary);
}

.topic-list a.is-selected {
  border-color: var(--color-border-strong);
  background: var(--color-bg);
  font-weight: 600;
}

.count {
  flex: none;
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  font-weight: 400;
}

.credit {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 0 var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--font-xs);
  padding: var(--space-2) var(--space-4) var(--space-3);
}

.credit a {
  text-decoration: underline;
}

.exercise-column {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-4) 32px;
}

.back-link {
  display: none;
}

.exercises {
  max-width: 660px;
}

h1 {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
}

.goal {
  margin-top: var(--space-1);
  font-family: var(--font-serif);
  font-size: var(--font-md);
}

.concepts {
  margin-top: var(--space-1);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-xs);
}

ol {
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
}

li a {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 40px;
  border-bottom: 1px solid var(--color-border);
  padding: 4px 0;
}

li a:hover {
  color: var(--color-primary);
}

li a.is-next {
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

.mark.is-next {
  border-color: var(--color-primary);
  background: var(--color-primary);
}

.mark.is-done {
  border-color: var(--color-success);
  background: var(--color-success);
}

.note {
  flex: none;
  margin-left: auto;
  color: var(--color-primary);
  font-size: var(--font-sm);
  font-weight: 500;
}

.note.done {
  color: var(--color-success);
}

@media (max-width: 720px) {
  .topics-header {
    padding: var(--space-1) var(--space-3);
  }

  .total {
    display: none;
  }

  .topics-body {
    display: block;
  }

  /* One list at a time: the topics, or the chosen topic's lessons. */
  .topic-column {
    border-right: 0;
  }

  .topic-list {
    flex: none;
    overflow: visible;
  }

  .topic-list a,
  li a,
  .back-link {
    min-height: var(--target-size);
  }

  .exercise-column {
    overflow: visible;
    padding: var(--space-3) var(--space-4) var(--space-4);
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    color: var(--color-primary);
  }

  .topics:not(.has-selection) .exercise-column,
  .topics.has-selection .topic-column {
    display: none;
  }
}
</style>
