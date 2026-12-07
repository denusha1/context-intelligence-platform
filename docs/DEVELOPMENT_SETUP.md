# Development setup

## Requirements

- Docker Desktop/Engine with Compose v2 (recommended), or Node.js 20+ and Python 3.11+ for native development.
- Copy `.env.example` to `.env`. Do not commit `.env` or put secrets in `NEXT_PUBLIC_*` variables.

## Docker (local PostgreSQL)

```sh
cp .env.example .env
docker compose up --build
```

Frontend: <http://localhost:3000>. Backend: <http://localhost:8000>; interactive API docs: `/docs`. Compose starts PostgreSQL and Redis with health checks. Set `DATABASE_URL` in `.env` to `postgresql+psycopg://cip:cip@postgres:5432/cip` for the backend container.

## Supabase-managed PostgreSQL

Use Supabase's SQLAlchemy-compatible connection string in `DATABASE_URL`, including the `postgresql+psycopg://` driver prefix. The override removes the backend's dependency on local PostgreSQL:

```sh
docker compose -f docker-compose.yml -f docker-compose.supabase.yml up --build frontend backend redis
```

The `postgres` service is not started with that configuration (Compose v2.24+). Configure Supabase URL/keys separately when auth or storage is implemented. Supabase Auth is not wired into this foundation.

## Native development

Frontend:

```sh
cd frontend
npm install
npm run dev
```

Backend (from repository root):

```sh
python3 -m venv backend/.venv
backend/.venv/bin/pip install -e 'backend[dev]'
backend/.venv/bin/uvicorn app.main:app --app-dir backend --reload
```

Run backend checks with `cd backend && ../backend/.venv/bin/pytest` and `../backend/.venv/bin/ruff check .`. Run frontend checks with `cd frontend && npm run lint`, `npm run typecheck`, and `npm run build`.

For native backend readiness with a database, provide `DATABASE_URL`. Without it, readiness checks only that the API process is available.

## Database schema

The local Compose PostgreSQL service creates a development-only `auth.users` stub on first initialization. Existing PostgreSQL volumes do not rerun the init script. From the repository root, apply the application schema with:

```sh
DATABASE_URL='postgresql+psycopg://cip:cip-local-only@localhost:5432/cip' backend/.venv/bin/alembic -c backend/alembic.ini upgrade head
```

For Supabase, set `DATABASE_URL` to its PostgreSQL connection URL and run the same Alembic upgrade. Application migrations never create or alter Supabase Auth tables. See [Database design](DATABASE_DESIGN.md) for schema, constraints, and isolated integration test setup.
