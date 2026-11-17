# DYO Swat API foundation

The Vercel serverless entry point is `api/index.ts`. It exposes:

- `GET /api/health` — public process-health response with a request ID.
- `POST /api/public/applications` — submit an application to a published, currently open opportunity.
- `POST /api/public/youth-registrations` — submit a private youth profile and explicit publication-consent choice.
- `POST /api/public/volunteers` — register a volunteer.
- `POST /api/public/appointments` — request a mentor or guidance appointment.
- `POST /api/public/contact` — submit a contact message, complaint or suggestion.
- `POST /api/public/application-status` — check an application using its reference number and normalized phone number.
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
- `_lib/publicSubmissions.ts` is the server-only submission gateway; route tests replace it with a typed in-memory gateway.

## Public submission safeguards

- Bodies are strict runtime-validated contracts with field-size and collection limits.
- Pakistani mobile formats such as `0300...`, `92...` and `+92...` are stored in one normalized form.
- Youth registry submissions remain private by default; publication consent is recorded separately and never publishes a profile automatically.
- Application availability is checked against publication state, open status and registration dates on the server.
- Active application, youth-profile and volunteer duplicates are rejected by database indexes, not only by process-local checks.
- Status lookup requires both the application reference and normalized phone number and returns no applicant identity or internal notes.
- Responses are non-cacheable and unexpected database details are not returned to clients.

Private document uploads, distributed rate limiting/spam controls and transactional email are intentionally separate follow-up work and must be completed before production launch.

The routes are disabled by default. Set the server-only `PUBLIC_SUBMISSIONS_ENABLED=true` only after migrations, live gateway tests and production anti-abuse controls pass. When disabled, these paths receive the normal API not-found response.

The implementation follows Supabase's official [`getUser(jwt)`](https://supabase.com/docs/reference/javascript/auth-getuser) and [server-side client](https://supabase.com/docs/reference/javascript/auth) guidance. It disables session persistence, refresh and URL detection in the Vercel runtime.

## Tests

Run the isolated API suite with:

```bash
npm run test:api
```

The suite compiles API/shared TypeScript into ignored `.tmp/api-test/` output and uses Node's built-in test runner over an ephemeral HTTP server. Supabase is replaced by typed injected gateways; no live credentials or database are used. It covers authentication, request IDs, cache controls, normalized validation/errors, audit failures, public submission receipts, phone normalization, opportunity availability, duplicate handling, private youth defaults and privacy-safe application status lookup.
