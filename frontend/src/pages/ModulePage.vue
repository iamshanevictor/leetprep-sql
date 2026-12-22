<template>
  <section class="page module-page">
    <LoadingState v-if="isLoading" message="Loading module..." />
    <ErrorState v-else-if="errorMessage" title="Could not load module" :message="errorMessage" />
    <template v-else>
      <nav class="crumbs" aria-label="Breadcrumb">
        <RouterLink to="/roadmap">Roadmap</RouterLink>
        <span aria-hidden="true">/</span>
        <span>Module {{ moduleData.order }}</span>
      </nav>

      <header class="page-header">
        <p class="page-eyebrow">
          Module {{ moduleData.order }}
          {{ roadmapModules.length ? `of ${roadmapModules.length}` : "" }}
        </p>
        <h1 class="page-title">{{ moduleData.title }}</h1>
        <p class="page-subtitle">{{ moduleData.goal }}</p>
      </header>

      <section v-if="earlierModule" class="order-notice">
        <h2>Suggested order</h2>
        <p>
          Modules build on each other, but you can start anywhere.
          <RouterLink :to="`/roadmap/${earlierModule.id}`">
            Start with {{ earlierModule.title }}
          </RouterLink>
        </p>
      </section>

      <div class="split">
        <div class="split-main">
          <section class="lesson-section">
            <h2 class="card-title">Lessons</h2>
            <ol v-if="moduleData.lessons.length">
              <li v-for="(lesson, index) in moduleData.lessons" :key="lesson.id">
                <LessonCard
                  :lesson="lesson"
                  :index="index"
                  :status="getLessonStatus(moduleData.id, lesson.id, progress)"
                  :recommended="lesson.id === recommendedLessonId"
                />
              </li>
            </ol>
            <p v-else class="muted no-lessons">
              Lessons for this module will be added later.
            </p>
          </section>

          <BossProblemCard
            :module="moduleData"
            :module-id="moduleData.id"
            :boss-problem="moduleData.boss_problem"
            :status="getBossStatus(moduleData.id, progress)"
            :lessons-remaining="Boolean(recommendedLessonId)"
          />
        </div>

        <aside class="split-side">
          <section class="card side-card">
            <h2 class="card-title">Module progress</h2>
            <ProgressBar :value="completedSteps" :max="totalSteps" label="Module steps completed" />
            <p class="muted">
              {{ completedSteps }} of {{ totalSteps }} steps.
              <template v-if="minutesLeft">
                About {{ minutesLeft }} minutes of lessons left.
              </template>
            </p>
          </section>

          <section v-if="moduleData.concepts?.length" class="card side-card">
            <h2 class="card-title">Concepts</h2>
            <div class="chip-list">
              <ConceptBadge
                v-for="concept in moduleData.concepts"
                :key="concept"
                :concept="concept"
              />
            </div>
          </section>

          <section v-if="moduleData.difficulty" class="card side-card">
            <h2 class="card-title">Difficulty</h2>
            <p class="muted">{{ moduleData.difficulty }}</p>
          </section>

          <section v-if="buildsOnModules.length" class="card side-card">
            <h2 class="card-title">Builds on</h2>
            <ul>
              <li v-for="related in buildsOnModules" :key="related.id">
                <RouterLink :to="`/roadmap/${related.id}`">{{ related.title }}</RouterLink>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import { fetchModule, fetchRoadmap, prefetchModule } from "../api/roadmap";
import BossProblemCard from "../components/roadmap/BossProblemCard.vue";
import LessonCard from "../components/roadmap/LessonCard.vue";
import ConceptBadge from "../components/ui/ConceptBadge.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import ProgressBar from "../components/ui/ProgressBar.vue";
import {
  getBossStatus,
  getLessonStatus,
  getRecommendedLesson,
  getRecommendedModule,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";

const route = useRoute();
const moduleData = ref(null);
const roadmapModules = ref([]);
const isLoading = ref(true);
const errorMessage = ref("");
const progress = ref(loadProgress());
let unsubscribeProgress = null;

const buildsOnModules = computed(() =>
  (moduleData.value?.builds_on_modules || []).map((moduleId) => ({
    id: moduleId,
    title:
      roadmapModules.value.find((module) => module.id === moduleId)?.title ||
      formatModuleName(moduleId),
  })),
);
const earlierModule = computed(() => {
  const recommended = getRecommendedModule(roadmapModules.value, progress.value);

  return recommended && recommended.order < moduleData.value?.order ? recommended : null;
});
const recommendedLessonId = computed(
  () => getRecommendedLesson(moduleData.value, progress.value)?.id,
);
const unfinishedLessons = computed(() =>
  (moduleData.value?.lessons || []).filter(
    (lesson) =>
      getLessonStatus(moduleData.value.id, lesson.id, progress.value) !== "Completed",
  ),
);
const totalSteps = computed(
  () =>
    (moduleData.value?.lessons?.length || 0) + (moduleData.value?.boss_problem ? 1 : 0),
);
const completedSteps = computed(() => {
  if (!moduleData.value) {
    return 0;
  }

  const lessons =
    (moduleData.value.lessons?.length || 0) - unfinishedLessons.value.length;
  const boss =
    getBossStatus(moduleData.value.id, progress.value) === "Completed" ? 1 : 0;

  return lessons + boss;
});
const minutesLeft = computed(() =>
  unfinishedLessons.value.reduce(
    (total, lesson) => total + (lesson.estimated_minutes || 10),
    0,
  ),
);

onMounted(async () => {
  unsubscribeProgress = subscribeProgress((nextProgress) => {
    progress.value = nextProgress;
  });

  try {
    const roadmap = await fetchRoadmap();
    roadmapModules.value = roadmap.modules || [];
    roadmapModules.value.forEach((roadmapModule) => {
      prefetchModule(roadmapModule.id);
    });
  } catch {
    roadmapModules.value = [];
  }
});

watch(
  () => route.params.moduleId,
  async () => {
    await loadModule();
  },
  { immediate: true },
);

onUnmounted(() => {
  unsubscribeProgress?.();
});

async function loadModule() {
  isLoading.value = true;
  errorMessage.value = "";

  try {
    const data = await fetchModule(route.params.moduleId);
    moduleData.value = data.module;
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isLoading.value = false;
  }
}

function formatModuleName(moduleId) {
  return moduleId
    .replace(/^module_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
</script>

<style scoped>
h2,
p {
  margin: 0;
}

.crumbs {
  display: flex;
  gap: var(--space-2);
  color: var(--color-text-muted);
  font-weight: 600;
}

.crumbs a {
  color: var(--color-primary);
}

.order-notice {
  display: grid;
  gap: var(--space-1);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  background: var(--color-primary-soft);
  padding: var(--space-4) 20px;
}

.order-notice h2 {
  font-size: var(--font-md);
}

.order-notice a {
  color: var(--color-primary);
  font-weight: 800;
}

.lesson-section {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.lesson-section > h2 {
  padding: var(--space-4) 20px;
  font-size: 18px;
}

ol,
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.lesson-section li {
  border-top: 1px solid var(--color-border);
}

.no-lessons {
  border-top: 1px solid var(--color-border);
  padding: var(--space-4) 20px;
}

.side-card {
  display: grid;
  gap: 10px;
}

.side-card ul {
  display: grid;
  gap: var(--space-2);
}

.side-card a {
  color: var(--color-primary);
  font-weight: 700;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
