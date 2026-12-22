<template>
  <section class="page dashboard-page">
    <ErrorState
      v-if="errorMessage"
      title="Dashboard data is partial"
      :message="errorMessage"
    />

    <section class="continue-card" aria-label="Continue learning">
      <div class="continue-main">
        <p class="page-eyebrow">{{ eyebrow }}</p>
        <h1>{{ heading }}</h1>
        <p class="continue-meta">{{ meta }}</p>
        <div v-if="currentModule" class="continue-progress">
          <ProgressBar
            :value="currentCompleted"
            :max="currentLessonTotal"
            label="Lessons completed in this module"
          />
          <span>{{ currentCompleted }} of {{ currentLessonTotal }}</span>
        </div>
        <div class="actions">
          <RouterLink class="button button-primary" :to="continueTo">
            {{ continueLabel }}
          </RouterLink>
          <RouterLink v-if="currentModule" class="button" :to="`/roadmap/${currentModule.id}`">
            View module
          </RouterLink>
        </div>
      </div>

      <div v-if="task" class="continue-task">
        <h2>Your next practice task</h2>
        <p>{{ task.prompt }}</p>
        <pre v-if="task.syntax" class="code-block"><code>{{ task.syntax }}</code></pre>
      </div>
    </section>

    <section class="stats" aria-label="Your progress">
      <div v-for="stat in stats" :key="stat.label" class="card stat">
        <p>{{ stat.label }}</p>
        <strong>{{ stat.value }} <span>of {{ stat.total }}</span></strong>
      </div>
      <div class="card stat">
        <p>Saved in</p>
        <strong class="stat-text">This browser only</strong>
      </div>
    </section>

    <div class="split">
      <section class="split-main roadmap-preview">
        <header>
          <h2 class="card-title">Your roadmap</h2>
          <RouterLink to="/roadmap">
            {{ modules.length ? `See all ${modules.length} modules` : "Open roadmap" }}
          </RouterLink>
        </header>
        <RouterLink
          v-for="module in previewModules"
          :key="module.id"
          class="preview-row"
          :class="{ 'is-current': module.id === currentModule?.id }"
          :to="`/roadmap/${module.id}`"
        >
          <span class="preview-number">{{ String(module.order).padStart(2, "0") }}</span>
          <span class="preview-text">
            <strong>{{ module.title }}</strong>
            <span>{{ (module.concepts || []).slice(0, 4).join(", ") }}</span>
          </span>
          <span v-if="statusOf(module) === 'Completed'" class="badge badge-easy">Completed</span>
          <span v-else-if="statusOf(module) === 'In Progress'" class="badge badge-medium">
            In progress
          </span>
          <span v-else-if="module.id === currentModule?.id" class="badge badge-primary">
            Suggested next
          </span>
        </RouterLink>
      </section>

      <aside class="split-side">
        <section class="card how-it-works">
          <h2 class="card-title">How each lesson works</h2>
          <ol>
            <li>
              <strong>Study the pattern</strong>
              <span>Read the explanation before writing SQL.</span>
            </li>
            <li>
              <strong>Run, then submit</strong>
              <span>Check your output against the task.</span>
            </li>
            <li>
              <strong>Finish in order</strong>
              <span>Lessons build on each other, but you can open any of them.</span>
            </li>
          </ol>
        </section>
        <section class="before-start">
          <h2>Before you start</h2>
          <p>
            You should already write basic <code>SELECT</code>, <code>WHERE</code>,
            <code>JOIN</code> and <code>GROUP BY</code> queries. Beginner modules
            are planned.
          </p>
        </section>
      </aside>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

import {
  fetchBossProblem,
  fetchLesson,
  fetchModule,
  fetchRoadmap,
} from "../api/roadmap";
import ErrorState from "../components/ui/ErrorState.vue";
import ProgressBar from "../components/ui/ProgressBar.vue";
import {
  getCompletedLessonCount,
  getProgressSummary,
  getRoadmapModuleStatus,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";
import { pickContinueModule, pickNextStep } from "../utils/learningPath";
import { formatSqlForDisplay } from "../utils/sqlFormatter";

const PREVIEW_SIZE = 4;
const FIRST_LESSON_PATH =
  "/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg";

const roadmap = ref(null);
const moduleDetail = ref(null);
const task = ref(null);
const errorMessage = ref("");
const progress = ref(loadProgress());
let unsubscribeProgress = null;

const modules = computed(() => roadmap.value?.modules || []);
const lessonCount = computed(() =>
  modules.value.reduce((total, module) => total + (module.lessons_count || 0), 0),
);
const summary = computed(() => getProgressSummary(modules.value, progress.value));
const stats = computed(() => [
  {
    label: "Lessons completed",
    value: summary.value.completedLessons,
    total: lessonCount.value,
  },
  {
    label: "Modules completed",
    value: summary.value.completedModules,
    total: modules.value.length,
  },
  {
    label: "Boss challenges solved",
    value: summary.value.completedBossProblems,
    total: modules.value.length,
  },
]);

const currentModule = computed(() => pickContinueModule(modules.value, progress.value));
const currentLessonTotal = computed(() => currentModule.value?.lessons_count || 0);
const currentCompleted = computed(() =>
  currentModule.value
    ? getCompletedLessonCount(currentModule.value.id, progress.value)
    : 0,
);
const nextStep = computed(() => {
  const detail = moduleDetail.value;

  return detail && detail.id === currentModule.value?.id
    ? pickNextStep(detail, progress.value)
    : null;
});
const allDone = computed(() => modules.value.length > 0 && !currentModule.value);
const hasStarted = computed(
  () => Boolean(progress.value.lastVisited) || summary.value.completedLessons > 0,
);

const eyebrow = computed(() => {
  if (allDone.value) {
    return "Roadmap complete";
  }

  return hasStarted.value ? "Pick up where you left off" : "Start here";
});
const heading = computed(() => {
  if (allDone.value) {
    return "You finished every module";
  }

  if (nextStep.value?.type === "lesson") {
    return nextStep.value.lesson.title;
  }

  if (nextStep.value?.type === "boss") {
    return moduleDetail.value.boss_problem.title;
  }

  return currentModule.value?.title || "Practice SQL interview patterns";
});
const meta = computed(() => {
  if (allDone.value) {
    return "Open any module to review it.";
  }

  const module = currentModule.value;

  if (!module) {
    return "A guided path through joins, grouping, CTEs and window functions.";
  }

  const place = `Module ${module.order}, ${module.title}.`;
  const step = nextStep.value;

  if (step?.type === "boss") {
    return `${place} Boss challenge.`;
  }

  if (step?.type !== "lesson") {
    return place;
  }

  const position =
    moduleDetail.value.lessons.findIndex((lesson) => lesson.id === step.lesson.id) + 1;

  return `${place} Lesson ${position} of ${moduleDetail.value.lessons.length}, about ${
    step.lesson.estimated_minutes || 10
  } minutes.`;
});
const continueTo = computed(() => {
  if (allDone.value) {
    return "/roadmap";
  }

  if (!currentModule.value) {
    return FIRST_LESSON_PATH;
  }

  const base = `/roadmap/${currentModule.value.id}`;

  if (nextStep.value?.type === "lesson") {
    return `${base}/lessons/${nextStep.value.lesson.id}`;
  }

  return nextStep.value?.type === "boss" ? `${base}/boss` : base;
});
const continueLabel = computed(() => {
  if (allDone.value) {
    return "Open roadmap";
  }

  if (nextStep.value?.type === "boss") {
    return "Open boss challenge";
  }

  return hasStarted.value ? "Continue lesson" : "Start lesson";
});

// A few modules, starting at the current one.
const previewModules = computed(() => {
  const current = modules.value.findIndex(
    (module) => module.id === currentModule.value?.id,
  );
  const start = Math.max(
    0,
    Math.min(current, modules.value.length - PREVIEW_SIZE),
  );

  return modules.value.slice(start, start + PREVIEW_SIZE);
});

function statusOf(module) {
  return getRoadmapModuleStatus(module, progress.value);
}

watch(
  () => currentModule.value?.id,
  async (moduleId) => {
    if (!moduleId) {
      return;
    }

    try {
      const data = await fetchModule(moduleId);
      moduleDetail.value = data.module;
    } catch {
      moduleDetail.value = null;
    }
  },
);

// Identifies the suggested step, so the task preview reloads only when it changes.
const stepKey = computed(() =>
  nextStep.value
    ? `${currentModule.value.id}/${nextStep.value.lesson?.id || "boss"}`
    : "",
);

// The task preview is a nicety, so a failed fetch just hides it.
watch(stepKey, async (key) => {
  task.value = null;
  const step = nextStep.value;
  const moduleId = currentModule.value?.id;

  if (!step) {
    return;
  }

  try {
    let preview;

    if (step.type === "lesson") {
      const { lesson } = await fetchLesson(moduleId, step.lesson.id);
      preview = {
        prompt: lesson.practice?.prompt,
        syntax: formatSqlForDisplay(lesson.tutorial?.syntax),
      };
    } else {
      const { boss_problem: boss } = await fetchBossProblem(moduleId);
      preview = { prompt: boss.prompt };
    }

    if (key === stepKey.value && preview.prompt) {
      task.value = preview;
    }
  } catch {
    task.value = null;
  }
});

onMounted(async () => {
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });

  try {
    roadmap.value = await fetchRoadmap();
  } catch (error) {
    errorMessage.value = error.message;
  }
});

onUnmounted(() => {
  unsubscribeProgress?.();
});
</script>

<style scoped>
h1,
h2,
p {
  margin: 0;
}

.continue-card {
  display: flex;
  flex-wrap: wrap;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.continue-main,
.continue-task {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 32px;
}

.continue-main {
  flex: 1 1 440px;
  gap: 14px;
}

.continue-main h1 {
  font-size: 30px;
  line-height: 1.2;
}

.continue-meta {
  color: var(--color-text-muted);
  font-size: 15px;
}

.continue-progress {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  max-width: 420px;
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  font-weight: 600;
}

.continue-main .actions {
  padding-top: 6px;
}

.continue-task {
  flex: 1 1 360px;
  justify-content: center;
  gap: var(--space-3);
  border-left: 1px solid var(--color-border);
  background: var(--color-surface-muted);
}

.continue-task h2 {
  font-size: var(--font-sm);
}

.continue-task p {
  color: var(--color-text-muted);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-4);
}

.stat {
  padding: var(--space-4) 20px;
}

.stat p,
.stat span {
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  font-weight: 600;
}

.stat strong {
  font-size: 26px;
}

.stat .stat-text {
  font-size: 18px;
  line-height: 39px;
}

.roadmap-preview {
  gap: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.roadmap-preview header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3) 20px;
}

.roadmap-preview header .card-title {
  font-size: 18px;
}

.roadmap-preview header a {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  color: var(--color-primary);
  font-weight: 700;
}

.preview-row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  border-top: 1px solid var(--color-border);
  padding: 14px 20px;
}

.preview-row:hover,
.preview-row.is-current {
  background: var(--color-surface-muted);
}

.preview-number {
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-weight: 600;
}

.preview-row.is-current .preview-number {
  color: var(--color-primary);
}

.preview-text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.preview-text span {
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.how-it-works {
  display: grid;
  gap: 14px;
}

.how-it-works ol {
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
}

.how-it-works li {
  position: relative;
  display: grid;
  padding-left: 36px;
  counter-increment: step;
}

.how-it-works li::before {
  position: absolute;
  top: 0;
  left: 0;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  content: counter(step);
  font-size: var(--font-xs);
  font-weight: 800;
}

.how-it-works li span {
  color: var(--color-text-muted);
}

.before-start {
  display: grid;
  gap: var(--space-1);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-md);
  background: var(--color-warning-soft);
  padding: var(--space-4) 20px;
}

.before-start h2 {
  color: var(--color-warning-text);
  font-size: var(--font-base);
}

@media (max-width: 680px) {
  .continue-main,
  .continue-task {
    flex-basis: 100%;
    padding: 20px;
  }

  .continue-main h1 {
    font-size: 22px;
  }

  .continue-main .button {
    flex: 1 1 100%;
  }

  .continue-task {
    border-top: 1px solid var(--color-border);
    border-left: 0;
  }

  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
}
</style>
