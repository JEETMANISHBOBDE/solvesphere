# SolveSphere

Every problem deserves a better solution.

SolveSphere is a place to share real problems, find people tackling the same issues, and compare software by the job it can do. The Next.js frontend uses a FastAPI and PostgreSQL backend for problems, discussions, accounts, saved libraries, and moderation.

## Deployed Link: https://solvesphere-ten.vercel.app/

## Run locally on Windows

Use two Command Prompt windows. Start in the project root each time.

**Terminal 1 — PostgreSQL and FastAPI**

```cmd
cd backend
docker compose up -d db
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
```

On a fresh checkout, copy `backend/.env.example` to `backend/.env`, set matching PostgreSQL credentials, create `backend/.venv` using `python -m venv .venv` from `backend`, then install `requirements.txt`. FastAPI initializes new tables at startup. For an installation with automatic initialization disabled, run `python -m scripts.migrate` first.

**Terminal 2 — Next.js**

```cmd
npm install
npm run dev
```

Open [SolveSphere](http://localhost:3000). Set `NEXT_PUBLIC_API_URL=http://localhost:8001` in the root `.env.local` to match the backend command. Use the same hostname for both services so the browser can send the session cookie. [API health](http://localhost:8001/api/health) confirms whether FastAPI and PostgreSQL are already up. Run one API process on port 8001 at a time.

## What’s available

| Page | Purpose |
| --- | --- |
| `/` | Animated homepage with live community activity and recent posts |
| `/problems` | Search, filter by category and status, sort, and paginate |
| `/problems/[id]` | Details, related problems, public discussions, sharing, bookmarks, and reporting |
| `/submit` | Share a problem as a guest or manage the submission later from an account |
| `/solutions` | Search the curated software directory and request AI recommendations |
| `/community` | Browse recent, discussed, and solved problems |
| `/sign-in` | Create an account or sign in |
| `/verify-email` | Request or confirm an email verification link |
| `/reset-password` | Request a reset link or set a new password |
| `/account` | Review saved tools and problems, and mark your signed-in submissions solved or reopen them |

The canvas sphere responds to pointer movement and pauses when out of view, in a background tab, or with reduced motion enabled. The directory is maintained in `backend/app/data/catalog.json` and shared by the frontend and the recommendation service.

## Verify email and reset passwords locally

Start the database and mail inbox from `backend`. These commands are for Command Prompt:

```cmd
docker compose --profile mail up -d db mail
set SMTP_HOST=127.0.0.1
set SMTP_PORT=1025
set SMTP_MODE=none
set SMTP_FROM=no-reply@solvesphere.test
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
```

Keep one backend process on port 8001. Open [the local Mailpit inbox](http://127.0.0.1:8025) to find verification and reset links. Mailpit captures messages locally. For real email delivery, configure an SMTP relay, its credentials, and a verified sender, and set `FRONTEND_ORIGIN` to the public HTTPS site. [Mailpit documentation](https://mailpit.axllent.org/docs/install/docker/)

To require verification at sign-in, set `AUTH_REQUIRE_VERIFIED_EMAIL=true` after confirming your SMTP relay works. This also applies to existing unverified accounts. A successful password reset invalidates existing sessions.

## Enable AI recommendations

Set `OPENAI_API_KEY` in `backend/.env` and restart FastAPI. Keep the key on the server. `OPENAI_MODEL` can override the default `gpt-4.1-mini`. `OPENAI_DAILY_LIMIT` sets the application-wide daily request limit. The account-level limit is eight requests per UTC day.

The recommendation service uses the [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) and limits recommendations to catalog entries. Requests happen when a signed-in user submits a brief. The directory remains usable while AI is unavailable.

## Checks

```cmd
npm run typecheck
npm run lint
npm run build
```

`npm run build` uses Webpack. Serve the resulting build with `npm start`.

From `backend`, run `.venv\Scripts\python.exe -m pytest`. The default suite uses SQLite. Set `TEST_DATABASE_URL` to a disposable PostgreSQL database to test that engine as well. The test suite clears that database.

See the [backend README](backend/README.md) for endpoints and deployment settings.

## Deploy on Vercel

Import the GitHub repository as one Vercel project with system environment variables enabled. Vercel Services builds Next.js and FastAPI separately and routes requests under `/api/` to FastAPI on the same domain. Leave `NEXT_PUBLIC_API_URL` unset for this deployment. [Vercel Services](https://vercel.com/docs/services)

Connect a PostgreSQL database through the Vercel Marketplace or set a hosted `DATABASE_URL`. The backend accepts `POSTGRES_URL` as an alternative. The FastAPI build runs database migrations before deploy. Give preview deployments their own database if you enable previews. [PostgreSQL integrations](https://vercel.com/docs/postgres)

Keep `ADMIN_API_KEY`, `OPENAI_API_KEY`, and any SMTP settings in Vercel environment variables. The deployed site URL is used for email links by default. Set `FRONTEND_ORIGIN` and `CORS_ORIGINS` if you use a custom origin. When the deployment completes, check `/api/health` and confirm its `database` field is `ok`.

