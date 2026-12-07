# Database design

## Scope and conventions

CIP uses PostgreSQL with synchronous SQLAlchemy 2 sessions. Each tenant-owned record carries an `organization_id`; application queries must scope reads and writes to the authorized organization. IDs use PostgreSQL UUIDs and timestamps use `TIMESTAMPTZ` in UTC. PostgreSQL `now()` provides timestamp defaults; SQLAlchemy sets `updated_at` when ORM updates are issued.

`profiles.id` is the Supabase Auth user UUID and has a foreign key to `auth.users.id`. The application migration does not create or alter the Supabase `auth` schema. For a plain local Compose PostgreSQL instance only, `infrastructure/postgres/init/001-local-auth-stub.sql` adds a minimal test identity table on first database initialization. It is not a replacement for Supabase Auth. Existing Compose volumes do not rerun init scripts; create the local stub manually for those volumes, or use a fresh disposable local volume.

## Entities and relationships

- **organizations** — tenant record with a globally unique lowercase slug, descriptive fields, and lifecycle status.
- **profiles** — user-facing profile keyed directly by `auth.users.id`; it contains no credential or password fields.
- **organization_memberships** — joins users to organizations with role and invitation/active status. A user can have memberships in many organizations, but only one row per organization/user pair.
- **projects** — organization-owned workspaces. Project slugs are unique within their organization, so different organizations may reuse a slug.
- **audit_logs** — append-only activity history with an optional actor, required organization/resource identity, JSONB metadata, and creation timestamp. ORM updates and deletes are rejected. The repository/service layer should expose insert-only operations.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "identity UUID"
    PROFILES ||--o{ ORGANIZATION_MEMBERSHIPS : joins
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERSHIPS : has
    ORGANIZATIONS ||--o{ PROJECTS : owns
    PROFILES o|--o{ PROJECTS : creates
    ORGANIZATIONS ||--o{ AUDIT_LOGS : records
    PROFILES o|--o{ AUDIT_LOGS : acts

    AUTH_USERS {
        uuid id PK
    }
    PROFILES {
        uuid id PK,FK
        string full_name
        string avatar_url
        string job_title
        timestamptz created_at
        timestamptz updated_at
    }
    ORGANIZATIONS {
        uuid id PK
        string name
        string slug UK
        string status
        timestamptz created_at
        timestamptz updated_at
    }
    ORGANIZATION_MEMBERSHIPS {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        string role
        string status
        timestamptz joined_at
        timestamptz created_at
    }
    PROJECTS {
        uuid id PK
        uuid organization_id FK
        uuid created_by FK
        string name
        string slug
        string status
        timestamptz created_at
        timestamptz updated_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid organization_id FK
        uuid actor_user_id FK
        string action
        string resource_type
        uuid resource_id
        jsonb metadata
        timestamptz created_at
    }
```

## Constraints and deletion behavior

- Organization and project slugs are lowercase alphanumeric segments separated by single hyphens.
- Organizations have `active`, `suspended`, or `archived` status; projects have `active` or `archived`; memberships have `active`, `invited`, or `suspended` status and `owner`, `admin`, `member`, or `viewer` role.
- Membership uniqueness is enforced on `(organization_id, user_id)`.
- Project uniqueness is enforced on `(organization_id, slug)`.
- Deleting a local/Supabase auth user cascades to the profile and memberships. Project creator and audit actor references become null so those records remain.
- Organization deletion cascades membership rows but is restricted while projects or audit history still reference it. This protects project and audit history.
- No soft-delete column is added; `archived` is a lifecycle state for organizations/projects.
- Audit metadata is JSONB because it is intentionally variable event context. Other structured data remains relational.

## Indexing strategy

- The organization slug unique constraint supports direct organization lookup.
- The membership unique constraint supports organization member lookup; `user_id` has a separate index for a user's organization list.
- `(organization_id, status)` supports project lists filtered by tenant and state; the organization/slug unique constraint supports project lookup.
- Audit logs have `(organization_id, created_at)` for tenant timelines, `(actor_user_id, created_at)` for actor history, and `(resource_type, resource_id)` for resource history.

## Configuration and local development

Set `DATABASE_URL` to a SQLAlchemy URL using the psycopg 3 driver, such as `postgresql+psycopg://user:password@host:5432/database`. Supabase projects should use their PostgreSQL connection URL. Keep credentials outside source control. Pool settings can be adjusted with `DATABASE_POOL_SIZE`, `DATABASE_MAX_OVERFLOW`, `DATABASE_POOL_TIMEOUT`, and `DATABASE_POOL_RECYCLE`.

The application uses a synchronous engine and `SessionLocal` because Prompt 01 established a synchronous SQLAlchemy/FastAPI architecture. `get_session` rolls back on request errors and always closes its session. Write services should group related operations with `session.begin()` or `transactional_session()` so they commit together.

## Migration workflow

Migrations are the source of truth for schema changes; `Base.metadata` is imported by Alembic for autogeneration checks. From `backend/`:

```sh
DATABASE_URL='postgresql+psycopg://…' .venv/bin/alembic upgrade head
DATABASE_URL='postgresql+psycopg://…' .venv/bin/alembic revision --autogenerate -m 'describe change'
```

Review every generated migration before committing it. Never run an application migration that creates, alters, or drops Supabase Auth tables. Upgrades preserve existing rows; avoid destructive operations. Downgrades reverse only CIP-owned schema and are intended for isolated development/test databases after reviewing their data impact.

Database integration tests use a separate local PostgreSQL database named with `test` in its name. They create a minimal `auth.users` stub in that isolated database, apply the migration, exercise the schema, and verify downgrade/re-upgrade. From `backend/`, run `TEST_DATABASE_URL='postgresql+psycopg://cip:password@localhost:5432/cip_test' .venv/bin/pytest`. The test fixture refuses a database name without `test` in it and any non-local database host.
