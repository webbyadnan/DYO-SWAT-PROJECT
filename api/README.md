# DYO Swat API foundation

`index.ts` is the only deployable Vercel Function. Route modules, helpers and tests intentionally begin with `_`; Vercel bundles them into the entry function without counting them as separate Hobby-plan functions. Keep new non-entry TypeScript files private by following the same naming rule.

The Vercel serverless entry point is `api/index.ts`. It exposes:

- `GET /api/health` — public process-health response with a request ID.
- `GET /api/public/opportunities` and `GET /api/public/opportunities/:slug` — published opportunity list/detail.
- `GET /api/public/programs` and `GET /api/public/programs/:slug` — published programs and public batches.
- `GET /api/public/events` and `GET /api/public/events/:slug` — published events.
- `GET /api/public/news` and `GET /api/public/news/:slug` — published news.
- `GET /api/public/officers` — current and former published officers.
- `GET /api/public/services` — published youth and Jawan Markaz services.
- `GET /api/public/mentors` — published mentors with future public availability.
- `GET /api/public/youth-profiles` — consent-gated, approved public youth projections and talent categories.
- `POST /api/public/applications` — submit an application to a published, currently open opportunity.
- `POST /api/public/youth-registrations` — submit a private youth profile and explicit publication-consent choice.
- `POST /api/public/volunteers` — register a volunteer.
- `POST /api/public/appointments` — request a mentor or guidance appointment.
- `POST /api/public/contact` — submit a contact message, complaint or suggestion.
- `POST /api/public/application-status` — check an application using its reference number and normalized phone number.
- `/api/internal/*` — protected operations API. Every request must include `Authorization: Bearer <Supabase access token>`.
- `GET /api/internal/session` — returns the currently verified active administrator and is the first protected integration check.
- `GET /api/internal/content/:kind` — list one validated admin content/settings collection.
- `POST /api/internal/content/:kind` — create or update a validated record and write an audit event.
- `GET /api/internal/content/media/upload-auth` — return a ten-minute ImageKit upload signature; never returns the private key.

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
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
PUBLIC_CONTENT_ENABLED
PUBLIC_SUBMISSIONS_ENABLED
IMAGEKIT_PRIVATE_KEY
IMAGEKIT_PUBLIC_KEY
IMAGEKIT_URL_ENDPOINT
```

They are read lazily on the server. The publishable key is constrained by RLS; the Supabase secret and ImageKit private keys must never use a `VITE_` prefix or appear in browser code, logs, responses or committed files. The ImageKit public key and URL endpoint may fall back to the matching public `VITE_IMAGEKIT_*` settings. Both feature switches default to `false`.

Transactional submission receipts additionally use these server-only settings:

```text
EMAIL_ENABLED=false
RESEND_API_KEY
EMAIL_FROM
EMAIL_REPLY_TO
EMAIL_LOGO_URL
APP_URL
```

`EMAIL_ENABLED` defaults to `false`. When enabled, the API renders a branded HTML and plain-text message, records a masked delivery row and calls Resend with a reference-based idempotency key. Email rejection is recorded but does not turn an already-saved public submission into an API failure. See `docs/EMAIL-SERVICE.md` for domain and production setup.

## Shared utilities

- `_lib/errors.ts` normalizes malformed JSON, validation, HTTP and unexpected errors with request IDs.
- `_lib/validation.ts` provides Zod body and pagination parsing.
- `_lib/audit.ts` writes typed audit events and fails closed when an audit insert fails.
- `_lib/database.types.ts` is a temporary typed subset for foundation tables. Replace it with CLI-generated database types after a clean migration reset.
- `_lib/publicSubmissions.ts` is the server-only submission gateway; route tests replace it with a typed in-memory gateway.
- `_lib/adminContentData.ts` maps protected delivery/editorial DTOs to the existing Supabase schema, validates publication/date/media rules and creates ImageKit upload signatures.

## Public submission safeguards

- Bodies are strict runtime-validated contracts with field-size and collection limits.
- Pakistani mobile formats such as `0300...`, `92...` and `+92...` are stored in one normalized form.
- Youth registry submissions remain private by default; publication consent is recorded separately and never publishes a profile automatically.
- Application availability is checked against publication state, open status and registration dates on the server.
- Active application, youth-profile and volunteer duplicates are rejected by database indexes, not only by process-local checks.
- Status lookup requires both the application reference and normalized phone number and returns no applicant identity or internal notes.
- Responses are non-cacheable and unexpected database details are not returned to clients.

Application documents use short-lived signed uploads to the private Supabase bucket. The server verifies stored size/type metadata, moves accepted files under the application ID and persists only protected metadata. Public submission routes use durable Supabase-backed counters keyed by a server-secret hash of the client address; raw addresses are never stored. Resend domain and controlled delivery checks have passed.

The routes are disabled by default. Set the server-only `PUBLIC_SUBMISSIONS_ENABLED=true` with a strong unique `PUBLIC_RATE_LIMIT_SECRET` after the hosted migrations are applied. When disabled, these paths receive the normal API not-found response.

## Public content reads

List endpoints accept validated `page`, `pageSize` and `search` query parameters. Opportunities also accept `category` and public `status`; programs accept `category` and `featured`; events accept `timing=all|upcoming|completed`; news accepts `category`.

Public content uses a separate Supabase client configured with `SUPABASE_PUBLISHABLE_KEY`, not the secret key. Database RLS therefore independently enforces published content, published media, active mentor availability, and approved/granted-consent youth projections. The gateway also applies explicit publication filters and maps only public DTO fields. Successful reads use short CDN caching; validation, not-found and server errors are not intentionally cached.

These routes are also default-off. Set `PUBLIC_CONTENT_ENABLED=true` only after applying and verifying the database migrations. `SUPABASE_PUBLISHABLE_KEY` is the same non-secret publishable value used by the browser, provided under a server runtime name so API code does not depend on Vite variables.

The implementation follows Supabase's official [`getUser(jwt)`](https://supabase.com/docs/reference/javascript/auth-getuser) and [server-side client](https://supabase.com/docs/reference/javascript/auth) guidance. It disables session persistence, refresh and URL detection in the Vercel runtime.

## Tests

Run the isolated API suite with:

```bash
npm run test:api
```

The suite compiles API/shared TypeScript into ignored `.tmp/api-test/` output and uses Node's built-in test runner over an ephemeral HTTP server. Supabase is replaced by typed injected gateways; no live credentials or database are used. It covers authentication, request IDs, cache controls, normalized validation/errors, audit failures, protected content CRUD contracts, publication rules, media metadata and ImageKit signing in addition to the public submission/read flows.
