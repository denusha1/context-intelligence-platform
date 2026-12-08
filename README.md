# Context Intelligence Platform

AI-powered enterprise project knowledge intelligence platform. This foundation is a modular monorepo with an independently maintainable Next.js frontend and FastAPI backend. AI retrieval and integrations are intentionally left for later prompts.

## Quick start

1. Install Docker and Docker Compose.
2. Copy `.env.example` to `.env` and adjust values if needed.
3. Start the development stack:

   ```sh
   docker compose up --build
   ```

4. Open the frontend at <http://localhost:3000> and API docs at <http://localhost:8000/docs>.

Compose uses local PostgreSQL and Redis by default. For Supabase-managed PostgreSQL, set `DATABASE_URL` to the Supabase connection string and use the Compose override in [Development setup](docs/DEVELOPMENT_SETUP.md); local Postgres should not also be started.

## Repository map

- `frontend/` — Next.js App Router UI and typed API client.
- `backend/` — FastAPI modular monolith, persistence foundation, and tests.
- `infrastructure/` — Dockerfiles and Compose configuration.
- `docs/` — architecture and setup decisions.
See [Development setup](docs/DEVELOPMENT_SETUP.md), [Database design](docs/DATABASE_DESIGN.md), [Authentication and sessions](docs/AUTHENTICATION.md), [Architecture](docs/ARCHITECTURE.md), and [Technology stack](docs/TECHNOLOGY_STACK.md) for details.
