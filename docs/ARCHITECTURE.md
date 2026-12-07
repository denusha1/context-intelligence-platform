# Architecture

## Shape

CIP starts as a modular monolith. The frontend and backend are separate deployable applications in one repository; the backend owns domain behavior and persistence. This keeps deployment and local development simple while preserving clear boundaries for later scaling.

```text
Browser -> Next.js frontend -> /api/v1 -> FastAPI
                                      -> services -> repositories -> PostgreSQL/Supabase
                                      -> integrations (future)
Redis is reserved for future background work.
```

Backend modules are split into `api` (routing and versioning), `schemas` (request/response validation), `models` (SQLAlchemy mappings), `services` (use-case orchestration), `repositories` (persistence access), `core` (settings, logging, errors), `database`, and `integrations`. Keep HTTP concerns in routes and business rules in services.

The frontend uses the App Router, reusable UI components, and feature-oriented space under `src/features`. API calls go through the centralized typed client in `src/lib/api`. The initial page is a small foundation screen rather than a dashboard.

## Decisions

- **Modular monolith:** one API process and one web app avoid premature service coordination.
- **Independent frontend/backend:** separate package and dependency manifests allow independent builds and deployment.
- **PostgreSQL:** local Compose Postgres is convenient offline; a Supabase-managed Postgres URL can be used without running local Postgres.
- **Supabase Auth and Storage:** environment placeholders are present, but auth and storage are deliberately not integrated in this foundation.
- **Redis:** included as an optional future worker dependency, not used by the initial request path.
- **Readiness:** `/api/v1/ready` checks the configured database when a database URL exists. Without one, the stateless foundation reports ready. Health responses do not include connection details.

## Request flow and errors

FastAPI validates request and response models with Pydantic. API routes invoke services, which use repositories for persistence. A centralized exception handler returns a stable JSON error shape for unexpected failures; validation errors retain FastAPI's structured response. Structured logs include timestamps and severity, with no secrets in responses.

## Future boundaries

Add provider integrations and retrieval pipelines behind `integrations` and service interfaces. Introduce workers only when asynchronous workloads exist. Do not split into microservices without measured scaling or ownership needs.
