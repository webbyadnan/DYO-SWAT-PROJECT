# Project context

## Product

DYO Swat is a public youth platform for District Youth Office Swat. Its audience is primarily young people aged 15–29, alongside parents, partners, mentors and DYO officials.

The public application covers:

- opportunities and structured training programs;
- events, reports, news, notices and galleries;
- Emerging Youth, Talented Youth, Active Youth and approved youth profiles;
- current and former DYO officers;
- Jawan Markaz, youth services, mentors and appointments;
- applications, registrations, volunteering and reference-number status checks;
- contributions through volunteering, donations and public participation.

Youth profiles remain private by default and may be published only after DYO review and the young person's consent.

## Approved experience

- The client approved the current static prototype's structure and visual direction.
- DYO logo colors replace the earlier black-and-blue technology look.
- The navigation contains Home, Youth of Swat dropdown, Leaders, Projects, Events and About.
- Youth of Swat contains separate Emerging Youth and Talented Youth routes.
- Programs and opportunities are presented together.
- Apply, Register, Status and appointment actions should open accessible modal forms rather than forcing a separate page transition.
- The website should be focused, mobile responsive and avoid unnecessary homepage length.
- Footer content and structure must remain consistent across every page.

## Current technical state

- The canonical GitHub repository is the private `webbyadnan/DYO-SWAT-PROJECT` repository. The former `gfixdigital` remote was compromised and is retained locally only as a fetch-only recovery reference with pushing disabled.

- React 19, TypeScript, Vite, Tailwind CSS 4, React Router and Lucide React are installed.
- Strict TypeScript checking is required across frontend components, shared models and future API handlers.
- The homepage, shared header, shared footer and route foundation exist under `src/`.
- Opportunities, opportunity detail and program detail pages are implemented under `src/pages/` with typed data and reusable cards.
- Services, Jawan Markaz, mentors, mentor booking and contact are reviewed and complete, with reusable cards, a shared appointment dialog and mock form references.
- Youth registration, apply, volunteer and application status are implemented with the same shared accessible modal, reusable form controls and mock `REG-`/`APP-`/`VOL-` references.
- All planned public routes have reviewed React implementations. The migration placeholder was removed and unknown paths now show a dedicated React not-found page.
- `static-site/` is the approved content and visual source of truth.
- Vercel is configured to serve the React SPA with deep-link fallback to `index.html`.
- `scripts/copy-static-prototype.mjs` retains the approved prototype in the Vite output as reference material.
- Public Supabase and ImageKit configuration plus server-only credentials are stored locally in ignored environment configuration.
- The Express TypeScript API foundation provides health, not-found and normalized error responses, a server-only Supabase client, verified bearer sessions and active-admin protection for internal routes.
- Validated public APIs now cover applications, youth registrations, volunteers, appointments, contact messages and reference-plus-phone application status lookup. Public forms are not connected to them yet.
- RLS-backed public reads cover published opportunities, programs/batches, events, news, officers, services, mentors/availability and consent-approved youth projections.
- Public React content pages now consume those typed read contracts and retain approved prototype data only as a recoverable fallback until the default-off API is enabled. Public submission forms remain mocked.
- The operations interface uses Radix UI primitives, ShadCN-style local components and Lucide icons. Its routed foundation includes Applications, Youth Registry, Volunteers, Programs & Events, Content, Media and Settings sections. The guarded route is enabled only when `VITE_ADMIN_BASE_PATH` is configured and requires a verified active administrator session.
- Submission review queues and detail views live under `src/admin/reviews/`. They use typed demo records and a replaceable adapter, keep youth profiles private until consent and approval are recorded, represent documents only as protected metadata, and simulate every mutation in memory.
- Service request queues and operations log views live under `src/admin/operations/`. Five typed request queues cover mentor appointments, Jawan Markaz/facility requests, contact messages, complaints/suggestions and partnership requests with search, filters, assignment, internal notes, response state and archive controls. Notification records show masked recipients, delivery state, failure reasons and confirmation-based simulated retries. Status-history and audit-log views are append-only, expose request IDs in errors, and intentionally define no fields for secrets or raw payloads.
- Review and operations adapters now call protected internal APIs with the active Supabase access token. The server verifies active-admin status on every request, validates input, paginates and filters records, records audit/status history, and returns normalized errors with request IDs. Notification retry dispatch is server-controlled and recipient details remain masked in the browser.
- Delivery and editorial adapters now call protected `/api/internal/content/*` routes instead of session-only demo stores. Typed mappings cover opportunities, programs/batches, events, news/notices, projects, officers, services, mentors, media/galleries and homepage/office/website settings.
- Admin media uploads go directly to ImageKit using ten-minute HMAC-SHA1 authentication generated by the server. Upload progress and retry are shown in React; only public delivery metadata is persisted after success, and publishable assets require alt text and credit.
- Youth publication remains consent- and approval-gated in both the browser and API. Applicant documents are exposed to admins as metadata plus short-lived authorized links; private bucket credentials and admin secrets never enter browser responses.
- Ordered Supabase migrations now define the core domain schema, explicit RLS/grants, consent-gated public youth projection and private applicant-document bucket. Safe seed data stays unpublished and contains no real people.
- Supabase Auth sign-in, recovery, sign-out, session restoration/refresh and the protected route guard live under `src/admin/auth/`. Every protected screen is verified through `/api/internal/session` before rendering; missing, expired or inactive sessions use sign-in, concealed not-found or retry states, and redirect-back is limited to the configured admin base path.
- There is no public administrator registration and no additional role: `admin` is the single full-access role.
- Hosted runtime verification confirms the Auth administration API and private `application-documents` bucket, but normal PostgREST reads currently return `PGRST205` because the application migrations are not present in the hosted schema cache. The migrations, first active administrator profile and live protected-session check remain deployment gates.

## Planned backend architecture

- Supabase: PostgreSQL database and admin authentication
- Supabase Storage: private applicant documents with RLS and expiring authorized URLs
- ImageKit: approved public media delivery, transformations and storage
- Vercel serverless functions: TypeScript Express-style API handlers under `api/`
- Resend: transactional application/status email and Supabase Auth SMTP delivery
- Browser: Supabase anonymous/public access only where explicitly allowed
- Server: Supabase service-role and ImageKit private credentials only

Proposed data modules include opportunities, programs/batches, applications, application status history, events, registrations, youth profiles and consent, mentors, appointments, news, media, officers, services, facility requests, settings, notifications and audit logs.

## Current priorities

1. Review the completed A1-3 admin content/media integration and finish the public-form React adapter integration.
2. Apply the reviewed migrations to the hosted Supabase project after explicit runtime/deployment confirmation.
3. Invite the first administrator, add the matching active profile and complete the protected-session smoke test.
4. Complete cross-browser/accessibility regression testing and production anti-abuse controls.
5. Deploy only after the user confirms the runtime and deployment phase.

## Admin API integration

The A1-3 integration-owner branch replaces the approved delivery/editorial demo adapters without redesigning their UI. The protected API is implemented in dedicated modules and uses the already merged A2-4 authentication boundary. Hosted runtime mutation checks remain blocked until migrations and the first active administrator are explicitly approved.

## Deferred runtime checkpoint

When Docker/Supabase tooling is available, run a clean `supabase db reset` and `supabase db lint`, apply the reviewed migrations to a safe development project, invite the first Supabase Auth administrator, insert the matching active `admin_profiles` row through a controlled server-side operation, and verify `GET /api/internal/session` for missing, invalid, inactive and active-admin sessions. Do not configure `VITE_ADMIN_BASE_PATH` in a production deployment before this checkpoint passes.

## Non-negotiable constraints

- Preserve the approved prototype during migration.
- Do not publish invented information as official DYO data.
- Clearly distinguish confirmed official content from temporary demo content.
- Protect applicant documents, phone numbers, consent and unpublished youth profiles.
- Keep private keys and privileged operations out of the frontend bundle.
- Do not treat the non-obvious operations path as authentication; enforce active-admin access on the server and return not-found for unauthorized requests.
