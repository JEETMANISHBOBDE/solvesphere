# SolveSphere API

FastAPI and PostgreSQL back problems, discussions, accounts, private libraries, moderation, and software recommendations.

## Architecture

```
backend/
├── app/
│   ├── main.py              # App factory, CORS, lifespan, exception handlers
│   ├── api/
│   │   ├── router.py        # /api router
│   │   └── routes/          # problems, community, account, reports, recommendations, health
│   ├── core/                # config, database session, exceptions
│   ├── models/              # SQLAlchemy model + domain enums
│   ├── schemas/             # Pydantic request/response models
│   ├── repositories/        # Database queries only
│   └── services/            # Business rules
├── scripts/init_db.py       # Create tables without starting the API
├── tests/                   # API contract tests (SQLite / PostgreSQL)
├── docker-compose.yml       # Local PostgreSQL 16
├── requirements.txt
└── .env.example
```

A request flows **route → service → repository → SQLAlchemy session**. Routes handle
HTTP concerns, services hold rules (e.g. a missing problem raises a domain error) and
repositories own problem and discussion queries. Pydantic schemas validate requests at the API boundary.

## Setup

### 1. Environment

```bash
cd backend
cp .env.example .env
```

Generate a database password (URL-safe):

```bash
python -c "import secrets; print(secrets.token_urlsafe(24))"
```

Put it in `.env` as both `POSTGRES_PASSWORD` (used by Docker) and inside `DATABASE_URL`.
No credentials are committed — `.env` is git-ignored.

### 2. PostgreSQL

```bash
docker compose up -d db
docker compose ps        # wait for "healthy"
```

### 3. Python

Python **3.11+**.

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

### 4. Run

```bash
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000>
- Interactive docs: <http://localhost:8000/docs>
- Health: <http://localhost:8000/api/health>

Tables are created on startup while `AUTO_CREATE_TABLES=true`. For production, set it to
`false` and apply migrations (Alembic is the natural next step; it is not wired up yet).

## Environment variables

| Variable             | Required | Default                     | Purpose                                        |
| -------------------- | -------- | --------------------------- | ---------------------------------------------- |
| `DATABASE_URL`       | yes      | —                           | SQLAlchemy URL, e.g. `postgresql+psycopg://…`  |
| `CORS_ORIGINS`       | no       | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed origins |
| `AUTO_CREATE_TABLES` | no       | `true`                      | Create missing tables at startup               |
| `ENVIRONMENT`        | no       | `development`               | Reported by the health endpoint                |
| `POSTGRES_USER`      | compose  | —                           | Container bootstrap user                       |
| `POSTGRES_PASSWORD`  | compose  | —                           | Container bootstrap password                   |
| `POSTGRES_DB`        | compose  | —                           | Container database name                        |

## Endpoints

| Method | Path                 | Status | Description                                        |
| ------ | -------------------- | ------ | -------------------------------------------------- |
| POST   | `/api/problems`      | 201    | Validate and store a problem                       |
| GET    | `/api/problems`      | 200    | Search, filter, sort, and paginate problems         |
| GET    | `/api/problems/{id}` | 200    | Fetch one problem; 404 when it does not exist      |
| GET    | `/api/health`        | 200    | Service + database check                           |

### Submit

```bash
curl -X POST http://localhost:8000/api/problems \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Our clinic loses appointment calls during lunch",
    "description": "The front desk is unstaffed between 12:30 and 13:30, so a fifth of appointment calls go unanswered and patients rarely call back.",
    "category": "healthcare",
    "target_audience": "Small clinics with two to ten staff",
    "frequency": "daily",
    "severity": "high",
    "attempted_solutions": "A paper logbook and a shared spreadsheet.",
    "desired_solution": "existing_tool",
    "is_anonymous": true
  }'
```

### List and retrieve

```bash
curl "http://localhost:8000/api/problems?search=appointment&category=healthcare&sort=severity&page=1&limit=12"
curl http://localhost:8000/api/problems/1
```

Use `search` for case-insensitive title and description matches. Each whitespace-separated
keyword must appear in either field. Set `category` to one of the category values below or omit
it to see every category. The Explore sort values are `newest` (default), `oldest`, and
`severity` (severe, high, moderate, low). Problems with the same severity are ordered newest first.

`page` starts at 1. `limit` defaults to 12 and accepts 1–50. The response includes `items`,
`total` (matching problems), `total_submitted` (all problems), `page`, `limit`, and
`total_pages`. A search with no matches has zero pages. Valid pages beyond the end return an
empty `items` array. Invalid parameter values return HTTP 422.

Existing consumers can still use `q` for substring search, `skip` for row-offset pagination, and
the community filters and sort orders. The response continues to include `skip`. Supply either
`page` or `skip` in a single request.

## Data model

`problems`

| Column               | Type                     | Notes                                      |
| -------------------- | ------------------------ | ------------------------------------------ |
| `id`                 | integer, PK              | Auto-increment                             |
| `title`              | varchar(120)             | Required                                   |
| `description`        | text                     | Required                                   |
| `category`           | varchar(32)              | Indexed enum                               |
| `target_audience`    | varchar(200)             | Required                                   |
| `frequency`          | varchar(32)              | `rarely`, `occasionally`, `frequently`, `daily`, `constant` |
| `severity`           | varchar(32)              | `low`, `moderate`, `high`, `severe`        |
| `attempted_solutions`| text                     | Optional, defaults to empty                |
| `desired_solution`   | varchar(32)              | `existing_tool`, `professional_service`, `community_advice`, `new_product`, `not_sure` |
| `is_anonymous`       | boolean                  | Defaults to false                          |
| `created_at`         | timestamptz              | Server default `now()`, indexed            |

Categories: `technology`, `education`, `productivity`, `business`, `finance`, `lifestyle`,
`healthcare`, `other`.

## Validation

Pydantic enforces the same limits as the frontend form:

- title: 8–120 characters
- description: 40–5,000 characters
- target audience: 3–200 characters
- attempted solutions: ≤ 2,000 characters (optional)
- enum fields: category, frequency, severity, desired solution
- text fields are trimmed; `is_anonymous` must be a boolean

Invalid payloads return FastAPI's standard `422` with a `detail` array. Unknown problem ids
return `404 {"detail": "Problem N was not found."}`. Database failures return
`503 {"detail": "…"}` and are logged server-side.

## Tests

```bash
pytest
```

The suite runs against a temporary SQLite database, so it needs no services.
To exercise the real PostgreSQL engine, point it at a test database:

```bash
# create the database once
docker exec solvesphere-db psql -U solvesphere -d postgres -c "CREATE DATABASE solvesphere_test;"

TEST_DATABASE_URL="postgresql+psycopg://solvesphere:<password>@localhost:5432/solvesphere_test" pytest
```

Use a disposable database. The test suite clears account, submission, and community tables.

## Accounts and recommendations

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/account/register`, `/api/account/login`, `/api/account/logout` | Manage the account session |
| GET | `/api/account/me`, `/api/account/library` | Private profile, bookmarks, and signed-in submissions |
| GET | `/api/account/email/status` | See whether email delivery and required verification are configured |
| POST | `/api/account/email/verification-requests`, `/api/account/email/password-reset-requests` | Accept a request for an account email |
| POST | `/api/account/email/verify`, `/api/account/email/reset-password` | Complete an action with an email token and password |
| PUT, DELETE | `/api/account/library/problems/{id}`, `/api/account/library/tools/{slug}` | Save or remove an item |
| PATCH | `/api/account/submissions/{id}/status` | Mark an owned submission `solved` or reopen it with `open` |
| POST | `/api/problems/{id}/reports` | Send a private moderation report |
| GET | `/api/moderation/reports` | List pending reports with `X-Admin-Key` |
| POST | `/api/moderation/reports/{id}/review` | Mark a report reviewed with `X-Admin-Key` |
| GET | `/api/recommendations/status` | Check provider availability |
| POST | `/api/recommendations` | Request a shortlist from a brief of 24–1,600 characters |

New tables are created at startup with `AUTO_CREATE_TABLES=true`. Run
`python -m scripts.migrate` before deployment if initialization is disabled.

Account email uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_MODE`, and `SMTP_FROM`. Set
`SMTP_USERNAME` and `SMTP_PASSWORD` when the relay requires authentication. Choose
`starttls` or `implicit` for encrypted SMTP. Plain SMTP is limited to local development.
`FRONTEND_ORIGIN` sets the host for links. Set `AUTH_REQUIRE_VERIFIED_EMAIL=true` to
require verification before sign-in. Verification links expire after 24 hours and
password reset links after 30 minutes. Reissuing a link replaces the previous link for
that action. A completed reset replaces the password and revokes active sessions.

`OPENAI_API_KEY` enables AI recommendations. Set it in the backend environment and restart.
`OPENAI_MODEL` defaults to `gpt-4.1-mini`. The global daily limit is configurable with
`OPENAI_DAILY_LIMIT`. Tests use a simulated provider response and make no external model calls.

Account sessions use a 14-day HttpOnly, SameSite=Lax cookie. Passwords use salted scrypt and
session tokens are stored as hashes. Use HTTPS and same-site frontend and API origins in
production. The cookie defaults to Secure outside development and test. Add the exact frontend
origin to `CORS_ORIGINS`. Sign-in, registration, reports and AI requests have database-backed
rate limits. Keep the API key and moderation key in the backend environment.

## Troubleshooting

- **`DATABASE_URL is required`** — copy `.env.example` to `.env` and set the URL.
- **`connection refused`** — start PostgreSQL (`docker compose up -d db`) and check port 5432.
- **`password authentication failed`** — the volume was initialized with an older password.
  Either reset it with `docker compose down -v && docker compose up -d db` (deletes local data)
  or update the role with `docker exec solvesphere-db psql -U solvesphere -d postgres -c
  "ALTER USER solvesphere WITH PASSWORD '<new-password>';"`.
- **CORS error in the browser** — add the frontend origin to `CORS_ORIGINS` and restart.
- **Tables missing** — set `AUTO_CREATE_TABLES=true` or run `python -m scripts.init_db`.
