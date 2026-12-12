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
- The navigation contains Home, Youth of Swat dropdown, Leaders, Projects, Events, About and a responsive Explore dropdown for important routes that previously appeared only in the footer.
- Youth of Swat contains separate Emerging Youth and Talented Youth routes.
- Programs and opportunities are presented together.
- Apply, Register, Status and appointment actions should open accessible modal forms rather than forcing a separate page transition.
- Public submission forms use three concise steps with one active panel at a time, branded dropdowns, visible required-field asterisks and a custom date picker. Successful submissions preserve the confirmation/reference and reset the form to its first step. Opportunity applications require full identity, contact and District Swat residence details; tehsil and village/city choices remain editable through protected Website Settings. Talent Registry additionally requires a short profile and talent/work/achievement details, while portfolio/social links and private CV upload remain optional.
- The website should be focused, mobile responsive and avoid unnecessary homepage length.
- Footer content and structure must remain consistent across every page.

## Current technical state

- The canonical GitHub repository is the private `webbyadnan/DYO-SWAT-PROJECT` repository. The former `gfixdigital` remote was compromised and is retained locally only as a fetch-only recovery reference with pushing disabled.

- React 19, TypeScript, Vite, Tailwind CSS 4, React Router and Lucide React are installed.
- Strict TypeScript checking is required across frontend components, shared models and future API handlers.
- The homepage, shared header, shared footer and route foundation exist under `src/`.
- Opportunities, opportunity detail and program detail pages are implemented under `src/pages/` with typed data and reusable cards.
- Services, Jawan Markaz, mentors, mentor booking and contact are reviewed and complete, with reusable cards and a shared appointment dialog.
- Youth registration, volunteer, contact, appointment, application and application-status forms call runtime-validated public APIs and show server-issued references. The public status checker accepts application, youth-profile and volunteer references with the submitted phone number while returning only safe public status fields. Application documents use private signed Supabase uploads and are finalized server-side; failed Talent Registry submissions discard their pending CV upload, and a throttled server cleanup removes stale pending files.
- All planned public routes have reviewed React implementations. The migration placeholder was removed and unknown paths now show a dedicated React not-found page.
- `static-site/` is the approved content and visual source of truth.
- Vercel is configured to serve the React SPA with deep-link fallback to `index.html`.
- `scripts/copy-static-prototype.mjs` retains the approved prototype in the Vite output as reference material.
- Public Supabase and ImageKit configuration plus server-only credentials are stored locally in ignored environment configuration.
- The Express TypeScript API foundation provides health, not-found and normalized error responses, a server-only Supabase client, verified bearer sessions and active-admin protection for internal routes.
- Validated public APIs cover applications, youth registrations, volunteers, appointments, contact messages and reference-plus-phone application status lookup. All public forms except the document-bearing application flow are connected.
- RLS-backed public reads cover published opportunities, programs/batches, events, news, officers, services, mentors/availability and consent-approved youth projections.
- Public React content pages consume those typed read contracts and retain only verified official-source local records as an availability fallback. Invented public and admin records have been removed.
- Public discovery uses route-aware canonical/search/social metadata, GovernmentOrganization/WebSite/WebPage/Breadcrumb structured data and eligible Event data. `/sitemap.xml` combines stable pages with a database-backed sitemap of published opportunities, programs and events. Private workflow routes are excluded and marked `noindex`.
- Current-officer name, title, email, biography and portrait are managed through the protected Officers editor and published through the typed officers API. New media uploads include a SHA-256 content hash so duplicate files can be rejected before they become repeated gallery content.
- The protected operations interface uses the approved DYO Service Desk system: a dark institutional sidebar, prominent DYO identity, warm light workspace, larger readable typography, teal primary actions and restrained status accents. It retains Radix UI primitives and Lucide icons across Dashboard, Applications, Youth profiles, Volunteers, Programs & Events, Content, Media, Settings, service requests and logs. The guarded route is consistently mounted at `/dyo-admin` and requires a verified active administrator session.
- Inner admin pages share the same Service Desk hierarchy across page headers, summary cards, filters, tables, forms, detail/decision panels, dialogs, media cards and operational states. The long navigation list scrolls independently and the desktop sidebar can collapse. The shell remains mounted while prefetched right-side content changes, and a static matching silhouette covers hard-refresh session restoration without a white or verification flash. The top-bar bell exposes a bounded, internally scrolling activity center that combines recent contact requests with masked delivery activity; contact requests also appear in the Overview review queue.
- Review and service-record row actions open in centered dialogs over their originating queues. Queue responses keep personal contacts masked; an active administrator receives the verified phone/email only from protected single-record review, service-request and notification endpoints and can call or compose an email from the dialog. Visible opportunity references are human-readable while UUIDs remain internal database identifiers.
- Production builds register a root-scoped image-cache service worker. It persists only verified public site assets and ImageKit CDN images, checks the network first so changed media cannot flash stale content, falls back to Cache Storage only when the network fails, and excludes protected API/Supabase document URLs.
- Submission review queues and detail views live under `src/admin/reviews/`. Their authenticated API adapter keeps youth profiles private until consent and approval are recorded and represents documents only as protected metadata.
- Service request queues and operations log views live under `src/admin/operations/`. Five typed request queues cover mentor appointments, Jawan Markaz/facility requests, contact messages, complaints/suggestions and partnership requests with search, filters, assignment, internal notes, response state and archive controls. Notification lists show masked recipients while authenticated detail dialogs show the real delivery address; status-history and audit-log views remain append-only and define no fields for secrets or raw payloads.
- Review and operations adapters now call protected internal APIs with the active Supabase access token. The server verifies active-admin status on every request, validates input, paginates and filters records, records audit/status history, and returns normalized errors with request IDs. Notification retry dispatch is server-controlled and recipient details remain masked in the browser.
- Delivery and editorial adapters call protected `/api/internal/content/*` routes instead of session-only demo stores. The clearly labelled Opportunities & programs workspace creates and edits public opportunity/program/event cards. Opportunity and event create/edit/detail actions use centered list-preserving dialogs, with create/edit split into three compact steps. The image step supports searchable Media Library thumbnails, inline authenticated ImageKit uploads with progress, selected-cover removal and a live visitor-card preview. Training-program and batch routes remain unchanged until their dedicated workflow is approved. Homepage settings control hero text/actions, ticker, featured activity and youth-story copy/images; website settings control the urgent banner, SEO metadata and Search Console verification.
- Admin media uploads go directly to ImageKit using ten-minute HMAC-SHA1 authentication generated by the server. Upload progress and retry are shown in React; only public delivery metadata is persisted after success, and publishable assets require alt text and credit. Single/bulk deletion is confirmation-based and blocked whenever a database content relationship still references the asset. Published assets can be selected for opportunity/program/event/news/project covers, officer/mentor portraits and gallery covers; those relationships flow through the typed public APIs.
- Youth publication remains consent- and approval-gated in both the browser and API. Applicant documents are exposed to admins as metadata plus short-lived authorized links; private bucket credentials and admin secrets never enter browser responses.
- Ordered Supabase migrations define the live hosted domain schema, explicit RLS/grants, consent-gated public youth projection and private applicant-document bucket. No fabricated seed records are shown on the public or admin website.
- Supabase Auth sign-in, recovery, sign-out, session restoration/refresh and the protected route guard live under `src/admin/auth/`. Every protected screen is verified through `/api/internal/session` before rendering; missing, expired or inactive sessions use sign-in, concealed not-found or retry states, and redirect-back is limited to the fixed `/dyo-admin` base path.
- There is no public administrator registration and no additional role: `admin` is the single full-access role.
- Hosted runtime verification confirms all eight migrations, Auth administration, the first active administrator, private storage, public/private RLS, durable rate limiting, the private youth-document table and the verified Youth Talent Registry opportunity.
- Training programs (including YNDSEDP `yndsedp-2026` with Batches 1–4 historical records) are managed in `Opportunities & programs → Training programs` via a 3-step create/edit modal (`DeliveryPage.tsx`) and automatically surface as program-specific tabs alongside general `Submissions` inside Admin `Applications` (`ApplicationsWorkspace.tsx` + `YndsedpAdminPage.tsx`). Each training program supports open/closed form gating, batch creation with registration deadline → auto-calculated interview date, pre-templated batch messaging, styled `.xlsx` merit export, and `program_interviewers` team accounts. On public pages (`ProgramCard.tsx` + `ProgramDetailApplyModal.tsx`), clicking Program details opens an in-modal course selector and 2-step application flow without leaving the page. The standalone Interview Desk lives at `/interview-desk` (with login at `/interviewer/login`) and enforces 15-minute atomic claim locks and 0–30 rubric evaluation scoped to the latest batch.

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

1. Publish only reviewed official content and media with captions, alt text, credit and consent checks.
2. Complete the final production build and cross-browser accessibility smoke checks.
3. Configure the verified environment in Vercel and deploy after the integration owner confirms the target project.

## Admin API integration

The A1-3 integration-owner branch replaces the delivery/editorial in-memory adapters without redesigning their UI. The protected API uses the A2-4 authentication boundary. Hosted migrations, administrator creation and authenticated sign-in/profile verification are complete.

## Runtime checkpoint

All eight reviewed migrations are applied to the hosted project. The private document bucket, public/private RLS, first active administrator, authenticated profile read, rate limiting, private youth-document metadata, and a disposable upload/application/status/email E2E flow have passed. The disposable record and files were removed after verification.

## Non-negotiable constraints

- Preserve the approved prototype during migration.
- Do not publish invented information as official DYO data.
- Clearly distinguish confirmed official content from temporary demo content.
- Protect applicant documents, phone numbers, consent and unpublished youth profiles.
- Keep private keys and privileged operations out of the frontend bundle.
- Do not treat the non-obvious operations path as authentication; enforce active-admin access on the server and return not-found for unauthorized requests.
