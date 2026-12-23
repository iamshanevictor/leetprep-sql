import { describe, expect, it } from "vitest";

import { countSolved, moduleMarks } from "./progressMarks";

const module = { id: "module_01", lessons_count: 3, boss_problem_title: "Boss" };
const empty = { completedLessons: {}, completedBossProblems: {} };

describe("moduleMarks", () => {
  it("has a mark for each lesson and one for the boss", () => {
    expect(moduleMarks(module, empty).map((mark) => mark.boss)).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it("leaves out the boss mark when a module has no boss", () => {
    expect(moduleMarks({ id: "module_02", lessons_count: 1 }, empty)).toHaveLength(1);
  });

  it("fills lesson marks from the left and the boss mark on its own", () => {
    const marks = moduleMarks(module, {
      completedLessons: { "module_01/lesson_03": "2026-01-01" },
      completedBossProblems: { module_01: "2026-01-02" },
    });

    expect(marks.map((mark) => mark.done)).toEqual([true, false, false, true]);
    expect(countSolved(marks)).toBe(2);
  });
});
