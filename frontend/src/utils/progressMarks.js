import { getBossStatus, getCompletedLessonCount } from "../services/progressStorage";

// One mark per exercise in a module: its lessons, then the boss challenge.
// Lesson marks fill from the left, so they show how many are done, not which.
export function moduleMarks(module, progress) {
  const lessons = module.lessons_count || module.lessons?.length || 0;
  const done = getCompletedLessonCount(module.id, progress);
  const marks = Array.from({ length: lessons }, (_, index) => ({
    boss: false,
    done: index < done,
  }));

  if (module.boss_problem_id || module.boss_problem_title || module.boss_problem) {
    marks.push({ boss: true, done: getBossStatus(module.id, progress) === "Completed" });
  }

  return marks;
}

export function countSolved(marks) {
  return marks.filter((mark) => mark.done).length;
}
