# DYO Swat backend and admin plan

## Goal

Turn the approved React website into a secure, admin-managed application without changing its client-approved public design. Public content will come from Supabase, public media will be delivered through ImageKit, sensitive applicant documents will stay in private Supabase Storage, and transactional email will be sent through Resend from Vercel serverless functions.

## Agreed production architecture

| Layer | Responsibility |
| --- | --- |
| React + Vite + TypeScript | Public website and authenticated operations interface |
| React Router | Public routes plus an environment-configured operations route that is never `/admin` |
| Radix UI + Lucide React | Accessible primitives with a richer ShadCN-style operations interface |
| Supabase Postgres | Structured content, submissions, status history, roles, settings and audit records |
| Supabase Auth | Invite-only administrator authentication |
| Supabase private Storage | CNIC/Form-B files, certificates and other sensitive applicant documents |
| ImageKit | Approved public photos, galleries, thumbnails and optimized website media |
| Vercel serverless functions | Validation, authorization, reference numbers, privileged database work, signed uploads and notifications |
| Resend | Transactional emails and Supabase Auth email delivery |

The browser may use the Supabase publishable key. Supabase secret keys, ImageKit private keys and Resend keys must exist only in Vercel/server environments.

## Admin access model

There is one application role: `admin`. An active administrator can manage content, submissions, public profiles, media, settings, notifications and audit records. Infrastructure secrets are never shown in the interface and remain server-only.

Admin accounts are invite-only. Public visitors do not need accounts for applications, registrations, volunteering or status checks.

The operations route is fixed at `/dyo-admin` and must not be replaced by `/admin`. Legacy `/admin...` bookmarks redirect to `/dyo-admin`; that alias is not the canonical route and does not bypass authentication. The stable path prevents deployment configuration mismatches, but it is not treated as a secret or security boundary. Production access requires a valid Supabase session, an active `admin` record checked by the server, rate limiting and audit logging. Unauthenticated or inactive access returns the same not-found experience as an unknown route.

The current dashboard is a local design preview only. `VITE_ENABLE_ADMIN_DESIGN_PREVIEW` is ignored by production builds; the production operations route remains disabled until authentication and authorization are implemented.

## Admin design system

The admin uses accessible Radix UI primitives with locally owned ShadCN-style components. It keeps the requested clean light structure while providing richer operational hierarchy:

- light grey application canvas, white work surfaces and dark slate text;
- restrained teal primary actions, semantic success/warning/error colors, layered data surfaces and DYO identity in the logo only;
- fixed desktop navigation, temporary mobile drawer and compact top application bar;
- consistent 8px/16px spacing, 40px minimum controls, readable tables and visible keyboard focus;
- compact metric visualizations, activity charts, progress timelines, contextual menus and data-rich review queues;
- reusable loading skeletons, empty states, recoverable error panels, field errors, confirmation dialogs and toasts;
- responsive cards at small widths and tables that become mobile-safe summaries where needed;
- Lucide React icons throughout, with text labels retained for primary actions.

Every mutation will report a clear success or error result. API errors include a request ID that an administrator can provide when reporting a problem. Destructive actions require explicit confirmation, and high-impact publication/status changes are recorded in the audit log.

## Admin navigation and pages

In the route examples below, `<operations-base>` means the private environment-configured base path.

### 1. Dashboard — `<operations-base>`

- Open opportunities, upcoming events and approaching deadlines
- New applications, youth profiles, volunteer entries and appointment requests
- Items awaiting review or publication
- Recent admin activity and failed email notifications
- Quick actions: create opportunity, add event, publish notice and upload gallery media

### 2. Opportunities and programs

Routes:

- `<operations-base>/opportunities`
- `<operations-base>/opportunities/new`
- `<operations-base>/opportunities/:id`
- `<operations-base>/programs`
- `<operations-base>/programs/:id`
- `<operations-base>/programs/:id/batches/:batchId`

Opportunity details include title, category, organizer, eligibility, age range, gender, location, seats, deadline, status, application fields, official source, SEO fields and publication state. Program details include batches, registration windows, trainers, venues and completion reports.

### 3. Events

Routes:

- `<operations-base>/events`
- `<operations-base>/events/new`
- `<operations-base>/events/:id`

Event details include schedule, venue/map, capacity, registration status, reminders, partners, attendance, audience figures, report, gallery and completion state.

### 4. Applications — `<operations-base>/applications`

The list supports search, opportunity, status, date and eligibility filters. The detail page `<operations-base>/applications/:id` shows:

- Applicant data and eligibility answers
- Private documents through short-lived signed URLs
- Internal notes that never appear publicly
- Status history and assigned reviewer
- Actions: mark under review, request information, shortlist, approve, reject or archive
- Email history and a controlled “resend notification” action

Status flow: `received → under_review → information_requested → shortlisted → approved/rejected → archived`.

### 5. Youth registry — `<operations-base>/youth`

The youth profile detail page shows private submission data, talent categories, evidence and consent. Publication is a separate admin action.

Status flow: `private_submitted → under_review → consent_pending → approved → published/unpublished → archived`.

Only an approved public projection is exposed to the website. Phone numbers, identity documents, private notes and unpublished profiles are never returned by public endpoints.

### 6. Volunteers and contributions

- `<operations-base>/volunteers`
- `<operations-base>/contributions`
- Detail pages with availability, interests, assigned activity, notes and status

### 7. Mentors, appointments and Jawan Markaz requests

- `<operations-base>/mentors`
- `<operations-base>/appointments`
- `<operations-base>/facility-requests`

Admins can maintain demo/real mentor profiles, availability, appointment outcomes and facility-request status.

### 8. News, notices, projects and reports

- `<operations-base>/news`
- `<operations-base>/notices`
- `<operations-base>/projects`
- `<operations-base>/reports`

Each editor supports draft, scheduled, published and archived states, official source links, attachments and preview before publication.

### 9. Gallery and media — `<operations-base>/media`

- Upload approved public images to ImageKit using server-generated authentication
- Record alt text, caption, credit, activity date, tags and linked event/project
- Create albums and select homepage media
- Replace or unpublish media without changing sensitive application storage

### 10. Officers, services and site settings

- `<operations-base>/officers`: current and former officers, term dates, profile and ordering
- `<operations-base>/services`: public services and Jawan Markaz facilities
- `<operations-base>/settings`: office contact data, opening hours, urgent banner, social links, homepage selections and default SEO

Changing the current officer should automatically move the previous officer into history rather than delete the record.

### 11. Messages and requests

- `<operations-base>/messages`: contact messages, complaints and suggestions
- `<operations-base>/partnerships`: sponsorship/partnership requests
- Assignment, internal notes, response status and archive controls

### 12. System

- `<operations-base>/users`: invite and disable administrators
- `<operations-base>/notifications`: delivery status, failure reason and safe resend controls
- `<operations-base>/audit-log`: actor, action, entity, before/after summary and timestamp

## Database modules

Implementation status (17 November 2026): five ordered migrations under `supabase/migrations/` now define 37 tables, shared enums/helpers, public-read policies, active-admin management policies, consent-gated youth publication, the private applicant-document bucket and active-submission duplicate guards. They have passed repository-level structural checks but still require `supabase db reset` and `supabase db lint` in a machine with the Supabase CLI and Docker before remote application.

Initial migrations will cover:

- `admin_profiles` with one `admin` role and an active/disabled state
- `opportunities`, `programs`, `program_batches`
- `applications`, `application_documents`, `application_status_history`, `application_notes`
- `events`, `event_registrations`, `event_reports`, `event_partners`
- `youth_profiles`, `youth_talents`, `youth_consents`, `public_youth_profiles`
- `volunteer_registrations`, `contribution_requests`
- `mentors`, `mentor_availability`, `appointments`, `facility_requests`
- `news_posts`, `notices`, `projects`, `reports`
- `media_assets`, `gallery_albums`, `gallery_items`
- `officers`, `services`, `site_settings`
- `contact_messages`, `partnership_requests`
- `notification_templates`, `notification_deliveries`, `audit_logs`

Every table in an exposed schema must have explicit grants and Row Level Security. Public reads return only published columns. Public submissions go through validated server endpoints; they do not receive broad table access.

## API foundation

Implementation status (17 November 2026): the dependent `codex/api-auth-foundation` branch adds a typed server-only Supabase client, normalized error handling, Zod parsing helpers, an audit writer and active-admin middleware. `GET /api/internal/session` is the first protected integration endpoint. The follow-up `codex/public-submission-api` branch implements the five planned public write endpoints plus reference-and-phone application status lookup, strict shared contracts, phone normalization, non-cacheable responses and database duplicate guards. `codex/public-content-api` adds paginated published-content reads through a publishable-key client so RLS remains an independent enforcement layer. Runtime/live verification remains dependent on applying the migrations to a safe development project.

Public endpoints:

- `GET /api/public/opportunities`, programs, events, news, officers, services and approved media
- `POST /api/public/applications`
- `POST /api/public/youth-registrations`
- `POST /api/public/volunteers`
- `POST /api/public/appointments`
- `POST /api/public/contact`
- `POST /api/public/application-status` using reference number plus phone verification

Admin endpoints:

- Authenticated CRUD under `/api/internal/*`
- Active-admin checks on every action
- Server-side validation and normalized error responses
- Pagination, filtering and safe sorting
- Audit event for every publish, status, role and settings mutation
- Idempotency for submissions and notification retries

Upload endpoints:

- `/api/internal/media/auth` returns short-lived ImageKit upload authentication
- `/api/internal/documents/:id/url` returns an authorized, short-lived Supabase signed URL
- Public forms use controlled private-document upload paths and allowed file type/size rules

## Email plan with Resend

Initial transactional templates:

1. Submission received with reference number
2. Application status changed
3. More information requested
4. Event registration confirmation/reminder
5. Appointment/facility request confirmation
6. Admin invitation and password recovery through Supabase Auth SMTP

Every send is server-side and recorded in `notification_deliveries`. Retry operations use an idempotency key so the same email is not sent twice accidentally.

Resend sends outbound transactional email; it is not a normal shared inbox. A real mailbox provider is still required if DYO staff need to receive and reply from addresses such as `info@yourdomain`.

## Domain checklist

After purchasing the domain:

1. Add the apex domain and `www` domain to the Vercel project.
2. Apply the DNS records shown by Vercel and select one canonical domain.
3. Set `APP_URL` to the canonical HTTPS URL.
4. Add the production URL and approved callbacks to Supabase Auth URL settings.
5. Add a transactional email subdomain such as `mail.example.gov.pk` or `notify.example.org` to Resend.
6. Add the exact SPF, DKIM and verification records generated by Resend.
7. Create domain-scoped sending-only Resend keys for application notifications and Supabase Auth SMTP.
8. Configure a real reply mailbox separately if `EMAIL_REPLY_TO` should accept responses.

Do not send registrar, Vercel, Supabase, ImageKit or Resend passwords through chat or commit them to Git.

## Credentials and configuration

| Environment/config name | Get it from | Exposure | When needed |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase project Connect/API settings | Public browser config | Foundation |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (`sb_publishable_...`) | Public browser config; protected by RLS | Foundation |
| `SUPABASE_URL` | Supabase project Connect/API settings | Server-only runtime configuration, though the URL itself is not secret | Foundation/API |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase project API settings; same non-secret value as the browser publishable key | Server runtime public-read client constrained by RLS | Public content API |
| `SUPABASE_SECRET_KEY` | Supabase secret key (`sb_secret_...`) | Server only; bypasses RLS | Foundation/API |
| `PUBLIC_CONTENT_ENABLED` | Deployment environment; defaults to `false` | Server-only release switch | Enable after database verification |
| `PUBLIC_SUBMISSIONS_ENABLED` | Deployment environment; defaults to `false` | Server-only release switch | Enable only after database and anti-abuse verification |
| `SUPABASE_PROJECT_REF` | Supabase project settings/URL | Migration config | Foundation |
| `SUPABASE_DB_PASSWORD` | Supabase database settings | Migration/CI secret only | Foundation |
| `SUPABASE_ACCESS_TOKEN` | Scoped Supabase personal access token | Optional CLI/CI secret | Only if automated project linking is used |
| `VITE_IMAGEKIT_PUBLIC_KEY` | ImageKit Developer options | Public browser config | Media phase |
| `VITE_IMAGEKIT_URL_ENDPOINT` | ImageKit URL endpoints | Public browser config | Media phase |
| Admin route | Fixed in application code as `/dyo-admin`; no environment variable is required | Public navigation path, protected by authentication and server authorization | Admin activation |
| `VITE_ENABLE_ADMIN_DESIGN_PREVIEW` | Local development only | Browser config; production build ignores it | Design approval only |
| `IMAGEKIT_PRIVATE_KEY` | Restricted ImageKit API key | Server only | Media phase |
| `RESEND_API_KEY` | Domain-scoped sending-only Resend key | Server only | Notification phase |
| `EMAIL_FROM` | Verified Resend sender, for example `DYO Swat <notifications@mail.example.org>` | Server config | Notification phase |
| `EMAIL_REPLY_TO` | Real monitored mailbox | Server config | Notification phase |
| `RESEND_WEBHOOK_SECRET` | Resend webhook settings | Optional server-only secret | Delivery webhooks |
| `APP_URL` | Canonical Vercel production domain | Server config | Domain/deployment phase |

The separate Resend key used as the Supabase custom SMTP password belongs in Supabase Auth SMTP settings, not in the React application or Git repository.

### Required to start the foundation

- Supabase project URL
- Supabase project reference
- Supabase publishable key (`sb_publishable_...`)
- Supabase secret key (`sb_secret_...`) — server only
- Supabase database password — migration tooling only

### Required for public media

- ImageKit public key
- ImageKit URL endpoint
- ImageKit restricted private key with only the media permissions the application needs — server only

### Required after the domain is available

- Resend domain-scoped sending API key — server only
- A separate Resend SMTP/API key for Supabase Auth mail
- Verified sender address and reply-to address
- DNS access to add Vercel and Resend records

### Optional automation credentials

- Scoped Supabase personal access token for CLI/CI linking
- Vercel token only if dashboard/GitHub deployment is not sufficient
- Resend webhook signing secret when delivery webhooks are enabled

Never place secret, private, database-password or access-token values in `VITE_` variables.

## Delivery phases

### Phase 1 — foundation

- Environment contract and local/preview/production separation
- Supabase migrations, generated TypeScript types and seed strategy
- RLS, private buckets, the single `admin` role and invite-only admin auth
- Vercel function router, validation, error handling and audit utility
- Protected admin shell with dashboard/navigation placeholders

### Phase 2 — core content and submissions

- Opportunities/programs/events/news/officers/services CRUD
- Public read adapters replacing temporary frontend data
- Applications, youth registration, volunteer, appointment and contact APIs
- Admin application and youth review workflows

### Phase 3 — media and notifications

- ImageKit media manager and gallery linking
- Private document review URLs
- Resend notification templates, delivery log and retries
- Domain, sender and Supabase Auth SMTP configuration

### Phase 4 — hardening and launch

- Import/reconcile approved prototype data
- Rate limiting, spam protection, file validation and audit review
- Backup/restore test, role-permission test and data-retention policy
- End-to-end mobile/admin regression and production launch checklist

## Definition of backend/admin foundation complete

- Migrations reproduce the schema from an empty Supabase project.
- Every exposed table has reviewed grants and RLS policies.
- An invited, active administrator can sign in and use the protected operations route; inactive or unauthenticated access receives a not-found response.
- Public and admin API requests use runtime validation and typed responses.
- Secret keys are server-only and absent from the browser bundle.
- Sensitive documents use a private bucket and expiring authorized URLs.
- Admin shell, navigation, dashboard states and audit logging work.
- Typecheck, build and security-focused integration tests pass.
