import { beforeEach, describe, expect, it } from "vitest";

import {
  getFailedAttempts,
  getRecommendedLesson,
  getRecommendedModule,
  loadProgress,
  recordFailedAttempt,
} from "./progressStorage";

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

describe("failed attempts", () => {
  beforeEach(() => window.localStorage.clear());

  it("counts each exercise separately", () => {
    recordFailedAttempt("one/a");
    recordFailedAttempt("one/a");
    recordFailedAttempt("one/boss");

    expect(getFailedAttempts("one/a")).toBe(2);
    expect(getFailedAttempts("one/boss")).toBe(1);
    expect(getFailedAttempts("one/b")).toBe(0);
  });

  it("reads progress saved before attempts were counted", () => {
    window.localStorage.setItem(
      "leetprep-sql-progress-v1",
      JSON.stringify({ version: 1, completedLessons: { "one/a": "done" } }),
    );

    expect(getFailedAttempts("one/a")).toBe(0);
    expect(loadProgress().completedLessons["one/a"]).toBe("done");
  });
});
