import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import {
  fetchLesson,
  fetchLessonSolution,
  fetchModule,
  prefetchBossProblem,
  prefetchLesson,
  runLessonQuery,
  submitLessonQuery,
} from "../api/roadmap";
import {
  getDraftQuery,
  getLessonKey,
  getLessonStatus,
  markLessonComplete,
  saveDraftQuery,
  setLastVisited,
} from "../services/progressStorage";
import { describeRun } from "../utils/describeRun";
import { useSolution } from "./useSolution";

export function useLessonWorkspace() {
  const route = useRoute();
  const lesson = ref(null);
  const moduleData = ref(null);
  const query = ref("");
  const userResult = ref(null);
  const expectedResult = ref(null);
  const feedback = ref({ status: "neutral", message: "" });
  const isLoading = ref(true);
  const isRunning = ref(false);
  const isSubmitting = ref(false);
  const errorMessage = ref("");
  const {
    solutionAvailable,
    solution,
    solutionError,
    resetSolution,
    recordSubmission,
    showSolution,
  } = useSolution(() =>
    fetchLessonSolution(route.params.moduleId, route.params.lessonId),
  );

  const contentKey = computed(() =>
    getLessonKey(route.params.moduleId, route.params.lessonId),
  );
  const currentLessonIndex = computed(() =>
    (moduleData.value?.lessons || []).findIndex(
      (moduleLesson) => moduleLesson.id === route.params.lessonId,
    ),
  );
  const previousLesson = computed(() => {
    if (currentLessonIndex.value <= 0) {
      return null;
    }

    return moduleData.value.lessons[currentLessonIndex.value - 1];
  });
  const nextLesson = computed(() => {
    if (
      currentLessonIndex.value < 0 ||
      currentLessonIndex.value >= (moduleData.value?.lessons || []).length - 1
    ) {
      return null;
    }

    return moduleData.value.lessons[currentLessonIndex.value + 1];
  });
  onMounted(loadModuleContext);

  watch(
    () => [route.params.moduleId, route.params.lessonId],
    async () => {
      await loadLesson();
    },
    { immediate: true },
  );

  watch(() => route.params.moduleId, loadModuleContext);

  watch(query, (nextQuery) => {
    saveDraftQuery(contentKey.value, nextQuery);
  });

  async function loadModuleContext() {
    try {
      const data = await fetchModule(route.params.moduleId);
      moduleData.value = data.module;
    } catch {
      moduleData.value = null;
    }
  }

  async function loadLesson() {
    isLoading.value = true;
    errorMessage.value = "";
    userResult.value = null;
    expectedResult.value = null;
    feedback.value = { status: "neutral", message: "" };
    resetSolution(
      contentKey.value,
      getLessonStatus(route.params.moduleId, route.params.lessonId) === "Completed",
    );

    try {
      const data = await fetchLesson(route.params.moduleId, route.params.lessonId);
      lesson.value = data.lesson;
      query.value = getDraftQuery(contentKey.value);
      setLastVisited({
        type: "lesson",
        moduleId: route.params.moduleId,
        lessonId: route.params.lessonId,
        title: data.lesson.title,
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
      const data = await runLessonQuery(
        route.params.moduleId,
        route.params.lessonId,
        query.value,
      );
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
      const data = await submitLessonQuery(
        route.params.moduleId,
        route.params.lessonId,
        query.value,
      );

      recordSubmission(submittedKey, submittedQuery, data.is_correct);
      userResult.value = data.user_result;
      expectedResult.value = data.expected_result;
      feedback.value = {
        status: data.is_correct ? "success" : "incorrect",
        message: data.feedback,
        error: data.error || "",
      };

      if (data.is_correct) {
        markLessonComplete(route.params.moduleId, route.params.lessonId);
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
    prefetchBossProblem,
    prefetchLesson,
    runQuery,
    submitQuery,
  };
}
