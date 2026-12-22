import {
  getBossStatus,
  getLessonStatus,
  getRecommendedLesson,
  getRecommendedModule,
  getRoadmapModuleStatus,
} from "../services/progressStorage";

// The module to carry on with: the one last opened while it has work left,
// otherwise the first unfinished one. Null once everything is complete.
export function pickContinueModule(modules, progress) {
  const lastModule = modules.find(
    (module) => module.id === progress.lastVisited?.moduleId,
  );

  if (lastModule && getRoadmapModuleStatus(lastModule, progress) !== "Completed") {
    return lastModule;
  }

  return getRecommendedModule(modules, progress);
}

// The step to open inside a module. Returns { type: "lesson", lesson },
// { type: "boss" } or null.
export function pickNextStep(module, progress) {
  const bossDone = getBossStatus(module.id, progress) === "Completed";
  const last =
    progress.lastVisited?.moduleId === module.id ? progress.lastVisited : null;

  if (last?.type === "boss" && !bossDone && module.boss_problem) {
    return { type: "boss" };
  }

  if (last?.type === "lesson") {
    const lesson = (module.lessons || []).find((item) => item.id === last.lessonId);

    if (lesson && getLessonStatus(module.id, lesson.id, progress) !== "Completed") {
      return { type: "lesson", lesson };
    }
  }

  const lesson = getRecommendedLesson(module, progress);

  if (lesson) {
    return { type: "lesson", lesson };
  }

  return module.boss_problem && !bossDone ? { type: "boss" } : null;
}
