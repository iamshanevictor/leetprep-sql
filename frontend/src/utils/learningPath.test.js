import { describe, expect, it } from "vitest";

import { pickContinueModule, pickNextStep } from "./learningPath";

const modules = [
  { id: "one", order: 1, lessons_count: 2 },
  { id: "two", order: 2, lessons_count: 1 },
];

const moduleOne = {
  id: "one",
  lessons: [{ id: "a" }, { id: "b" }],
  boss_problem: { title: "Boss" },
};

function progress({ lessons = [], bosses = [], lastVisited = null } = {}) {
  return {
    completedLessons: Object.fromEntries(lessons.map((key) => [key, "done"])),
    completedBossProblems: Object.fromEntries(bosses.map((key) => [key, "done"])),
    lastVisited,
  };
}

describe("pickContinueModule", () => {
  it("stays in the last opened module while it has work left", () => {
    const state = progress({ lastVisited: { moduleId: "two" } });

    expect(pickContinueModule(modules, state).id).toBe("two");
  });

  it("moves to the first unfinished module once that one is done", () => {
    const state = progress({
      lessons: ["two/x"],
      bosses: ["two"],
      lastVisited: { moduleId: "two" },
    });

    expect(pickContinueModule(modules, state).id).toBe("one");
  });
});

describe("pickNextStep", () => {
  const lastLessonA = { type: "lesson", moduleId: "one", lessonId: "a" };

  it("returns to an unfinished lesson that was left open", () => {
    const state = progress({
      lastVisited: { type: "lesson", moduleId: "one", lessonId: "b" },
    });

    expect(pickNextStep(moduleOne, state).lesson.id).toBe("b");
  });

  it("moves past the last opened lesson once it is complete", () => {
    const state = progress({ lessons: ["one/a"], lastVisited: lastLessonA });

    expect(pickNextStep(moduleOne, state).lesson.id).toBe("b");
  });

  it("offers the boss after the lessons, then nothing", () => {
    const lessons = ["one/a", "one/b"];

    expect(pickNextStep(moduleOne, progress({ lessons }))).toEqual({ type: "boss" });
    expect(pickNextStep(moduleOne, progress({ lessons, bosses: ["one"] }))).toBeNull();
  });
});
