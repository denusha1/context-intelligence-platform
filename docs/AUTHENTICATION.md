# Authentication and sessions

## Flow

The frontend uses Supabase Auth through `@supabase/ssr` and Next.js server actions. Supabase handles passwords, email verification, recovery links, and refresh tokens; the application does not store passwords. Auth cookies are HTTP-only, `SameSite=Lax`, and `Secure` in production. Next.js middleware calls `getClaims()` to validate/refresh the session and protects `/app` and `/reset-password`. Authenticated browser API calls go through the same-origin Next.js proxy, which forwards the access token to FastAPI; FastAPI independently verifies it.

Registration asks Supabase to send a verification email and links back to `/auth/callback`. Once confirmed, the callback exchanges the PKCE code, synchronizes the profile, and routes to `/app`. Login also performs an idempotent profile sync. Password recovery emails return through `/auth/callback?next=/reset-password`; the reset page requires an authenticated recovery session. Logout requests global Supabase sign-out. Password and token values are never logged.

## Profile synchronization

`profiles.id` is the Supabase `auth.users.id`. The server-only Admin client upserts profile data using the user object returned by Supabase Auth, so repeated callbacks/login attempts do not create duplicate profiles. The service-role key is never included in browser bundles. The profiles RLS migration allows authenticated users to read and update only their own profile; trusted server-side profile synchronization uses the service role.

## API token verification

FastAPI exposes `GET /api/v1/auth/me` as a protected example. `get_current_user` verifies the bearer JWT signature, issuer, audience, expiration, required claims, UUID subject, and `authenticated` role. Asymmetric ES256/RS256 signing keys are loaded from Supabase's JWKS endpoint and cached briefly. For older projects still using HS256, the optional server-only `SUPABASE_JWT_SECRET` can be configured during key migration. Do not set it to the anon/publishable or service-role API key. Missing/invalid tokens receive a generic 401; unavailable signing-key infrastructure fails closed with 503. Frontend-supplied user or organization identifiers are never treated as authentication proof.

## Configuration

Set these values in local `.env` and the deployment secret store; do not commit real credentials:

| Variable | Use |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL used by Next.js |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase publishable key (legacy anon key fallback is supported) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used for trusted profile upserts; never prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Canonical application origin for email links; use HTTPS in production |
| `API_INTERNAL_BASE_URL` | Server-side FastAPI origin used by the authenticated proxy |
| `SUPABASE_URL` | Supabase project URL used by FastAPI and server-side clients |
| `SUPABASE_JWKS_URL` | Optional override; defaults to `<SUPABASE_URL>/auth/v1/.well-known/jwks.json` |
| `SUPABASE_JWT_ISSUER` | Optional override; defaults to `<SUPABASE_URL>/auth/v1` |
| `SUPABASE_JWT_AUDIENCE` | JWT audience; defaults to `authenticated` |
| `SUPABASE_JWT_SECRET` | Optional legacy HS256 verification secret, backend only |

## Supabase dashboard setup

1. Enable the Email provider and configure email confirmation and password recovery. Configure SMTP for production delivery.
2. Set the Site URL to the deployed frontend origin. Add exact Redirect URLs for local and deployed origins ending in `/auth/callback` (for example `http://localhost:3000/auth/callback` and `https://your-domain.example/auth/callback`).
3. Prefer asymmetric ES256 or RS256 JWT signing keys so the API can verify through JWKS. Set backend issuer/audience overrides only if the project uses different values.
4. Provide the project URL and publishable key to the frontend; provide the service-role key only to the server runtime/deployment secret store and backend as needed. Never put it in a public environment variable.
5. Configure Supabase password policy to match the UI's minimum 12-character rule with upper/lowercase letters and a number, or adjust `src/lib/auth/validation.ts` and its tests to your organization's policy.

Supabase Auth applies its own limits to sign-in, signup and recovery endpoints. The application does not add a second password endpoint or authentication store.

## Local testing and troubleshooting

Frontend auth actions and profile synchronization are tested with mocked Supabase calls (`npm test`). Backend JWT verification tests use generated signing keys and a mocked JWKS client (`pytest`). Database RLS/profile tests need `TEST_DATABASE_URL` pointing to a disposable local PostgreSQL database; never point it at production. Live email verification and recovery require the dashboard settings and credentials above, so mocked tests do not prove external email delivery.

If login succeeds but the workspace is unavailable, check `API_INTERNAL_BASE_URL` and FastAPI's Supabase issuer/JWKS configuration. If verification/reset links return to the wrong host, check `NEXT_PUBLIC_SITE_URL` and the Supabase Redirect URLs. Do not share service-role keys or JWT secrets when requesting help.
