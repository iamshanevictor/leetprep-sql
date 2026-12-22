import pytest

from app.utils.sql_safety import validate_safe_sql


@pytest.mark.parametrize(
    "query",
    [
        "SELECT * FROM users",
        "WITH cte AS (SELECT * FROM users) SELECT * FROM cte",
        "SELECT * FROM users;",
        "-- my answer\nSELECT * FROM users",
        "/* my answer */ SELECT * FROM users",
        "SELECT * FROM users -- trailing note",
        "SELECT id FROM users EXCEPT SELECT id FROM banned",
        "SELECT id FROM users INTERSECT SELECT id FROM banned",
        "SELECT 'update; drop' AS status",
        'SELECT "import" FROM users',
    ],
)
def test_single_read_query_is_safe(query):
    assert validate_safe_sql(query) == (True, "Query is safe to run.")


@pytest.mark.parametrize("query", ["", "   ", None, "-- nothing here"])
def test_query_without_a_statement_is_unsafe(query):
    assert validate_safe_sql(query) == (False, "Query cannot be empty.")


@pytest.mark.parametrize(
    "query",
    [
        "SELECT 1; SELECT 2",
        "SELECT 1; DELETE FROM users",
        "SELECT 1 --\n; SET memory_limit='8GB'",
        "SELECT 1 --\n; SELECT 2",
    ],
)
def test_multiple_statements_are_unsafe(query):
    assert validate_safe_sql(query) == (False, "Only one SELECT or WITH query is allowed.")


@pytest.mark.parametrize(
    "query",
    [
        "DROP TABLE users",
        "DELETE FROM users",
        "UPDATE users SET id = 1",
        "INSERT INTO users VALUES (1)",
        "CREATE TABLE other (id INTEGER)",
        "WITH x AS (SELECT 1) DELETE FROM users",
        "SET threads = 8",
        "RESET memory_limit",
        "COPY users TO 'users.csv'",
        "ATTACH ':memory:' AS other",
        "INSTALL httpfs",
        "LOAD httpfs",
        "CALL pragma_version()",
        "EXPLAIN SELECT 1",
    ],
)
def test_other_statement_types_are_unsafe(query):
    assert validate_safe_sql(query) == (False, "Only SELECT or WITH queries are allowed.")


def test_syntax_error_reports_where_it_is():
    is_safe, message = validate_safe_sql("SELEC 1")

    assert is_safe is False
    assert message.startswith("Parser Error:")
    assert "SELEC" in message
