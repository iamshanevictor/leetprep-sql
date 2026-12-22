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

  await page.route("**/api/problems", async (route) => {
    await route.fulfill({ json: { problems: [] } });
  });
});

test("roadmap opens module detail", async ({ page }) => {
  await page.goto("/roadmap");

  await expect(page.getByRole("heading", { name: "SQL Learning Roadmap" })).toBeVisible();
  await page
    .getByRole("link", { name: /Salary Comparison by Department/ })
    .first()
    .click();

  await expect(page).toHaveURL(/module_01_salary_comparison/);
  await expect(page.getByRole("heading", { name: "Lessons" })).toBeVisible();
});

test.describe("open lesson order", () => {
  const modulePath = "/roadmap/module_01_salary_comparison";

  test("any lesson opens from the module page", async ({ page }) => {
    await page.goto(modulePath);

    await page.getByRole("link", { name: /Join Employees to Departments/ }).click();

    await expect(page).toHaveURL(/lesson_02_join_departments$/);
    await expect(page.getByRole("button", { name: "Run Query" })).toBeEnabled();
  });

  test("module page suggests the first unfinished lesson", async ({ page }) => {
    await page.goto(modulePath);

    await expect(
      page.getByRole("link", { name: /Calculate Average Salary by Department/ }),
    ).toContainText("Suggested next");
    await expect(
      page.getByRole("link", { name: /Join Employees to Departments/ }),
    ).not.toContainText("Suggested next");
  });

  test("lesson navigator only highlights the current lesson", async ({ page }) => {
    await page.goto(`${modulePath}/lessons/lesson_01_group_by_avg`);

    const otherLesson = page.getByRole("link", { name: /Join Employees to Departments/ });
    await expect(otherLesson).toHaveAttribute("href", /lesson_02_join_departments$/);
    await expect(otherLesson).not.toHaveClass(/router-link-active/);
    await expect(page.getByRole("link", { name: "Next Lesson" })).toBeVisible();
  });

  test("boss problem opens before the lessons are finished", async ({ page }) => {
    await page.goto(`${modulePath}/boss`);

    await expect(page.getByText("Compare each department with the company.")).toBeVisible();
    await expect(page.getByLabel("SQL query editor")).toBeEnabled();
    await expect(page.getByText("We suggest finishing the lessons first.")).toBeVisible();
  });

  test("roadmap suggests a module without locking the rest", async ({ page }) => {
    await page.goto("/roadmap");

    await expect(
      page.locator("a.module-row", { hasText: "Salary Comparison by Department" }),
    ).toContainText("Suggested next");
    await expect(
      page.locator("a.module-row", { hasText: "Quiet Students in Exams" }),
    ).toContainText("Not Started");
    await expect(page.getByText("Locked")).toHaveCount(0);
  });

  test("a later module points to the suggested one", async ({ page }) => {
    await page.goto("/roadmap/module_02_quiet_students");

    await expect(page.getByRole("heading", { name: "Suggested order" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Start with Salary Comparison by Department" }),
    ).toBeVisible();
  });
});

test("lesson workspace shows tutorial, editor, and schema", async ({ page }) => {
  await page.goto("/roadmap/module_01_salary_comparison/lessons/lesson_01_group_by_avg");

  await expect(
    page.getByRole("heading", { name: "Calculate Average Salary by Department" }).first(),
  ).toBeVisible();
  await expect(page.getByLabel("SQL query editor")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Schema" })).toBeVisible();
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
