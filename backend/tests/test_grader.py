from app.services.grader import grade_submission
from app.services.learning_loader import get_lesson


def test_grade_submission_correct_answer():
    lesson = get_lesson("module_01_salary_comparison", "lesson_01_group_by_avg")
    query = (
        "SELECT department_id, SUM(salary) AS total_salary "
        "FROM employees GROUP BY department_id"
    )

    result = grade_submission(lesson, query)

    assert result["is_correct"] is True
    assert result["expected_result"] is None
    assert result["error"] is None


def test_grade_submission_incorrect_answer():
    lesson = get_lesson("module_01_salary_comparison", "lesson_01_group_by_avg")

    result = grade_submission(lesson, "SELECT department_id, salary FROM employees")

    assert result["is_correct"] is False
    assert result["expected_result"] is not None
    assert result["error"] is None


def _feedback_for(query, order_matters=False):
    lesson = get_lesson("module_01_salary_comparison", "lesson_01_group_by_avg")
    lesson = {**lesson, "practice": {**lesson["practice"], "order_matters": order_matters}}
    result = grade_submission(lesson, query)
    assert result["is_correct"] is False
    return result["feedback"]


def test_feedback_names_the_wrong_columns():
    feedback = _feedback_for(
        "SELECT department_id, SUM(salary) AS total "
        "FROM employees GROUP BY department_id"
    )

    assert feedback == (
        "Your column names don't match. You returned department_id, total; "
        "the task needs department_id, total_salary."
    )


def test_feedback_reports_column_order():
    feedback = _feedback_for(
        "SELECT SUM(salary) AS total_salary, department_id "
        "FROM employees GROUP BY department_id"
    )

    assert feedback == (
        "Your columns are in the wrong order. "
        "Return them as department_id, total_salary."
    )


def test_feedback_reports_row_count():
    feedback = _feedback_for(
        "SELECT department_id, salary AS total_salary FROM employees"
    )

    assert feedback == "Your query returned 5 rows; the expected result has 3."


def test_feedback_names_the_columns_with_wrong_values():
    feedback = _feedback_for(
        "SELECT department_id, MAX(salary) AS total_salary "
        "FROM employees GROUP BY department_id"
    )

    assert feedback == (
        "The column names and row count match, "
        "but some values differ in total_salary."
    )


def test_feedback_reports_rows_paired_differently():
    feedback = _feedback_for(
        "SELECT CASE department_id WHEN 1 THEN 2 WHEN 2 THEN 1 ELSE department_id END "
        "AS department_id, SUM(salary) AS total_salary "
        "FROM employees GROUP BY employees.department_id"
    )

    assert feedback == (
        "The column names and row count match, but some rows differ."
    )


def test_feedback_reports_row_order_when_order_matters():
    lesson = get_lesson("module_01_salary_comparison", "lesson_01_group_by_avg")
    ordered = {
        **lesson,
        "practice": {
            **lesson["practice"],
            "expected_query": lesson["practice"]["expected_query"].rstrip(" ;")
            + " ORDER BY department_id",
            "order_matters": True,
        },
    }

    result = grade_submission(
        ordered,
        "SELECT department_id, SUM(salary) AS total_salary "
        "FROM employees GROUP BY department_id ORDER BY department_id DESC",
    )

    assert result["is_correct"] is False
    assert result["feedback"] == (
        "You have the right rows in the wrong order. Check your ORDER BY."
    )
