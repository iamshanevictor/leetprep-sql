import { describe, expect, it } from "vitest";

import { getRecommendedLesson, getRecommendedModule } from "./progressStorage";

const first = { id: "one", order: 1, lessons_count: 1 };
const second = { id: "two", order: 2, lessons_count: 1 };

function progressWith(lessons = [], bosses = []) {
  return {
    completedLessons: Object.fromEntries(lessons.map((key) => [key, "done"])),
    completedBossProblems: Object.fromEntries(bosses.map((key) => [key, "done"])),
  };
}

describe("getRecommendedModule", () => {
  it("picks the earliest unfinished module by order", () => {
    expect(getRecommendedModule([second, first], progressWith())).toBe(first);
    expect(getRecommendedModule([first, second], progressWith(["one/a"], ["one"]))).toBe(second);
  });

  it("returns null when every module is finished", () => {
    const progress = progressWith(["one/a", "two/a"], ["one", "two"]);

    expect(getRecommendedModule([first, second], progress)).toBeNull();
  });
});

describe("getRecommendedLesson", () => {
  const module = { id: "one", lessons: [{ id: "a" }, { id: "b" }] };

  it("picks the first unfinished lesson", () => {
    expect(getRecommendedLesson(module, progressWith(["one/a"])).id).toBe("b");
  });

  it("returns null when every lesson is finished", () => {
    expect(getRecommendedLesson(module, progressWith(["one/a", "one/b"]))).toBeNull();
  });
});
