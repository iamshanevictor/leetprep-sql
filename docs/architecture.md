# Architecture and API

LeetPrep-SQL has a Vue single-page frontend (`frontend/src/`) and a Flask API (`backend/app/`). The API reads roadmap, lesson, and boss-problem JSON from `backend/learning_content/`. There is no app database.

## Practice flow

1. The frontend fetches roadmap and module metadata from the API.
2. A lesson or boss workspace fetches its authored schema, seed data, and prompt. The API computes the expected result for display and keeps the expected query and solution explanation on the server.
3. A learner runs or submits a query. The backend uses DuckDB's parser to require exactly one `SELECT` statement, creates an in-memory DuckDB database with that content's tables and seed rows, and executes the query.
4. Submission grading compares result columns and rows with the expected query's output. Row order is checked when the content's `order_matters` setting requires it.
5. The frontend stores completed lessons, completed boss problems, draft queries, and visit data in browser local storage. Nothing is locked: every lesson and boss problem can be opened at any time. The frontend only suggests the first unfinished module and lesson.
6. A learner can view the solution once the exercise is solved or after three failed submissions. The frontend counts attempts and downloads the answer only when asked. The solution endpoints themselves are not restricted, because there are no accounts to check.

Query length, returned row count, execution time, and DuckDB memory are limited by settings in `backend/app/services/sql_runner.py`.

## Main API routes

All routes have an `/api` prefix.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check |
| GET | `/roadmap`, `/modules` | Roadmap and module lists |
| GET | `/modules/<module_id>` | Module details |
| GET | `/modules/<module_id>/lessons/<lesson_id>` | Lesson content |
| POST | `/modules/<module_id>/lessons/<lesson_id>/run` | Execute lesson SQL |
| POST | `/modules/<module_id>/lessons/<lesson_id>/submit` | Grade lesson SQL |
| GET | `/modules/<module_id>/lessons/<lesson_id>/solution` | Lesson answer |
| GET | `/modules/<module_id>/boss` | Boss-problem content |
| GET | `/modules/<module_id>/boss/solution` | Boss answer and explanation |
| POST | `/modules/<module_id>/boss/run` | Execute boss SQL |
| POST | `/modules/<module_id>/boss/submit` | Grade boss SQL |

Run and submit endpoints accept JSON with a `query` string.

## Code map

- `backend/app/api/`: Flask route handlers.
- `backend/app/services/`: content loading, DuckDB execution, and grading.
- `backend/app/utils/sql_safety.py`: read-only SQL validation.
- `backend/learning_content/`: roadmap metadata and module JSON.
- `frontend/src/pages/` and `frontend/src/components/`: app screens and workspaces.
- `frontend/src/services/progressStorage.js`: browser-local progress and drafts.

