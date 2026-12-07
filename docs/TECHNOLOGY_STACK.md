# Technology stack

| Area | Foundation |
|---|---|
| Frontend | Next.js App Router, React, TypeScript strict mode, Tailwind CSS, shadcn/ui-compatible primitives, Lucide |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy 2, Alembic |
| Data | PostgreSQL (local Compose or Supabase-managed), Redis reserved for workers |
| Quality | ESLint, Prettier, Ruff, Pytest |
| Runtime | Docker and Docker Compose |

Dependencies are deliberately limited to the platform foundation. Supabase clients, AI SDKs, embedding/vector stores, and worker frameworks are deferred until their corresponding features are designed.
