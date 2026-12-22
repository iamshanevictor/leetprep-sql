<template>
  <section class="page roadmap-page">
    <LoadingState v-if="isLoading" message="Loading roadmap..." />
    <ErrorState v-else-if="errorMessage" title="Could not load roadmap" :message="errorMessage" />
    <EmptyState
      v-else-if="!modules.length"
      title="Roadmap modules have not been added yet."
      message="Add module metadata in the backend roadmap JSON to start building the path."
    />
    <div v-else class="split">
      <div class="split-main path-column">
        <header class="page-header">
          <p class="page-eyebrow">Guided path</p>
          <h1 class="page-title">SQL Learning Roadmap</h1>
          <p class="page-subtitle">
            {{ roadmap.description || "Build SQL skills one pattern at a time." }}
          </p>
        </header>

        <ol class="path">
          <li
            v-for="module in modules"
            :key="module.id"
            class="path-step"
            :class="{
              'is-recommended': module.id === recommendedModuleId,
              'is-complete': statusOf(module) === 'Completed',
            }"
          >
            <div class="path-marker" aria-hidden="true">
              <span class="path-number">{{ String(module.order).padStart(2, "0") }}</span>
              <span class="path-line" />
            </div>
            <RoadmapModuleCard
              :module="module"
              :status="statusOf(module)"
              :completed-lessons="getCompletedLessonCount(module.id, progress)"
              :recommended="module.id === recommendedModuleId"
              @mouseenter="prefetchModule(module.id)"
              @focus="prefetchModule(module.id)"
            />
          </li>
        </ol>
      </div>

      <aside class="split-side summary">
        <section class="card">
          <h2 class="card-title">Overall progress</h2>
          <p class="summary-count">
            {{ progressSummary.completedLessons }} <span>of {{ lessonCount }} lessons</span>
          </p>
          <ProgressBar
            :value="progressSummary.completedLessons"
            :max="lessonCount"
            label="Lessons completed"
          />
          <p class="muted">
            {{ progressSummary.completedModules }} of {{ modules.length }} modules complete.
            Saved in this browser, no account required.
          </p>
        </section>
      </aside>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";

import { fetchRoadmap, prefetchModule } from "../api/roadmap";
import RoadmapModuleCard from "../components/roadmap/RoadmapModuleCard.vue";
import EmptyState from "../components/ui/EmptyState.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import ProgressBar from "../components/ui/ProgressBar.vue";
import {
  getCompletedLessonCount,
  getProgressSummary,
  getRecommendedModule,
  getRoadmapModuleStatus,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";

const roadmap = ref(null);
const isLoading = ref(true);
const errorMessage = ref("");
const progress = ref(loadProgress());
let unsubscribeProgress = null;

const modules = computed(() => roadmap.value?.modules || []);
const lessonCount = computed(() =>
  modules.value.reduce((total, module) => total + (module.lessons_count || 0), 0),
);
const progressSummary = computed(() => getProgressSummary(modules.value, progress.value));
const recommendedModuleId = computed(
  () => getRecommendedModule(modules.value, progress.value)?.id,
);

function statusOf(module) {
  return getRoadmapModuleStatus(module, progress.value);
}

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
.path-column {
  gap: 20px;
}

.path {
  margin: 0;
  padding: 0;
  list-style: none;
}

.path-step {
  display: flex;
  gap: var(--space-4);
}

.path-marker {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
}

.path-number {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 2px solid var(--color-border-strong);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-weight: 600;
}

.path-line {
  flex: 1;
  width: 2px;
  background: var(--color-border);
}

.path-step:last-child .path-line {
  display: none;
}

.path-step.is-complete .path-number {
  border-color: var(--color-success);
  background: var(--color-success-soft);
  color: var(--color-success);
}

.path-step.is-recommended .path-number {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.summary {
  position: sticky;
  top: 80px;
}

.summary .card {
  display: grid;
  gap: 10px;
}

.summary p {
  margin: 0;
}

.summary-count {
  font-size: 30px;
  font-weight: 800;
}

.summary-count span {
  color: var(--color-text-muted);
  font-size: var(--font-base);
  font-weight: 600;
}

@media (max-width: 920px) {
  .summary {
    position: static;
  }
}

@media (max-width: 560px) {
  .path-marker {
    display: none;
  }
}
</style>
