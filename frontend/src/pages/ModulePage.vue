<template>
  <section class="page module-page">
    <LoadingState v-if="isLoading" message="Loading module..." />
    <ErrorState v-else-if="errorMessage" title="Could not load module" :message="errorMessage" />
    <template v-else>
      <header class="page-header">
        <nav class="crumbs" aria-label="Breadcrumb">
          <RouterLink class="text-link" to="/roadmap">Roadmap</RouterLink>
          <span aria-hidden="true">/</span>
          <span>
            Module {{ moduleData.order }}
            {{ roadmapModules.length ? `of ${roadmapModules.length}` : "" }}
          </span>
        </nav>
        <h1 class="page-title">{{ moduleData.title }}</h1>
        <p class="page-subtitle">{{ moduleData.goal }}</p>
        <div class="module-progress">
          <ProgressMarks :marks="marks" :current="Boolean(recommendedLessonId)" />
          <span>
            {{ countSolved(marks) }} of {{ marks.length }} solved.
            <template v-if="minutesLeft">
              About {{ minutesLeft }} minutes of lessons left.
            </template>
          </span>
        </div>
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

      <section class="exercises">
        <h2>Lessons</h2>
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
        <p v-else class="muted">Lessons for this module will be added later.</p>
        <BossProblemCard
          :module="moduleData"
          :module-id="moduleData.id"
          :boss-problem="moduleData.boss_problem"
          :status="getBossStatus(moduleData.id, progress)"
          :lessons-remaining="Boolean(recommendedLessonId)"
        />
      </section>

      <dl class="module-facts">
        <template v-if="moduleData.concepts?.length">
          <dt>Concepts</dt>
          <dd class="mono">{{ moduleData.concepts.join(", ") }}</dd>
        </template>
        <template v-if="moduleData.difficulty">
          <dt>Difficulty</dt>
          <dd>{{ moduleData.difficulty }}</dd>
        </template>
        <template v-if="buildsOnModules.length">
          <dt>Builds on</dt>
          <dd>
            <RouterLink
              v-for="related in buildsOnModules"
              :key="related.id"
              class="text-link related"
              :to="`/roadmap/${related.id}`"
            >
              {{ related.title }}
            </RouterLink>
          </dd>
        </template>
      </dl>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import { fetchModule, fetchRoadmap, prefetchModule } from "../api/roadmap";
import BossProblemCard from "../components/roadmap/BossProblemCard.vue";
import LessonCard from "../components/roadmap/LessonCard.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import ProgressMarks from "../components/ui/ProgressMarks.vue";
import {
  getBossStatus,
  getLessonStatus,
  getRecommendedLesson,
  getRecommendedModule,
  loadProgress,
  subscribeProgress,
} from "../services/progressStorage";
import { countSolved, moduleMarks } from "../utils/progressMarks";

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
const marks = computed(() =>
  moduleData.value ? moduleMarks(moduleData.value, progress.value) : [],
);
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
.module-page {
  width: 100%;
  max-width: 820px;
}

h2,
p {
  margin: 0;
}

h2 {
  font-size: var(--font-md);
  font-weight: 500;
}

.crumbs {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.module-progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

.order-notice {
  display: grid;
  gap: var(--space-1);
}

.order-notice a {
  color: var(--color-primary);
}

.exercises > h2 {
  border-bottom: 1px solid var(--color-text);
  padding-bottom: var(--space-2);
}

ol {
  margin: 0;
  padding: 0;
  list-style: none;
}

.module-facts {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr);
  gap: var(--space-3) var(--space-4);
  margin: 0;
}

dt {
  color: var(--color-text-muted);
  font-size: var(--font-sm);
}

dd {
  margin: 0;
}

.related {
  display: flex;
  min-height: 24px;
}
</style>
