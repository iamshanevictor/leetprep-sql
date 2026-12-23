<template>
  <section class="workspace-page">
    <WorkspaceHeader
      :module-id="route.params.moduleId || ''"
      :module-data="moduleData"
      current="boss"
    />

    <LoadingState v-if="isLoading" class="workspace-state" message="Loading boss problem..." />
    <ErrorState
      v-else-if="errorMessage"
      class="workspace-state"
      title="Could not load boss problem"
      :message="errorMessage"
    />

    <WorkspaceShell
      v-else
      :key="route.params.moduleId"
      v-model:query="query"
      material-label="Challenge"
      task-label="Boss challenge"
      task-first
      success-label="Challenge solved"
      :prompt="bossProblem.prompt"
      placeholder="WITH ... AS (...)&#10;SELECT ...;"
      :schema="bossProblem.schema"
      :seed-data="bossProblem.seed_data"
      :hints="bossProblem.hints"
      :sample-result="bossProblem.expected_result"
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
      <template #material>
        <h1>{{ bossProblem.title }}</h1>

        <div v-if="nextIncompleteLesson" class="suggestion">
          <p>We suggest finishing the lessons first.</p>
          <RouterLink
            class="link-button"
            :to="`/roadmap/${route.params.moduleId}/lessons/${nextIncompleteLesson.id}`"
          >
            Go to the next lesson
          </RouterLink>
        </div>

        <section v-if="bossProblem.concepts?.length">
          <h2>Required concepts</h2>
          <p class="mono muted">{{ bossProblem.concepts.join(", ") }}</p>
        </section>

        <section v-if="prerequisites.length">
          <h2>Prerequisites</h2>
          <ul>
            <li v-for="prerequisite in prerequisites" :key="prerequisite">
              {{ prerequisite }}
            </li>
          </ul>
        </section>

        <section v-if="bossProblem.common_mistakes?.length">
          <h2>Common mistakes</h2>
          <ul>
            <li v-for="mistake in bossProblem.common_mistakes" :key="mistake">
              {{ mistake }}
            </li>
          </ul>
        </section>
      </template>

      <template #success-action>
        <RouterLink class="button button-primary" :to="`/roadmap/${route.params.moduleId}`">
          Back to all topics
        </RouterLink>
      </template>
    </WorkspaceShell>
  </section>
</template>

<script setup>
import { computed } from "vue";

import WorkspaceHeader from "../components/learning/WorkspaceHeader.vue";
import WorkspaceShell from "../components/learning/WorkspaceShell.vue";
import ErrorState from "../components/ui/ErrorState.vue";
import LoadingState from "../components/ui/LoadingState.vue";
import { useBossWorkspace } from "../composables/useBossWorkspace";

const {
  route,
  bossProblem,
  moduleData,
  query,
  userResult,
  expectedResult,
  feedback,
  isLoading,
  isRunning,
  isSubmitting,
  errorMessage,
  nextIncompleteLesson,
  runQuery,
  submitQuery,
  resetWorkspace,
  solutionAvailable,
  solution,
  solutionError,
  showSolution,
} = useBossWorkspace();

const prerequisites = computed(() =>
  (bossProblem.value?.prerequisites || []).map(
    (lessonId) =>
      moduleData.value?.lessons?.find((lesson) => lesson.id === lessonId)?.title ||
      lessonId,
  ),
);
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

h1,
h2,
p {
  margin: 0;
}

h1 {
  font-size: var(--font-title);
  font-weight: 600;
  line-height: 1.3;
}

h2 {
  margin-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-sm);
  font-weight: 500;
}

ul {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding-left: 18px;
}
</style>
