# DYO Swat Web Application

Official web application project for the District Youth Office (DYO), Swat. The platform will publish youth opportunities, programs, events, services, leadership information, media, youth profiles and application services.

The approved frontend prototype has been migrated from static HTML into the production React application. The protected admin workspace, hosted Supabase schema, media integration, private application uploads, durable anti-abuse controls, transactional email and public forms are implemented and live-runtime verified.

## Current project status.

- Approved static prototype: complete and retained in `static-site/`
- React/TypeScript/Vite/Tailwind foundation: complete
- React homepage: migrated
- React opportunities, opportunity detail and program detail: reviewed and complete
- React services, Jawan Markaz, mentors, mentor booking and contact: reviewed and complete
- React youth, organization, events and media pages: reviewed and complete
- React youth registration, apply, volunteer and application status: reviewed and complete
- Public opportunities/programs, events, news, officers, services, Jawan Markaz, mentors and youth profiles use typed API adapters with verified local official-source records as the temporary availability fallback
- Shared accessible modal, reusable cards and live youth, volunteer, contact, appointment and multi-reference application-status form adapters: implemented
- Public route and data loading: lazy routes share a route skeleton, and API-backed public pages render layout-matched shimmer skeletons while their data loads (disabled under `prefers-reduced-motion`)
- Public application, youth registration, volunteer, appointment and contact forms use responsive three-step flows with one active step at a time, branded select controls, visible required-field markers and a custom accessible calendar. Successful submissions retain their confirmation/reference while resetting the form to Step 1. Talent Registry results use an accessible confirmation/error dialog, and optional PDF/DOC/DOCX CV uploads provide real progress, removal and private cleanup. Opportunity applications enforce identity, contact, gender, date-of-birth and Swat residence fields on both client and server.
- Swat tehsil and village/city choices are published from Website Settings in the protected workspace, with a verified local fallback when settings are unavailable.
- Planned public React routes: migrated, integrated and regression-tested
- Public navigation now includes a responsive Explore dropdown for opportunities/training, services, Jawan Markaz, mentors, news, gallery, youth profiles, contributions, archive and contact routes that were previously footer-only.
- React SPA deep-link and not-found handling: complete
- Supabase and ImageKit credentials: locally configured; all eight reviewed schema/RLS/storage migrations are applied to the hosted project and maintained under `supabase/`
- Express TypeScript API: normalized errors/request IDs, active-admin protection, validated submissions and RLS-backed published-content reads
- Operations interface: approved DYO Service Desk system with a fixed institutional shell and fully redesigned inner headers, cards, filters, tables, forms, detail panels, dialogs, media surfaces and a bounded live notification center combining recent contact requests with delivery activity; protected by Supabase sign-in and server-verified sessions
- Admin delivery/editorial data: protected, runtime-validated Supabase CRUD for opportunities, programs, batches, events, news/notices, projects, officers, services, mentors, galleries and site settings. Opportunity, program and event cards support administrator-selected cover media.
- Delivery content ownership is explicit: training programs describe long-term initiatives, batches hold schedules/capacity and opportunities represent application windows. Opportunity deadlines, seat limits and extra requirements may be left blank for ongoing/unlimited registrations; when a deadline is supplied, the public submission service enforces it.
- `Applications → YNDSEDP Program` is the single source of truth for YNDSEDP applicants, batches, public content and interview tools. Its dedicated public application card appears on Homepage Available Now and in both the Opportunities and Training Programs sections without creating duplicate generic database records. A single shared modal provider renders the YNDSEDP detail/application/confirmation dialog for the whole public site, so refresh and navigation never mount a second dialog or backdrop. Future standard opportunities and training programs continue to use the normal delivery editors.
- Admin media: direct ImageKit upload with short-lived server signatures, progress/retry feedback, metadata validation, safe referenced-asset deletion and no private key in the browser
- Transactional email: server-only Resend transport, reusable branded HTML/plain-text layout, idempotent submission receipts and masked delivery records; `youthaffairsswat.com` and a controlled real delivery are verified
- Application security: short-lived signed uploads to the private Supabase bucket, verified object metadata, server-finalized document paths and durable hashed-IP rate limits
- Recent official event media: the December 2026 Talent Hunt grand finale and Swat-or-Uddiyana conference are published from the official DYO Swat Facebook record. Event editors can select up to five ordered Media Library images; the first is the cover and the public cards rotate through the set every three seconds.
- Submission review workflows: authenticated Supabase-backed queues and detail views for applications, youth profiles and volunteer registrations with search/filter, consent and protected-document controls; sensitive documents are never exposed as public URLs
- Service requests and operations log: authenticated Supabase-backed queues for appointments, facility requests, contact messages, feedback, partnerships and notification history; queue recipients remain masked, authenticated single-record dialogs expose verified contact actions, and audit views expose only safe administrator, action, entity and timestamp fields
- Release browser testing: Playwright checks primary public routes at desktop/mobile sizes, horizontal overflow, modal focus behavior, responsive navigation, not-found recovery and the configured administrator sign-in boundary
- Vercel routing: configured to serve the React SPA; the approved static prototype remains in `static-site/`

Published opportunities, programs, events, news, officers, services, projects, gallery albums/assets, office details, mentors and consent-approved youth profiles are connected to typed public APIs. The `/leaders` spotlight carousel and directory are both sourced from published administrator-managed `mentors` records edited at `/dyo-admin/content/leaders` (leader name, role/headline, optional expertise, biography/spotlight message, portrait, publication status and display order); the approved eight leaders and portraits are seeded in hosted Supabase. Homepage hero copy, three actions, service ticker, featured activity, youth story, both images and the urgent announcement action are managed through Site Settings. The homepage also consumes published opportunities, events and gallery media while retaining reviewed local official-source records only as an availability fallback when the API cannot be reached.

Public editorial responses are non-cacheable at the HTTP/CDN boundary so a normal refresh always receives the latest administrator-published data. The React client still deduplicates requests during navigation, and a successful admin save broadcasts cache invalidation to other same-browser public tabs. Emerging, Talented and Youth Profiles routes share a consent-approved directory with 12-record server pagination, name search, talent-category filters and newest/name ordering; profiles are deliberately not ranked without an approved DYO scoring policy.

See [the migration plan](docs/REACT-MIGRATION-PLAN.md) and [the team task board](.agent/TASKS.md) for the detailed status.

The operational handover for DYO staff is documented in [the administrator guide](docs/ADMIN-PANEL-GUIDE.md); a shareable PDF is generated under `output/pdf/`.

## Technology stack

Youth registration optionally accepts an original JPEG, PNG or WebP of at most 1 MB, with preview and removal before submission. Images are stored without recompression. The private upload is finalized with the profile, and public portrait access requires a published profile and recorded consent. Directory cards open a profile details dialog. Administrators can change a YNDSEDP applicant's course from the applicant actions or the Interview Desk.

The Interview Desk lets administrators search all batches or a specific batch. Interviewer accounts remain restricted to the latest batch. Public applications may be submitted again in a later batch, but duplicate CNIC or WhatsApp numbers are rejected within the same program and batch. The database guard preserves historical records.

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite and Tailwind CSS 4 |
| Admin UI | Radix UI primitives, ShadCN-style local components and Lucide React icons |
| Routing | React Router |
| Icons | Lucide React |
| Database and authentication | Supabase |
| Sensitive document storage | Private Supabase Storage |
| Public media storage and optimization | ImageKit |
| Transactional email | Resend |
| Backend | Express-style Vercel serverless functions in `api/` |
| Hosting | Vercel |

The frontend and backend will remain in this repository as one application.

The secured canonical repository is the private `webbyadnan/DYO-SWAT-PROJECT` repository. The former `gfixdigital` repository is compromised and must not be used for pushes, pull requests or teammate remotes.

## Getting started

Requirements:

- Node.js 20 or newer
- npm 10 or newer
- Git

Install and run the React application:

```bash
git clone https://github.com/webbyadnan/DYO-SWAT-PROJECT.git
cd DYO-SWAT-PROJECT
npm install
npm run dev
```

The Vite development server also mounts the existing Express API under `/api`, using server-only values from `.env.local`. This allows administrator authentication, protected workspace data and public submission flows to run locally without a separate API process. Only variables prefixed with `VITE_` are exposed to browser code.

Create a local environment file for integration work:

```bash
cp .env.example .env.local
```

Never commit `.env`, `.env.local`, Supabase service-role keys or ImageKit private keys.

The guarded administrator workspace is mounted consistently at `/dyo-admin`. The path is only a navigation affordance, not a security boundary. The browser uses the public Supabase keys to sign in, then verifies every protected session through `/api/internal/session`; the server checks the bearer token and an active `admin_profiles` row before any workspace screen or data is returned. There is no public administrator registration and only the single full-access `admin` role. Missing, expired or inactive sessions cannot render protected screens, and no service-role or private media credential is used in browser code. The first active administrator and authenticated profile check have been completed in the hosted development project.

Password recovery is handled by the server-only `/api/admin-auth/recovery` endpoint. Its private recovery address, incorrect-attempt threshold and lock duration are read from the non-public `security` record in `site_settings` and can be changed through `Site settings → Administrator security`; the default policy is three incorrect attempts and a 24-hour lock. Keep `PUBLIC_RATE_LIMIT_SECRET` server-side. `ADMIN_RECOVERY_EMAIL` is only an optional bootstrap fallback when the private database record has not been created. Locked clients see the remaining time, and the configured address is never shipped in browser code or a public API response.

The protected administrator experience uses the approved DYO Service Desk design system across sign-in, Dashboard, review queues/details, service requests, opportunities/programs, editorial, media, settings and logs. Its dark institutional navigation, warm workspace, larger typography, collapsible desktop navigation and responsive mobile drawer share one last-loaded admin theme without altering public-site styling. Sidebar routing keeps the authenticated shell mounted, prefetches validated protected data and swaps only the right workspace content; hard refreshes use a matching static boot silhouette instead of a blank or session-verification screen. Dashboard reads live protected totals, review work and upcoming dates rather than seeded figures. Admin data sections use responsive skeleton states only for genuine uncached loading, and visible copy stays staff-facing rather than exposing developer or storage implementation notes. Media Assets and Gallery Albums provide thumbnail browsing, filename/name/album filtering, editable saved names, current-image previews and confirmed single/bulk deletion that refuses to remove media still referenced by site content. Published assets can be assigned as opportunity/program/event/news/project covers, officer/mentor portraits and gallery covers. ImageKit signing and private credentials remain server-side.

Applicant, service-request and notification records open in centered dialogs over the current queue. Opportunity and event create/edit actions also stay over their lists and use compact three-step forms. Their image step provides searchable Media Library thumbnail cards, inline authenticated ImageKit upload with progress, selected-image removal and a live public-card preview; training-program and batch routes remain unchanged pending their dedicated workflow. List responses retain masked contact data; protected single-record review responses provide verified contact details to the active administrator with direct call/email actions. Human-readable application and opportunity references are shown to staff, while UUIDs remain internal routing/database keys.

Homepage leadership messages are administered at `Site settings → Homepage selections`: three names, roles, messages and Media Library portraits feed the approved editorial carousel in the order Adnan Ibrar, Haider Ali and Dr. Noman Mujahid. It rotates every ten seconds and pauses for keyboard focus or reduced-motion preferences. Homepage Available Now pins the dedicated YNDSEDP application card and fills the remaining two positions from administrator-selected published opportunities, then by nearest open application deadline. The image for that YNDSEDP card is selected or uploaded in `Applications → YNDSEDP Program → Program Content, Courses & Closed Notice → Card image`, and the saved Media Asset is displayed with the same cover fit as the other DYO cards on the homepage and public program cards. YNDSEDP admission status is stored in the canonical program content record (`content.formStatus`); the admin form-status toggle and Save Program Content both write that field, and the legacy `yndsedp_form_status` site setting is only a compatibility mirror. The urgent banner and its visibility toggle remain at `Site settings → SEO and website settings`. That screen also controls an optional public promotion popup with image, title, description, action label and internal/external destination; visitors see each promotion once per browser session unless its content changes. Office, Website/SEO and Administrator Security settings use the same grouped navigation, and mutation/submission results appear as accessible toast alerts instead of being hidden above long forms.

Production builds also generate and register a small image-cache service worker. Public `/assets/` and ImageKit images persist across routes, sign-ins and later visits. Each request checks the network first so replaced media never flashes an older cached image; Cache Storage is used only as an offline/network-failure fallback. Same-origin responses must have a real image content type before they can enter the cache, protected API responses and Supabase signed documents are never included, the cache is bounded, and older cache versions are removed during activation.

Admin media signing additionally requires `IMAGEKIT_PRIVATE_KEY` on the server. `IMAGEKIT_PUBLIC_KEY` and `IMAGEKIT_URL_ENDPOINT` may be supplied under those server names or through the existing public `VITE_IMAGEKIT_*` values. The private key must never use a `VITE_` prefix. Media Assets and Gallery Albums now keep their list visible while create, view, edit and rename actions open in a wide centered dialog with its own scroll area. Editorial image pickers, including Featured Activity, can upload directly to ImageKit, save the result in Media Assets and select it without leaving or submitting the parent form. Upload progress, done/error status and toast feedback remain visible; alt text is required and image credit is optional. Managed homepage image previews also provide horizontal and vertical focus controls so administrators can adjust the visible crop before saving.

Transactional email is default-off in the example environment. The Resend domain and one controlled delivery are verified. Configure the server-only `RESEND_API_KEY`, `EMAIL_FROM`, optional `EMAIL_REPLY_TO`, and canonical HTTPS `APP_URL`; never use a `VITE_` prefix for the Resend key. Public submissions additionally require a unique server-only `PUBLIC_RATE_LIMIT_SECRET`. The interviewer desk requires a separate random `INTERVIEWER_JWT_SECRET` containing at least 32 characters; never reuse the Supabase secret. See [the email service guide](docs/EMAIL-SERVICE.md).

## Available commands

```bash
npm run dev       # Start the Vite development server
npm run build     # Build React and retain a reference copy of the approved static prototype
npm run preview   # Preview the production build
npm run typecheck # Run strict TypeScript checking
npm run db:check  # Run repository-level Supabase migration/security checks
npm run db:runtime-check # Read-only hosted schema/Auth/Storage/RLS readiness check
npm run db:ensure-storage # Idempotently create the approved private document bucket when missing
npm run test:api  # Compile and run isolated API/authentication tests
npm run test:e2e  # Build and run Chromium release checks at desktop and mobile sizes
npm run test:e2e:headed # Run the same browser checks with Chromium visible
npm run check:release-config # Check Vercel routing and browser-bundle secret boundaries
npm run test:release # Run typecheck, API/database checks, build, browser E2E and release configuration checks
npm run check     # Run the current project verification command
```

Install the Playwright Chromium runtime once on a new development or CI machine with `npx playwright install chromium`. Browser traces, screenshots, videos and the HTML report are retained only for failures and are ignored by Git.

## Repository structure

```text
.
├── .agent/                 # Shared context, tasks and handoffs for people and AI agents
├── docs/                   # Project plans and technical documentation
├── public/assets/          # React application images and public assets
├── scripts/                # Build and migration helper scripts
├── shared/                 # Runtime-validated domain contracts shared by browser and API code
├── supabase/               # Ordered migrations, private-storage policies and safe local seed data
├── src/
│   ├── admin/              # Protected admin workspace and sign-in flow
│   │   ├── auth/           # Supabase session service, guard, sign-in, recovery and status screens
│   │   ├── delivery/       # Live opportunity/program/batch/event management
│   │   ├── editorial/      # Live content, media and settings management
│   │   ├── reviews/        # Submission review queues, detail views and API adapter
│   │   └── operations/     # Service request queues, delivery records and API adapter
│   ├── components/         # Shared layout and UI components
│   ├── data/               # Verified local reference content and form options
│   ├── lib/                # Public and internal API clients with DTO-to-view adapters
│   ├── pages/              # Route-level React TypeScript pages
│   ├── routes/             # Route definitions
│   └── styles/             # Tailwind entry point and migration styles
├── static-site/            # Approved static prototype and visual source of truth
├── AGENTS.md               # Entry instructions automatically discovered by AI agents
├── package.json
├── vercel.json
├── api/                    # TypeScript Express-style Vercel handlers
└── vite.config.ts
```

The `api/` directory exposes one consolidated Vercel Function at `api/index.ts`; route, helper and test filenames begin with `_` so Vercel bundles them as private dependencies instead of deploying each as another function. Internal admin routes under `/api/internal/*` verify the Supabase bearer token and an active `admin_profiles` record before reading or mutating data; failed authorization is concealed as a not-found response. `/api/internal/content/*` provides validated content CRUD and short-lived ImageKit upload authentication, while the browser uploads files directly and stores metadata only after a successful upload. The browser auth layer under `src/admin/auth/` restores and refreshes sessions, calls `/api/internal/session` before rendering the workspace, redirects back only inside the fixed `/dyo-admin` base path and offers accessible sign-in, recovery, retry and sign-out states. Review and operations DTOs are normalized server-side, include request IDs on errors, and expose document metadata with short-lived authorized links rather than public or permanent URLs. Do not add secrets or privileged operations to browser-side React code.

Public opportunity and Talent Registry submissions share runtime-validated browser/server contracts. Talent Registry identity, District Swat residence, short profile and achievement details are mandatory; portfolio/social and CV fields remain optional. CVs use private pending uploads, are finalized only after a successful registration, and can be discarded or removed by the stale-upload cleanup path. Administrators review protected documents in an accessible in-app dialog through short-lived authorized links.

## Team workflow

1. Pull the latest `main`.
2. Read `AGENTS.md`, `.agent/PROJECT_CONTEXT.md`, `.agent/TASKS.md` and `.agent/HANDOFF.md`.
3. Claim one task and create its listed feature branch.
4. Preserve the approved content and visual language from `static-site/`.
5. Keep reusable UI in `src/components/` and repeated content in `src/data/`.
6. Write application and API code in TypeScript with explicit shared data types.
7. Run `npm run typecheck` and `npm run build` before requesting review.
8. Update the task board and add a handoff entry before stopping or opening a pull request.
9. The integration owner reviews and merges completed branches.

Do not edit shared routing, `SiteHeader`, `SiteFooter` or global styles without coordinating with the integration owner.

### Active team assignments

The integration owner has taken over A1-3 on `codex/admin-content-api-integration`. Asim's A2-4 authentication task was reviewed and merged in PR #7. No teammate branch overlaps the current integration work.

The detailed boundaries, acceptance criteria and submission requirements are maintained in [the team task board](.agent/TASKS.md).

## Documentation maintenance rule

Documentation is part of every change. Update `README.md` and the relevant `.agent/` document whenever a change affects:

- the technology stack or dependencies;
- setup commands or environment variables;
- routes, page ownership or project structure;
- API, database, storage or authentication design;
- deployment behavior;
- task status, blockers or team responsibilities.

A feature is not considered complete when its documentation is stale.

## Deployment

`vercel.json` now uses the standard Vite SPA fallback to `index.html`, so direct links such as `/events/...` and `/opportunities/...` load through React Router. The approved prototype is still retained in `static-site/` and copied to `dist/static-site/` as a reference artifact; it is no longer the primary site route.

The public React migration passed route, responsive, form-label, modal-focus, image and horizontal-overflow checks at desktop and mobile sizes. Future deployments must continue to pass `npm run typecheck` and `npm run build`.

## Search and social discovery

The public site provides route-aware canonical metadata, Open Graph/Twitter previews, GovernmentOrganization/WebSite/WebPage/Breadcrumb structured data and eligible event structured data. Stable public pages are listed in `/sitemap-pages.xml`; published opportunities, programs and events are listed automatically by `/api/public/sitemap.xml`; `/sitemap.xml` combines both. Private workflow routes are excluded and marked `noindex`.

Use `npm run check:seo` to validate the crawler files and sitemap coverage. The complete Google Search Console verification and sitemap submission procedure is documented in [SEO and Google Search Console](docs/SEO-SEARCH-CONSOLE.md).

## Project documentation

- [React migration plan](docs/REACT-MIGRATION-PLAN.md)
- [Backend and admin plan](docs/BACKEND-ADMIN-PLAN.md)
- [Transactional email and Resend setup](docs/EMAIL-SERVICE.md)
- [Release test plan](docs/RELEASE-TEST-PLAN.md)
- [Official media import workflow](docs/MEDIA-IMPORT.md)
- [SEO and Google Search Console](docs/SEO-SEARCH-CONSOLE.md)
- [AI and teammate workspace](.agent/README.md)
- [Project context](.agent/PROJECT_CONTEXT.md)
- [Task board](.agent/TASKS.md)
- [Collaboration workflow](.agent/WORKFLOW.md)
- [Handoff log](.agent/HANDOFF.md)
