const STORAGE_KEY = "leetprep-sql-progress-v1";
const PROGRESS_EVENT = "leetprep-sql-progress-updated";

const EMPTY_PROGRESS = {
  version: 1,
  completedLessons: {},
  completedBossProblems: {},
  draftQueries: {},
  failedAttempts: {},
  lastVisited: null,
  practiceDates: [],
};

export function loadProgress() {
  if (!canUseStorage()) {
    return cloneProgress(EMPTY_PROGRESS);
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return cloneProgress(EMPTY_PROGRESS);
    }

    return normalizeProgress(JSON.parse(stored));
  } catch {
    return cloneProgress(EMPTY_PROGRESS);
  }
}

export function saveDraftQuery(contentKey, query) {
  updateProgress((progress) => {
    if (query?.trim()) {
      progress.draftQueries[contentKey] = query;
    } else {
      delete progress.draftQueries[contentKey];
    }
  });
}

export function getDraftQuery(contentKey) {
  return loadProgress().draftQueries[contentKey] || "";
}

export function recordFailedAttempt(contentKey) {
  updateProgress((progress) => {
    progress.failedAttempts[contentKey] = (progress.failedAttempts[contentKey] || 0) + 1;
  });
}

export function getFailedAttempts(contentKey) {
  return loadProgress().failedAttempts[contentKey] || 0;
}

export function setLastVisited(location) {
  updateProgress((progress) => {
    progress.lastVisited = {
      ...location,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function markLessonComplete(moduleId, lessonId) {
  updateProgress((progress) => {
    progress.completedLessons[getLessonKey(moduleId, lessonId)] = new Date().toISOString();
    recordPracticeDate(progress);
  });
}

export function markBossComplete(moduleId) {
  updateProgress((progress) => {
    progress.completedBossProblems[moduleId] = new Date().toISOString();
    recordPracticeDate(progress);
  });
}

export function getLessonStatus(moduleId, lessonId, progress = loadProgress()) {
  return progress.completedLessons[getLessonKey(moduleId, lessonId)]
    ? "Completed"
    : "Not Started";
}

export function getBossStatus(moduleId, progress = loadProgress()) {
  return progress.completedBossProblems[moduleId] ? "Completed" : "Not Started";
}

export function getModuleStatus(module, progress = loadProgress()) {
  const lessons = module?.lessons || [];
  const completedLessons = lessons.filter((lesson) =>
    progress.completedLessons[getLessonKey(module.id, lesson.id)],
  ).length;
  const bossCompleted = Boolean(progress.completedBossProblems[module?.id]);

  if ((lessons.length > 0 && completedLessons === lessons.length) && bossCompleted) {
    return "Completed";
  }

  if (
    completedLessons > 0 ||
    bossCompleted ||
    progress.lastVisited?.moduleId === module?.id
  ) {
    return "In Progress";
  }

  return "Not Started";
}

export function getCompletedLessonCount(moduleId, progress = loadProgress()) {
  return Object.keys(progress.completedLessons).filter((key) =>
    key.startsWith(`${moduleId}/`),
  ).length;
}

export function getRoadmapModuleStatus(module, progress = loadProgress()) {
  // Roadmap summaries carry a count; module details carry the lessons themselves.
  const lessonCount = module?.lessons_count || module?.lessons?.length || 0;
  const completedLessons = getCompletedLessonCount(module.id, progress);
  const bossCompleted = Boolean(progress.completedBossProblems[module?.id]);

  if (lessonCount > 0 && completedLessons >= lessonCount && bossCompleted) {
    return "Completed";
  }

  if (
    completedLessons > 0 ||
    bossCompleted ||
    progress.lastVisited?.moduleId === module?.id
  ) {
    return "In Progress";
  }

  return "Not Started";
}

// Lessons and modules are never locked. These only pick what to suggest next.
export function getRecommendedModule(modules = [], progress = loadProgress()) {
  const sortedModules = [...modules].sort((first, second) => {
    return (first.order || 0) - (second.order || 0);
  });

  return sortedModules.find((module) => !isRoadmapModuleComplete(module, progress)) || null;
}

export function getRecommendedLesson(module, progress = loadProgress()) {
  return (
    (module?.lessons || []).find(
      (lesson) => !progress.completedLessons[getLessonKey(module.id, lesson.id)],
    ) || null
  );
}

export function getProgressSummary(modules = [], progress = loadProgress()) {
  return {
    completedLessons: Object.keys(progress.completedLessons).length,
    completedBossProblems: Object.keys(progress.completedBossProblems).length,
    currentStreak: calculateCurrentStreak(progress.practiceDates),
    lastVisited: progress.lastVisited,
    completedModules: modules.filter((module) => isRoadmapModuleComplete(module, progress)).length,
  };
}

export function subscribeProgress(listener) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const notify = () => listener(loadProgress());
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) {
      notify();
    }
  };

  window.addEventListener(PROGRESS_EVENT, notify);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(PROGRESS_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function getLessonKey(moduleId, lessonId) {
  return `${moduleId}/${lessonId}`;
}

export function getBossKey(moduleId) {
  return `${moduleId}/boss`;
}

function updateProgress(mutator) {
  const progress = loadProgress();
  mutator(progress);
  persistProgress(progress);
}

function isRoadmapModuleComplete(module, progress) {
  const lessonCount = module?.lessons_count || 0;
  const completedLessons = getCompletedLessonCount(module?.id, progress);
  const bossCompleted = Boolean(progress.completedBossProblems[module?.id]);

  return lessonCount > 0 && completedLessons >= lessonCount && bossCompleted;
}

function persistProgress(progress) {
  if (!canUseStorage()) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeProgress(progress)));
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
  } catch {
    // Some browsers disable storage in strict privacy modes. In that case,
    // the app keeps working; progress just will not persist.
  }
}

function normalizeProgress(progress) {
  return {
    ...cloneProgress(EMPTY_PROGRESS),
    ...(progress || {}),
    completedLessons: progress?.completedLessons || {},
    completedBossProblems: progress?.completedBossProblems || {},
    draftQueries: progress?.draftQueries || {},
    failedAttempts: progress?.failedAttempts || {},
    practiceDates: Array.isArray(progress?.practiceDates) ? progress.practiceDates : [],
  };
}

function recordPracticeDate(progress) {
  const today = getTodayKey();
  if (!progress.practiceDates.includes(today)) {
    progress.practiceDates.push(today);
    progress.practiceDates.sort();
  }
}

function calculateCurrentStreak(practiceDates = []) {
  const dates = new Set(practiceDates);
  let streak = 0;
  const cursor = new Date();

  while (dates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function getTodayKey() {
  return toDateKey(new Date());
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function cloneProgress(progress) {
  return JSON.parse(JSON.stringify(progress));
}

function canUseStorage() {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage);
  } catch {
    return false;
  }
}
