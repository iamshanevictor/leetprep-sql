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
      @run="runQuery"
      @submit="submitQuery"
      @reset="resetWorkspace"
    >
      <template #material>
        <span class="badge badge-medium">Final challenge</span>
        <h1>{{ bossProblem.title }}</h1>

        <div v-if="nextIncompleteLesson" class="suggestion">
          <p>We suggest finishing the lessons first.</p>
          <RouterLink
            class="button"
            :to="`/roadmap/${route.params.moduleId}/lessons/${nextIncompleteLesson.id}`"
          >
            Go to the next lesson
          </RouterLink>
        </div>

        <section v-if="bossProblem.concepts?.length">
          <h2>Required concepts</h2>
          <div class="chip-list">
            <ConceptBadge
              v-for="concept in bossProblem.concepts"
              :key="concept"
              :concept="concept"
            />
          </div>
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
        <RouterLink class="button button-primary" to="/roadmap">Back to roadmap</RouterLink>
      </template>
    </WorkspaceShell>
  </section>
</template>

<script setup>
import { computed } from "vue";

import WorkspaceHeader from "../components/learning/WorkspaceHeader.vue";
import WorkspaceShell from "../components/learning/WorkspaceShell.vue";
import ConceptBadge from "../components/ui/ConceptBadge.vue";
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
  margin: var(--space-3);
}

h1,
h2,
p {
  margin: 0;
}

h1 {
  font-size: 22px;
  line-height: 1.25;
}

h2 {
  margin-bottom: var(--space-2);
  font-size: var(--font-base);
}

.badge {
  justify-self: start;
}

.suggestion {
  display: grid;
  justify-items: start;
  gap: var(--space-2);
  border: 1px solid var(--color-warning-border);
  border-radius: var(--radius-sm);
  background: var(--color-warning-soft);
  padding: 12px 14px;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

ul {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding-left: 18px;
  color: var(--color-text-muted);
}
</style>
