import { ref } from "vue";

import { getFailedAttempts, recordFailedAttempt } from "../services/progressStorage";

const ATTEMPTS_BEFORE_SOLUTION = 3;

// A solution is offered once the exercise is solved, or after enough failed
// submissions. It is only downloaded when the learner asks to see it.
export function useSolution(loadSolution) {
  const solutionAvailable = ref(false);
  const solution = ref(null);
  const solutionError = ref("");
  let currentKey = "";
  // Counted here too, for browsers that refuse to store progress.
  let failures = 0;

  function resetSolution(contentKey, isSolved) {
    currentKey = contentKey;
    failures = getFailedAttempts(contentKey);
    solution.value = null;
    solutionError.value = "";
    solutionAvailable.value = isSolved || failures >= ATTEMPTS_BEFORE_SOLUTION;
  }

  function recordSubmission(contentKey, query, isCorrect) {
    const failed = !isCorrect && Boolean(query.trim());
    if (failed) {
      recordFailedAttempt(contentKey);
    }

    // The learner may have moved on while the answer was being checked.
    if (contentKey !== currentKey) {
      return;
    }

    if (failed) {
      failures += 1;
    }
    if (isCorrect || failures >= ATTEMPTS_BEFORE_SOLUTION) {
      solutionAvailable.value = true;
    }
  }

  async function showSolution() {
    if (solution.value) {
      return;
    }

    const requestedKey = currentKey;
    solutionError.value = "";

    try {
      const data = await loadSolution();
      if (requestedKey === currentKey) {
        solution.value = data.solution;
      }
    } catch (error) {
      if (requestedKey === currentKey) {
        solutionError.value = error.message;
      }
    }
  }

  return {
    solutionAvailable,
    solution,
    solutionError,
    resetSolution,
    recordSubmission,
    showSolution,
  };
}
