<template>
  <section class="workspace-page">
    <WorkspaceHeader
      :module-id="route.params.moduleId || ''"
      :module-data="moduleData"
      :current="route.params.lessonId || ''"
    />

    <LoadingState v-if="isLoading" class="workspace-state" message="Loading lesson..." />
    <ErrorState
      v-else-if="errorMessage"
      class="workspace-state"
      title="Could not load lesson"
      :message="errorMessage"
    />

    <WorkspaceShell
      v-else
      :key="`${lesson.module_id}/${lesson.id}`"
      v-model:query="query"
      material-label="Lesson"
      :prompt="lesson.practice.prompt"
      :order-matters="Boolean(lesson.practice.order_matters)"
      :schema="lesson.schema"
      :seed-data="lesson.seed_data"
      :hints="lesson.hints"
      :sample-result="lesson.expected_result"
      :user-result="userResult"
      :expected-result="expectedResult"
      :feedback="feedback"
      :is-running="isRunning"
      :is-submitting="isSubmitting"
      @run="runQuery"
      @submit="submitQuery"
      @reset="resetWorkspace"
    >
      <template #material>
        <h1>{{ lesson.title }}</h1>
        <p class="muted">{{ lesson.learning_objective }}</p>
        <div class="lesson-facts">
          <ConceptBadge v-for="concept in lesson.concepts" :key="concept" :concept="concept" />
          <span v-if="lesson.estimated_minutes" class="muted">
            About {{ lesson.estimated_minutes }} min
          </span>
        </div>
        <TutorialPanel :tutorial="lesson.tutorial" />
        <GuidedExamplePanel :guided-example="lesson.guided_example" />
        <nav class="lesson-pager" aria-label="Previous and next lesson">
          <RouterLink
            v-if="previousLesson"
            class="button"
            :to="`/roadmap/${route.params.moduleId}/lessons/${previousLesson.id}`"
          >
            Previous lesson
          </RouterLink>
          <RouterLink
            v-if="nextLesson"
            class="button next"
            :to="`/roadmap/${route.params.moduleId}/lessons/${nextLesson.id}`"
          >
            Next lesson
          </RouterLink>
        </nav>
      </template>

      <template #success-action>
        <RouterLink
          v-if="nextLesson"
          class="button button-primary"
          :to="`/roadmap/${route.params.moduleId}/lessons/${nextLesson.id}`"
        >
          Continue to next lesson
        </RouterLink>
        <RouterLink
          v-else-if="moduleData?.boss_problem"
          class="button button-primary"
          :to="`/roadmap/${route.params.moduleId}/boss`"
        >
          Start boss challenge
        </RouterLink>
      </template>
    </WorkspaceShell>
  </section>
</template>

<script setup>
import GuidedExamplePanel from "../components/learning/GuidedExamplePanel.vue";
import TutorialPanel from "../components/learning/TutorialPanel.vue";
import WorkspaceHeader from "../components/learning/WorkspaceHeader.vue";
import WorkspaceShell from "../components/learning/WorkspaceShell.vue";
import ConceptBadge from "../components/ui/ConceptBadge.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import { useLessonWorkspace } from "../composables/useLessonWorkspace";

const {
  route,
  lesson,
  moduleData,
  query,
  userResult,
  expectedResult,
  feedback,
  isLoading,
  isRunning,
  isSubmitting,
  errorMessage,
  previousLesson,
  nextLesson,
  runQuery,
  submitQuery,
  resetWorkspace,
} = useLessonWorkspace();
</script>

<style scoped>
.workspace-page {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.workspace-state {
  margin: var(--space-3);
}

h1 {
  margin: 0;
  font-size: 22px;
  line-height: 1.25;
}

p {
  margin: 0;
}

.lesson-facts,
.lesson-pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.lesson-facts {
  font-size: var(--font-xs);
  font-weight: 700;
}

.lesson-pager .next {
  margin-left: auto;
}
</style>
