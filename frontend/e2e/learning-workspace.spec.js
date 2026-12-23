import { expect, test } from "@playwright/test";

const moduleOne = {
  id: "module_01_salary_comparison",
  title: "Salary Comparison by Department",
  goal: "Learn aggregation, joins, CASE WHEN, CTEs, and company-vs-group comparisons.",
  order: 1,
  difficulty: "Beginner to Intermediate",
  concepts: ["INNER JOIN", "GROUP BY", "AVG", "CTE", "CASE WHEN"],
  lessons_count: 2,
  boss_problem_title: "Compare Department Average Salary vs Company Average",
};

const moduleTwo = {
  id: "module_02_quiet_students",
  title: "Quiet Students in Exams",
  goal: "Learn subqueries and exclusion.",
  order: 2,
  difficulty: "Intermediate",
  concepts: ["MIN", "MAX"],
  lessons_count: 1,
};

const moduleOneDetail = {
  ...moduleOne,
  lessons: [
    {
      id: "lesson_01_group_by_avg",
      module_id: "module_01_salary_comparison",
      title: "Calculate Average Salary by Department",
      concepts: ["GROUP BY", "AVG"],
      estimated_minutes: 15,
      learning_objective: "Learn GROUP BY with AVG.",
      order: 1,
    },
    {
      id: "lesson_02_join_departments",
      module_id: "module_01_salary_comparison",
      title: "Join Employees to Departments",
      concepts: ["INNER JOIN"],
      estimated_minutes: 15,
      learning_objective: "Learn joins.",
      order: 2,
    },
  ],
  boss_problem: {
    id: "boss_problem",
    module_id: "module_01_salary_comparison",
    title: "Compare Department Average Salary vs Company Average",
  },
};

const lessonOne = {
  id: "lesson_01_group_by_avg",
  module_id: "module_01_salary_comparison",
  type: "tutorial_practice",
  title: "Calculate Average Salary by Department",
  concepts: ["GROUP BY", "AVG"],
  learning_objective: "Learn GROUP BY with AVG.",
  tutorial: {
    explanation: "GROUP BY creates one output row per group.",
    syntax: "SELECT department_id, AVG(salary) FROM employees GROUP BY department_id;",
    mental_model: "AVG runs inside each group.",
  },
  schema: [
    {
      table_name: "employees",
      columns: {
        employee_id: "INTEGER",
        employee_name: "TEXT",
        department_id: "INTEGER",
        salary: "INTEGER",
      },
    },
  ],
  seed_data: {
    employees: [
      [1, "Alice", 1, 60000],
      [2, "Bob", 1, 70000],
    ],
  },
  guided_example: {
    prompt: "Find average salary.",
    solution_query:
      "SELECT department_id, AVG(salary) AS avg_salary FROM employees GROUP BY department_id;",
    explanation: "Group first, then aggregate.",
  },
  practice: {
    prompt: "Find total salary by department.",
    order_matters: false,
  },
  expected_result: {
    columns: ["department_id", "total_salary"],
    rows: [[1, 130000]],
  },
  hints: ["Start with department_id."],
};

test.beforeEach(async ({ page }) => {
  await page.route("**/api/roadmap", async (route) => {
    await route.fulfill({
      json: {
        title: "Roadmap to Advanced SQL Interview Problems",
        description: "Mock roadmap",
        modules: [moduleOne, moduleTwo],
      },
    });
  });

  await page.route("**/api/modules/module_01_salary_comparison", async (route) => {
    await route.fulfill({ json: { module: moduleOneDetail } });
  });

  await page.route(
    "**/api/modules/module_01_salary_comparison/lessons/lesson_01_group_by_avg",
    async (route) => {
      await route.fulfill({ json: { lesson: lessonOne } });
    },
  );

  await page.route(
    "**/api/modules/module_01_salary_comparison/lessons/lesson_02_join_departments",
    async (route) => {
      await route.fulfill({
        json: {
          lesson: {
            ...lessonOne,
            id: "lesson_02_join_departments",
            title: "Join Employees to Departments",
          },
        },
      });
    },
  );

  await page.route("**/api/modules/module_01_salary_comparison/boss", async (route) => {
    await route.fulfill({
      json: {
        boss_problem: {
          ...moduleOneDetail.boss_problem,
          prompt: "Compare each department with the company.",
          concepts: ["CTE"],
          prerequisites: [],
          schema: lessonOne.schema,
          seed_data: lessonOne.seed_data,
          expected_result: lessonOne.expected_result,
          hints: ["Start with the company average."],
          common_mistakes: [],
        },
      },
    });
  });

  await page.route("**/api/modules/module_02_quiet_students", async (route) => {
    await route.fulfill({
      json: { module: { ...moduleTwo, lessons: [], boss_problem: null } },
    });
  });
});

test("old Problems links and mistyped addresses open the topics page", async ({ page }) => {
  for (const path of ["/problems", "/problems/example", "/no-such-page"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/:\d+\/$/);
  }
});

test("old roadmap address opens the topics, and a topic lists its lessons", async ({
  page,
}) => {
  await page.goto("/roadmap");
  await expect(page).toHaveURL(/:\d+\/$/);

  await page.getByRole("link", { name: /Quiet Students in Exams/ }).click();

  await expect(page).toHaveURL(/module_02_quiet_students$/);
  await expect(
    page.getByRole("heading", { name: "Quiet Students in Exams" }),
  ).toBeVisible();
});

test.describe("open lesson order", () => {
  const modulePath = "/roadmap/module_01_salary_comparison";

  test("any lesson opens from its topic", async ({ page }) => {
    await page.goto(modulePath);

    await page.getByRole("link", { name: /Join Employees to Departments/ }).click();

    await expect(page).toHaveURL(/lesson_02_join_departments$/);
    await expect(page.getByRole("button", { name: "Run", exact: true })).toBeEnabled();
  });

  test("the topic marks the first unfinished lesson", async ({ page }) => {
    await page.goto(modulePath);

    await expect(
      page.getByRole("link", { name: /Calculate Average Salary by Department/ }),
    ).toContainText("Up next");
    await expect(
      page.getByRole("link", { name: /Join Employees to Departments/ }),
    ).not.toContainText("Up next");
    await expect(page.getByText("Locked")).toHaveCount(0);
  });

  test("the lesson list reaches every lesson and the challenge", async ({ page }) => {
    await page.goto(`${modulePath}/lessons/lesson_01_group_by_avg`);

    await page.getByRole("button", { name: /Lesson 1 of 2/ }).click();
    const list = page.getByRole("navigation", { name: "Lessons in this module" });
    const otherLesson = list.getByRole("link", { name: /Join Employees to Departments/ });

    await expect(otherLesson).toHaveAttribute("href", /lesson_02_join_departments$/);
    await expect(otherLesson).not.toHaveClass(/router-link-active/);
    await expect(list.getByRole("link")).toHaveCount(3);

    await page.keyboard.press("Escape");
    await expect(list).toBeHidden();

    await page.getByRole("link", { name: "Next lesson", exact: true }).click();
    await expect(page).toHaveURL(/lesson_02_join_departments$/);
  });

  test("boss problem opens before the lessons are finished", async ({ page }) => {
    await page.goto(`${modulePath}/boss`);

    await expect(page.getByText("Compare each department with the company.")).toBeVisible();
    await expect(page.getByLabel("SQL query editor")).toBeEnabled();
    await expect(page.getByText("We suggest finishing the lessons first.")).toBeVisible();
  });
});

test("lesson workspace shows tutorial, editor, and table together", async ({ page }) => {
  await page.goto("/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg");

  await expect(
    page.getByRole("heading", { name: "Calculate Average Salary by Department" }),
  ).toBeVisible();
  await expect(page.getByText("GROUP BY creates one output row per group.")).toBeVisible();
  await expect(page.getByLabel("SQL query editor")).toBeVisible();
  await expect(page.getByRole("heading", { name: "employees" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Alice" })).toBeVisible();
});

test("the task lists the columns the answer has to return", async ({ page }) => {
  await page.goto("/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg");

  await expect(
    page.getByRole("list", { name: "Columns to return, in order" }).getByRole("listitem"),
  ).toHaveText(["department_id", "total_salary"]);
});

test.describe("solution", () => {
  const lessonPath =
    "/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg";
  const answer = "SELECT department_id, SUM(salary) AS total_salary FROM employees;";
  let isCorrect;
  let solutionRequests;

  test.beforeEach(async ({ page }) => {
    isCorrect = false;
    solutionRequests = 0;
    await page.route("**/lessons/lesson_01_group_by_avg/submit", async (route) => {
      const result = { columns: ["answer"], rows: [[42]] };
      await route.fulfill({
        json: {
          is_correct: isCorrect,
          feedback: isCorrect ? "All rows match." : "Some rows differ.",
          user_result: result,
          expected_result: result,
        },
      });
    });
    await page.route("**/lessons/lesson_01_group_by_avg/solution", async (route) => {
      solutionRequests += 1;
      await route.fulfill({ json: { solution: { query: answer, explanation: "" } } });
    });
    await page.goto(lessonPath);
  });

  async function submit(page) {
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(page.getByRole("button", { name: "Check answer" })).toBeEnabled();
  }

  test("is offered after three failed submissions and fetched only when asked", async ({
    page,
  }) => {
    const offer = page.getByRole("button", { name: "Show solution" });

    // An empty editor is not an attempt.
    await submit(page);
    await page.getByLabel("SQL query editor").click();
    await page.keyboard.type("SELECT 1;");
    await submit(page);
    await submit(page);
    await expect(page.getByText("Some rows differ.")).toBeVisible();
    await expect(offer).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Solution" })).toHaveCount(0);

    await submit(page);
    await expect(offer).toBeVisible();
    expect(solutionRequests).toBe(0);

    await offer.click();
    await expect(page.locator("pre", { hasText: "SUM(salary)" }).last()).toBeVisible();
    expect(solutionRequests).toBe(1);
  });

  test("stays available on a later visit to a solved exercise", async ({ page }) => {
    isCorrect = true;
    await page.getByLabel("SQL query editor").click();
    await page.keyboard.type("SELECT 1;");
    await submit(page);
    await expect(page.getByRole("tab", { name: "Solution" })).toBeVisible();

    await page.reload();
    await page.getByRole("tab", { name: "Solution" }).click();

    await expect(page.locator("pre", { hasText: "SUM(salary)" }).last()).toBeVisible();
  });
});

test.describe("workspace", () => {
  const lessonPath =
    "/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg";

  test.beforeEach(async ({ page }) => {
    await page.route("**/lessons/lesson_01_group_by_avg/run", async (route) => {
      await route.fulfill({ json: { result: { columns: ["answer"], rows: [[42]] } } });
    });
    await page.route("**/lessons/lesson_01_group_by_avg/submit", async (route) => {
      const result = { columns: ["answer"], rows: [[42]] };
      await route.fulfill({
        json: {
          is_correct: true,
          feedback: "All rows match.",
          user_result: result,
          expected_result: result,
        },
      });
    });
    await page.goto(lessonPath);
  });

  test("a run is not reported as correct, a correct submit is", async ({ page }) => {
    await page.getByLabel("SQL query editor").click();
    await page.keyboard.type("SELECT 42 AS answer;");
    await page.getByRole("button", { name: "Run", exact: true }).click();

    await expect(page.getByText("1 row returned.")).toBeVisible();
    await expect(page.getByText("Lesson complete")).toHaveCount(0);

    await page.getByRole("button", { name: "Check answer" }).click();

    await expect(page.getByText("Lesson complete")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Continue to next lesson" }),
    ).toBeVisible();
    await page.getByRole("button", { name: /Lesson 1 of 2/ }).click();
    await expect(
      page.getByRole("link", { name: /Lesson 1: .*, completed/ }),
    ).toBeVisible();
  });

  test("Reset clears the editor and the results, and can be undone", async ({ page }) => {
    const editor = page.getByLabel("SQL query editor");
    await editor.click();
    await page.keyboard.type("SELECT 42 AS answer;");
    await page.getByRole("button", { name: "Run", exact: true }).click();
    await page.getByRole("button", { name: "Reset" }).click();

    await expect(page.getByText("No results yet")).toBeVisible();
    await expect(editor).not.toContainText("SELECT 42");

    await editor.click();
    await page.keyboard.press("Control+z");
    await expect(editor).toContainText("SELECT 42 AS answer;");
  });

  test("hints are revealed one at a time", async ({ page }) => {
    await page.route("**/api/**/lessons/lesson_02_join_departments", async (route) => {
      await route.fulfill({
        json: {
          lesson: {
            ...lessonOne,
            id: "lesson_02_join_departments",
            hints: ["First hint.", "Second hint."],
          },
        },
      });
    });
    await page.goto(lessonPath.replace("lesson_01_group_by_avg", "lesson_02_join_departments"));
    await expect(page.getByText("First hint.")).toHaveCount(0);

    await page.getByRole("button", { name: "Show a hint" }).click();
    await expect(page.getByText("First hint.")).toBeVisible();
    await expect(page.getByText("Second hint.")).toHaveCount(0);

    await page.getByRole("button", { name: "Show another hint" }).click();
    await expect(page.getByText("Second hint.")).toBeVisible();
  });

  test("the worked example runs from the lesson", async ({ page }) => {
    let sentQuery = null;
    await page.route("**/lessons/lesson_01_group_by_avg/run", async (route) => {
      sentQuery = route.request().postDataJSON().query;
      await route.fulfill({ json: { result: { columns: ["answer"], rows: [[42]] } } });
    });

    await page.getByRole("button", { name: "Run this example" }).click();

    await expect(page.getByRole("cell", { name: "42", exact: true })).toBeVisible();
    await expect(page.getByLabel("SQL query editor")).toContainText("AVG(salary)");
    expect(sentQuery).toContain("AVG(salary)");
  });

  test("phones show one part of the workspace at a time", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByLabel("SQL query editor")).toBeHidden();

    await page.getByRole("tab", { name: "Data" }).click();
    await expect(page.getByRole("cell", { name: "Alice" })).toBeVisible();

    await page.getByRole("tab", { name: "Code" }).click();
    await expect(page.getByText("Find total salary by department.")).toBeVisible();
    await page.getByRole("button", { name: "Hint", exact: true }).click();
    await expect(page.getByText("Start with department_id.")).toBeVisible();
    await page.getByRole("button", { name: "SELECT", exact: true }).click();
    await expect(page.getByLabel("SQL query editor")).toContainText("SELECT");

    await page.getByRole("button", { name: "Run", exact: true }).click();
    await expect(page.getByRole("cell", { name: "42", exact: true })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test("the topics page moves on to the next lesson once one is complete", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "leetprep-sql-progress-v1",
      JSON.stringify({
        completedLessons: {
          "module_01_salary_comparison/lesson_01_group_by_avg": "2026-01-01",
        },
        lastVisited: {
          type: "lesson",
          moduleId: "module_01_salary_comparison",
          lessonId: "lesson_01_group_by_avg",
        },
      }),
    );
  });
  await page.goto("/");

  await expect(
    page.getByRole("link", { name: /Join Employees to Departments/ }),
  ).toContainText("Up next");
  await page.getByRole("link", { name: "Continue lesson" }).click();
  await expect(page).toHaveURL(/lesson_02_join_departments$/);
});

test("the topics page counts what is done", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("0 of 4 exercises done")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Salary Comparison by Department.*0 of 3 done/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Start lesson" })).toBeVisible();
});

test.describe("narrow phones", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the topics list and its footer do not overlap", async ({ page }) => {
    await page.goto("/");

    const last = await page.getByRole("link", { name: /Quiet Students/ }).boundingBox();
    const footer = await page.getByText("Progress is saved in this browser.").boundingBox();
    expect(footer.y).toBeGreaterThanOrEqual(last.y + last.height);
  });

  test("every answer button fits, and a challenge opens on its task", async ({ page }) => {
    await page.goto("/roadmap/module_01_salary_comparison/boss");

    await expect(
      page.getByText("Compare each department with the company."),
    ).toBeInViewport();
    await expect(page.getByRole("button", { name: "Check answer" })).toBeInViewport({
      ratio: 1,
    });
  });
});

test.describe("one screen on a laptop", () => {
  test.use({ viewport: { width: 1280, height: 620 } });

  const module = "/roadmap/module_01_salary_comparison";
  const pageOverflow = () => ({
    down: document.documentElement.scrollHeight - window.innerHeight,
    across: document.documentElement.scrollWidth - window.innerWidth,
  });

  for (const [name, path] of [
    ["topics", "/"],
    ["lesson", `${module}/lessons/lesson_01_group_by_avg`],
    ["boss", `${module}/boss`],
  ]) {
    test(`the ${name} page does not scroll`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("link", { name: /LeetPrep-SQL|All topics/ })).toBeVisible();
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(pageOverflow);
      expect(overflow.down).toBeLessThanOrEqual(0);
      expect(overflow.across).toBeLessThanOrEqual(0);
    });
  }

  test("the task and the answer buttons are both in sight", async ({ page }) => {
    await page.goto(`${module}/lessons/lesson_01_group_by_avg`);

    await expect(page.getByText("Find total salary by department.")).toBeInViewport();
    await expect(page.getByRole("button", { name: "Check answer" })).toBeInViewport();
    await expect(page.getByRole("cell", { name: "Alice" })).toBeInViewport();
  });
});

test.describe("SQL editor", () => {
  const lessonPath =
    "/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg";
  const suggestions = ".cm-tooltip-autocomplete";

  const readEditor = (page) =>
    page
      .getByLabel("SQL query editor")
      .evaluate((element) =>
        [...element.querySelectorAll(".cm-line")]
          .map((line) => line.textContent)
          .join("\n"),
      );

  async function typeUntilSuggested(page, text) {
    await page.getByLabel("SQL query editor").click();
    await page.keyboard.type(text);
    await expect(page.locator(suggestions)).toBeVisible();
    // Suggestions ignore keys pressed in the first moments after they open.
    await page.waitForTimeout(150);
  }

  test.beforeEach(async ({ page }) => {
    await page.goto(lessonPath);
  });

  test("Enter starts a new line while a suggestion is open", async ({ page }) => {
    await typeUntilSuggested(page, "SELECT * from");
    await page.keyboard.press("Enter");
    await page.keyboard.type("employees");

    await expect.poll(() => readEditor(page)).toBe("SELECT * from\nemployees");
  });

  test("Tab accepts the suggestion", async ({ page }) => {
    await typeUntilSuggested(page, "SELEC");
    await page.keyboard.press("Tab");

    await expect.poll(() => readEditor(page)).toBe("SELECT");
  });

  test("Ctrl+Enter runs the query", async ({ page }) => {
    let sentQuery = null;
    await page.route("**/lessons/lesson_01_group_by_avg/run", async (route) => {
      sentQuery = route.request().postDataJSON().query;
      await route.fulfill({ json: { result: { columns: ["answer"], rows: [[42]] } } });
    });

    await page.getByLabel("SQL query editor").click();
    await page.keyboard.type("SELECT 42 AS answer;");
    await page.keyboard.press("Control+Enter");

    await expect(page.getByRole("cell", { name: "42", exact: true })).toBeVisible();
    expect(sentQuery).toBe("SELECT 42 AS answer;");
  });

  test("wrapped lines do not overlap", async ({ page }) => {
    await page.getByLabel("SQL query editor").click();
    await page.keyboard.insertText(`SELECT ${"a_rather_long_column_name, ".repeat(8)}1`);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Enter");
    await page.keyboard.insertText("FROM employees;");

    const overflowing = await page
      .locator(".cm-line")
      .evaluateAll(
        (lines) =>
          lines.filter((line) => line.scrollHeight > line.clientHeight + 1).length,
      );
    expect(overflowing).toBe(0);
  });

  test("editor follows the dark theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    await page.getByLabel("SQL query editor").waitFor();

    const background = await page.getByLabel("SQL query editor").evaluate((element) => {
      let node = element;
      while (node) {
        const color = getComputedStyle(node).backgroundColor;
        if (color !== "rgba(0, 0, 0, 0)") {
          return color;
        }
        node = node.parentElement;
      }
      return null;
    });
    expect(background).not.toBe("rgb(255, 255, 255)");
  });
});
