# DYO Swat API foundation

The Vercel serverless entry point is `api/index.ts`. It exposes:

- `GET /api/health` — public process-health response with a request ID.
- `/api/internal/*` — protected operations API. Every request must include `Authorization: Bearer <Supabase access token>`.
- `GET /api/internal/session` — returns the currently verified active administrator and is the first protected integration check.

## Authorization flow

1. Parse one bearer token with a strict length limit.
2. Call Supabase Auth `getUser(token)` so identity is verified by the Auth server rather than trusted from client session data.
3. Query `admin_profiles` with the server-only Supabase client and require `role = admin` plus `is_active = true`.
4. Return the same API not-found response for missing, invalid, non-admin and disabled sessions.
5. Place the minimal administrator context in `response.locals` for downstream handlers.

The environment-configured operations path is only a discoverability measure. This middleware and database RLS are the security boundaries.

## Server environment

```text
SUPABASE_URL
SUPABASE_SECRET_KEY
```

Both are read lazily on the server. The secret key must never use a `VITE_` prefix or appear in browser code, logs, responses or committed files.

## Shared utilities

- `_lib/errors.ts` normalizes malformed JSON, validation, HTTP and unexpected errors with request IDs.
- `_lib/validation.ts` provides Zod body and pagination parsing.
- `_lib/audit.ts` writes typed audit events and fails closed when an audit insert fails.
- `_lib/database.types.ts` is a temporary typed subset for foundation tables. Replace it with CLI-generated database types after a clean migration reset.

The implementation follows Supabase's official [`getUser(jwt)`](https://supabase.com/docs/reference/javascript/auth-getuser) and [server-side client](https://supabase.com/docs/reference/javascript/auth) guidance. It disables session persistence, refresh and URL detection in the Vercel runtime.

## Tests

Run the isolated API suite with:

```bash
npm run test:api
```

The suite compiles API/shared TypeScript into ignored `.tmp/api-test/` output and uses Node's built-in test runner over an ephemeral HTTP server. Supabase is replaced by a typed injected gateway; no live credentials or database are used. It covers request IDs, missing/invalid tokens, inactive or missing admin profiles, successful active-admin sessions, cache headers, database failures, malformed JSON and audit-write failures.
