from app.services.sql_runner import SQLExecutionError, run_user_query


def grade_submission(problem, query):
    """Grade a learner's SQL query for a lesson practice or boss problem.

    Args:
        problem: The loaded lesson or problem definition.
        query: The SQL query submitted by the learner.

    Returns:
        A dictionary with correctness, feedback, and result details.
    """
    expected_query = _get_expected_query(problem)
    if expected_query is None:
        return {
            "is_correct": False,
            "feedback": "This lesson does not have an expected query yet.",
            "user_result": None,
            "expected_result": None,
            "error": "Missing expected query.",
        }

    try:
        expected_result = run_user_query(problem, expected_query)
        user_result = run_user_query(problem, query)
    except SQLExecutionError as error:
        return {
            "is_correct": False,
            "feedback": "Your query could not be run safely or successfully.",
            "user_result": None,
            "expected_result": None,
            "error": str(error),
        }

    order_matters = _get_order_matters(problem)
    is_correct = _results_match(user_result, expected_result, order_matters)

    return {
        "is_correct": is_correct,
        "feedback": (
            "Correct. Your query returns the expected result."
            if is_correct
            else _describe_difference(user_result, expected_result, order_matters)
        ),
        "user_result": user_result,
        "expected_result": None if is_correct else expected_result,
        "error": None,
    }


def _get_expected_query(problem):
    if problem is None:
        return None

    if problem.get("type") == "tutorial_practice":
        return problem.get("practice", {}).get("expected_query")

    return problem.get("expected_query")


def _get_order_matters(problem):
    if problem.get("type") == "tutorial_practice":
        return problem.get("practice", {}).get("order_matters", False)

    return problem.get("order_matters", False)


def _results_match(user_result, expected_result, order_matters):
    if user_result.get("columns") != expected_result.get("columns"):
        return False

    user_rows = user_result.get("rows", [])
    expected_rows = expected_result.get("rows", [])
    if order_matters:
        return user_rows == expected_rows

    return sorted(_row_key(row) for row in user_rows) == sorted(
        _row_key(row) for row in expected_rows
    )


def _describe_difference(user_result, expected_result, order_matters):
    """Say how a wrong result differs, reporting the first difference only."""
    columns = user_result.get("columns", [])
    expected_columns = expected_result.get("columns", [])
    if columns != expected_columns:
        if sorted(columns) == sorted(expected_columns):
            return (
                "Your columns are in the wrong order. "
                f"Return them as {', '.join(expected_columns)}."
            )
        return (
            f"Your column names don't match. You returned {', '.join(columns)}; "
            f"the task needs {', '.join(expected_columns)}."
        )

    rows = [_row_key(row) for row in user_result.get("rows", [])]
    expected_rows = [_row_key(row) for row in expected_result.get("rows", [])]
    if len(rows) != len(expected_rows):
        noun = "row" if len(rows) == 1 else "rows"
        return (
            f"Your query returned {len(rows)} {noun}; "
            f"the expected result has {len(expected_rows)}."
        )

    if order_matters and rows != expected_rows and sorted(rows) == sorted(expected_rows):
        return "You have the right rows in the wrong order. Check your ORDER BY."

    wrong_columns = [
        name
        for index, name in enumerate(expected_columns)
        if sorted(row[index] for row in rows)
        != sorted(row[index] for row in expected_rows)
    ]
    if wrong_columns:
        return (
            "The column names and row count match, "
            f"but some values differ in {', '.join(wrong_columns)}."
        )
    return "The column names and row count match, but some rows differ."


def _row_key(row):
    return tuple(str(value) for value in row)
