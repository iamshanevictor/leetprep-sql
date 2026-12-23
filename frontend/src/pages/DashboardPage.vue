<template>
  <section class="dashboard-page">
    <ErrorState
      v-if="errorMessage"
      title="Dashboard data is partial"
      :message="errorMessage"
    />

    <div class="next-up">
      <section class="next-step" aria-label="Continue learning">
        <h1 class="page-title">{{ heading }}</h1>
        <p class="next-meta">{{ meta }}</p>
        <RouterLink class="button button-primary" :to="continueTo">
          {{ continueLabel }}
        </RouterLink>
      </section>

      <section v-if="task" class="next-task" aria-label="Your next practice task">
        <p class="task-prompt">{{ task.prompt }}</p>
        <template v-if="task.table">
          <ResultTable :columns="task.table.columns" :rows="task.table.rows" />
          <p class="table-caption">
            {{ task.table.name }}, {{ task.table.count }}.
            <template v-if="task.table.others">Also uses {{ task.table.others }}.</template>
          </p>
        </template>
      </section>
    </div>

    <section v-if="strip.length" class="progress" aria-label="Your progress">
      <div class="progress-head">
        <p>
          <strong>{{ solvedTotal }} of {{ exerciseTotal }}</strong>
          <span class="muted"> exercises solved</span>
        </p>
        <RouterLink class="text-link" to="/roadmap">See the roadmap</RouterLink>
      </div>
      <ol class="strip">
        <li
          v-for="item in strip"
          :key="item.module.id"
          :style="{ flexGrow: item.marks.length }"
        >
          <RouterLink
            :to="`/roadmap/${item.module.id}`"
            :title="item.module.title"
            :aria-label="`Module ${item.module.order}, ${item.module.title}: ${item.solved} of ${item.marks.length} solved`"
          >
            <ProgressMarks
              :marks="item.marks"
              :current="item.module.id === currentModule?.id"
            />
            <span class="strip-number">
              {{ String(item.module.order).padStart(2, "0") }}
            </span>
          </RouterLink>
        </li>
      </ol>
      <p class="progress-note">
        One mark per exercise. The rounded mark is the module's boss challenge. Saved
        in this browser.
      </p>
    </section>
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
import ResultTable from "../components/learning/ResultTable.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import ProgressMarks from "../components/ui/ProgressMarks.vue";
import {
  getProgressSummary,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";
import { pickContinueModule, pickNextStep } from "../utils/learningPath";
import { countSolved, moduleMarks } from "../utils/progressMarks";

const PREVIEW_ROWS = 5;
const FIRST_LESSON_PATH =
  "/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg";

const roadmap = ref(null);
const moduleDetail = ref(null);
const task = ref(null);
const errorMessage = ref("");
const progress = ref(loadProgress());
let unsubscribeProgress = null;

const modules = computed(() => roadmap.value?.modules || []);
const summary = computed(() => getProgressSummary(modules.value, progress.value));
const strip = computed(() =>
  modules.value.map((module) => {
    const marks = moduleMarks(module, progress.value);

    return { module, marks, solved: countSolved(marks) };
  }),
);
const solvedTotal = computed(() =>
  strip.value.reduce((total, item) => total + item.solved, 0),
);
const exerciseTotal = computed(() =>
  strip.value.reduce((total, item) => total + item.marks.length, 0),
);

const currentModule = computed(() => pickContinueModule(modules.value, progress.value));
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

  const step = nextStep.value;

  if (step?.type === "boss") {
    return `Module ${module.order}, boss challenge.`;
  }

  if (step?.type !== "lesson") {
    return `Module ${module.order}, ${module.title}.`;
  }

  const position =
    moduleDetail.value.lessons.findIndex((lesson) => lesson.id === step.lesson.id) + 1;

  return `Module ${module.order}, lesson ${position}. About ${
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

// The first table of the next exercise, so there is real data to look at.
function tablePreview(content) {
  const table = content.schema?.[0];
  const name = table?.table_name;
  const rows = content.seed_data?.[name] || [];

  if (!rows.length) {
    return null;
  }

  const shown = rows.slice(0, PREVIEW_ROWS);
  const others = content.schema.slice(1).map((other) => other.table_name);

  return {
    name,
    columns: Object.keys(table.columns),
    rows: shown,
    count:
      shown.length < rows.length
        ? `${shown.length} of ${rows.length} rows`
        : `${rows.length} ${rows.length === 1 ? "row" : "rows"}`,
    others: others.join(", "),
  };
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
      preview = { prompt: lesson.practice?.prompt, table: tablePreview(lesson) };
    } else {
      const { boss_problem: boss } = await fetchBossProblem(moduleId);
      preview = { prompt: boss.prompt, table: tablePreview(boss) };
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
p {
  margin: 0;
}

.next-up {
  display: flex;
  flex-wrap: wrap;
  gap: 56px 96px;
  align-items: flex-start;
  padding-top: 24px;
}

.next-step {
  display: flex;
  flex: 1 1 420px;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  min-width: 0;
}

.next-meta {
  margin-bottom: 20px;
  color: var(--color-text-muted);
  font-size: var(--font-md);
}

.next-step .button {
  min-height: 48px;
  padding: 0 28px;
}

.next-task {
  display: grid;
  flex: 1 1 400px;
  gap: var(--space-3);
  min-width: 0;
}

.task-prompt {
  margin-bottom: var(--space-3);
  font-size: var(--font-lg);
  line-height: 1.45;
}

.table-caption,
.progress-note {
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.progress {
  margin-top: 104px;
}

.progress-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 24px;
  margin-bottom: var(--space-3);
}

.progress-head strong {
  font-weight: 500;
}

.strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) 16px;
  margin: 0 0 var(--space-4);
  padding: 0;
  list-style: none;
}

.strip li {
  flex-basis: 0;
  min-width: 80px;
}

.strip a {
  --mark-grow: 1;
  --mark-width: 0px;
  --mark-height: 28px;
  display: grid;
  gap: var(--space-2);
}

.strip a:hover .strip-number {
  color: var(--color-primary);
}

.strip-number {
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: var(--font-xs);
}

@media (max-width: 680px) {
  .next-up {
    gap: 40px;
    padding-top: 0;
  }

  .next-step,
  .next-task {
    flex-basis: 100%;
  }

  .next-step .button {
    align-self: stretch;
  }

  .progress {
    margin-top: 56px;
  }
}
</style>
