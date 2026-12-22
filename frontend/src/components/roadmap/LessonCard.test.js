import { RouterLinkStub, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import LessonCard from "./LessonCard.vue";

const lesson = {
  id: "lesson_02_join_departments",
  module_id: "module_01_salary_comparison",
  title: "Join Employees to Departments",
  learning_objective: "Learn how INNER JOIN connects related tables.",
  concepts: ["INNER JOIN"],
  estimated_minutes: 15,
};

function mountCard(props = {}) {
  return mount(LessonCard, {
    props: { lesson, index: 1, status: "Not Started", ...props },
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

describe("LessonCard", () => {
  it("links to the lesson", () => {
    const link = mountCard().findComponent(RouterLinkStub);

    expect(link.props("to")).toBe(
      "/roadmap/module_01_salary_comparison/lessons/lesson_02_join_departments",
    );
  });

  it("marks only the recommended lesson", () => {
    expect(mountCard().text()).not.toContain("Suggested next");
    expect(mountCard({ recommended: true }).text()).toContain("Suggested next");
  });
});
