import duckdb


ONLY_ONE_STATEMENT = "Only one SELECT or WITH query is allowed."
ONLY_READ_QUERIES = "Only SELECT or WITH queries are allowed."


def validate_safe_sql(query):
    """Validate that a learner query is a single read-only statement.

    DuckDB's own parser classifies the exact text that will be executed, so the
    check cannot disagree with the engine about where a comment or a statement
    ends. File and network access are refused separately by the connection.

    Returns:
        A tuple of (is_safe, message).
    """
    try:
        with duckdb.connect(database=":memory:") as parser:
            statements = parser.extract_statements(query or "")
    except duckdb.Error as error:
        return False, str(error)

    if not statements:
        return False, "Query cannot be empty."

    if len(statements) != 1:
        return False, ONLY_ONE_STATEMENT

    if statements[0].type != duckdb.StatementType.SELECT:
        return False, ONLY_READ_QUERIES

    return True, "Query is safe to run."
