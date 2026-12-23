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
      :solution-available="solutionAvailable"
      :solution="solution"
      :solution-error="solutionError"
      @show-solution="showSolution"
      @run="runQuery"
      @submit="submitQuery"
      @reset="resetWorkspace"
    >
      <template #material="{ runExample, busy }">
        <h1>{{ lesson.title }}</h1>
        <TutorialPanel
          :tutorial="lesson.tutorial"
          :example-query="lesson.guided_example.solution_query"
        />
        <GuidedExamplePanel
          :guided-example="lesson.guided_example"
          :busy="busy"
          @run="runExample"
        />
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
  nextLesson,
  runQuery,
  submitQuery,
  resetWorkspace,
  solutionAvailable,
  solution,
  solutionError,
  showSolution,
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
  margin: var(--space-4);
}

h1 {
  margin: 0;
  font-size: var(--font-title);
  font-weight: 600;
  line-height: 1.3;
}
</style>
