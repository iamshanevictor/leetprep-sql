import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import {
  fetchBossProblem,
  fetchBossSolution,
  fetchModule,
  runBossQuery,
  submitBossQuery,
} from "../api/roadmap";
import {
  getBossKey,
  getBossStatus,
  getDraftQuery,
  getRecommendedLesson,
  loadProgress,
  markBossComplete,
  saveDraftQuery,
  setLastVisited,
  subscribeProgress,
} from "../services/progressStorage";
import { describeRun } from "../utils/describeRun";
import { useSolution } from "./useSolution";

export function useBossWorkspace() {
  const route = useRoute();
  const bossProblem = ref(null);
  const moduleData = ref(null);
  const query = ref("");
  const userResult = ref(null);
  const expectedResult = ref(null);
  const feedback = ref({ status: "neutral", message: "" });
  const isLoading = ref(true);
  const isRunning = ref(false);
  const isSubmitting = ref(false);
  const errorMessage = ref("");
  const progress = ref(loadProgress());
  let unsubscribeProgress = null;
  const {
    solutionAvailable,
    solution,
    solutionError,
    resetSolution,
    recordSubmission,
    showSolution,
  } = useSolution(() => fetchBossSolution(route.params.moduleId));

  const contentKey = computed(() => getBossKey(route.params.moduleId));
  const nextIncompleteLesson = computed(() =>
    getRecommendedLesson(moduleData.value, progress.value),
  );

  onMounted(async () => {
    unsubscribeProgress = subscribeProgress((nextProgress) => {
      progress.value = nextProgress;
    });
    await loadBossPage();
  });

  onUnmounted(() => {
    unsubscribeProgress?.();
  });

  watch(
    () => route.params.moduleId,
    async () => {
      await loadBossPage();
    },
  );

  watch(query, (nextQuery) => {
    if (bossProblem.value) {
      saveDraftQuery(contentKey.value, nextQuery);
    }
  });

  async function loadBossPage() {
    isLoading.value = true;
    errorMessage.value = "";
    bossProblem.value = null;
    query.value = "";
    userResult.value = null;
    expectedResult.value = null;
    feedback.value = { status: "neutral", message: "" };
    resetSolution(
      contentKey.value,
      getBossStatus(route.params.moduleId) === "Completed",
    );

    try {
      const [moduleResponse, data] = await Promise.all([
        fetchModule(route.params.moduleId),
        fetchBossProblem(route.params.moduleId),
      ]);
      moduleData.value = moduleResponse.module;
      bossProblem.value = data.boss_problem;
      query.value = getDraftQuery(contentKey.value);
      setLastVisited({
        type: "boss",
        moduleId: route.params.moduleId,
        title: data.boss_problem.title,
        path: route.fullPath,
      });
    } catch (error) {
      errorMessage.value = error.message;
    } finally {
      isLoading.value = false;
    }
  }

  async function runQuery() {
    isRunning.value = true;
    expectedResult.value = null;
    feedback.value = { status: "neutral", message: "Running your query..." };

    try {
      const data = await runBossQuery(route.params.moduleId, query.value);
      userResult.value = data.result;
      feedback.value = {
        status: "ran",
        message: describeRun(data.result),
      };
    } catch (error) {
      feedback.value = {
        status: "error",
        message: "The query could not run.",
        error: error.message,
      };
    } finally {
      isRunning.value = false;
    }
  }

  async function submitQuery() {
    isSubmitting.value = true;
    feedback.value = { status: "neutral", message: "Checking your answer..." };
    const submittedKey = contentKey.value;
    const submittedQuery = query.value;

    try {
      const data = await submitBossQuery(route.params.moduleId, query.value);
      recordSubmission(submittedKey, submittedQuery, data.is_correct);
      userResult.value = data.user_result;
      expectedResult.value = data.expected_result;
      feedback.value = {
        status: data.is_correct ? "success" : "incorrect",
        message: data.feedback,
        error: data.error || "",
      };

      if (data.is_correct) {
        markBossComplete(route.params.moduleId);
      }
    } catch (error) {
      feedback.value = {
        status: "error",
        message: "The submission could not be checked.",
        error: error.message,
      };
    } finally {
      isSubmitting.value = false;
    }
  }

  // Ctrl+Z in the editor brings the cleared query back.
  function resetWorkspace() {
    query.value = "";
    userResult.value = null;
    expectedResult.value = null;
    feedback.value = { status: "neutral", message: "" };
  }

  return {
    solutionAvailable,
    solution,
    solutionError,
    showSolution,
    resetWorkspace,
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
    progress,
    runQuery,
    submitQuery,
  };
}
