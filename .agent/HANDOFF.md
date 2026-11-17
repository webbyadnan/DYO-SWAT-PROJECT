# Handoff log

Add new entries directly below this introduction, newest first. Keep notes factual and concise.

## 2026-11-17 — A2-1 submission review workflows

**Owner:** AI agent
**Branch:** `branch1`
**Status:** in review; uncommitted, PR pending

### Completion summary

Task A2-1 is implemented on `branch1`. It adds typed demo queues and detail views for opportunity applications, youth talent registry profiles and volunteer registrations. Queues support debounced search plus status, type and submission-date filters, with loading, empty, permission-denied and error states. Detail views separate applicant information, kind-specific context, eligibility answers, consent, protected-document indicators, internal notes and status history. Status actions cover under review, request information, shortlist, approve, reject and archive, plus youth publish/unpublish with destructive-action confirmation. Youth profiles remain private by default and publication is blocked in both UI and adapter until consent is recorded and the private profile is approved. Sensitive documents are protected metadata only with no public ImageKit URLs, and every write is a clearly labelled in-memory simulation. A Volunteers section and navigation item and base-path-aware admin links were added without changing shared routing, global styles or `static-site/`. Typecheck, build and diff checks pass. The branch has not been committed or pushed and no PR has been opened yet.

### Scope

- New typed review module under `src/admin/reviews/`:
  - `reviewTypes.ts` — per-kind status catalogs, action definitions, availability/consent guards and formatters.
  - `reviewData.ts` — 19 synthetic, masked records across applications, youth profiles and volunteer registrations.
  - `reviewAdapter.ts` — replaceable typed adapter with normal/empty/permission-denied/error scenarios, list/get queries and simulated status, note and consent mutations.
  - `ReviewParts.tsx` — status/consent/document badges, state panels, skeleton and confirm dialog built on the shared `ModalDialog`.
  - `ReviewQueuePage.tsx` and `ReviewDetailPage.tsx` — queue and detail screens.
  - `ReviewPages.css` — styles scoped under `.ops-review`.
- Added `src/admin/adminPaths.ts` for base-path-aware admin links.
- Added a Volunteers section config and navigation item; the admin shell now renders queues at `/<admin-base>/applications`, `/youth` and `/volunteers`, and details at `/<section>/<record-id>`, reusing the existing wildcard admin route. `src/App.tsx` and shared routing were not changed.

### Behavior accepted for review

- Queue search (debounced) plus status, type and submission-date filters, summary cards and a preview-state selector.
- Detail views separate applicant information, kind-specific context, eligibility answers, consent, protected documents, internal notes and status history.
- Actions cover new/under review, request information, shortlist, approve, reject, archive and youth publish/unpublish. Destructive and publication actions use confirmation.
- Youth profiles remain private by default. Publication is blocked in both the UI and the adapter until consent is recorded and the private profile is approved; a record-consent action is available while consent is pending.
- `ReviewDocument` has no URL field. The "Request secure link" action explains the planned authorized `GET /api/internal/documents/:id/url` short-lived signed URL and issues no file URL. No public ImageKit URL is used for applicant documents.
- Loading, empty, not-found, permission-denied and error states are implemented on queues and details, with request IDs in error panels. All writes show simulated-save messaging and reset on reload.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass (only an existing CRLF warning on `src/pages/NotFoundPage.tsx`); new files scanned separately for trailing whitespace.
- Browser verification was not performed; the user asked to defer it.
- No commit, push or PR was created; no `static-site/` or shared global style changes.

---

## 2026-11-17 — Page-not-found layout and CTA fix

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Added `src/pages/NotFoundPage.css`, scoped under `.not-found`, and imported it from the page.
- Defined `.button-row` for the two hero actions: flex layout, 0.85rem gap, wrapping, and 1.6rem top margin. Buttons stack full width below 760px.
- The right card's previously unstyled "Need help?" line now uses the shared `.eyebrow` class, so the label, heading, copy and action share one left-aligned rhythm.
- "Open contact page" uses the Lucide `ArrowRight` SVG, a 1rem / weight 800 label and a full-width text link with the arrow pushed to the card's right edge.
- No shared stylesheet, header, footer or `static-site/` changes.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Local dependencies were installed from the existing `package.json` because the merged admin foundation packages were absent from `node_modules`; `package-lock.json` was left unchanged.

---

## 2026-11-16 — Admin foundation coordination

**Owner:** Codex / Integration owner

**Branch:** `codex/admin-foundation`

**Status:** routed UI foundation complete; database/auth foundation remains in progress

### Scope

- Establish the React/TypeScript admin design system using a clean light Radix UI shell and Lucide icons.
- Add a development-only, environment-configured dashboard preview; production activation remains blocked until Supabase authentication and server-side authorization are complete.
- Establish the Express TypeScript serverless API base, environment contract and normalized errors.
- Replace the earlier multi-role plan with one full-access `admin` role as requested by the client.

### Completed

- Replaced the first Material UI concept after client feedback with a richer ShadCN-style dashboard built from Radix UI primitives and Lucide icons.
- Added layered metric cards with micro charts, an activity trend chart, registration progress timelines, contextual menus, a richer review queue, system-readiness status and a responsive mobile drawer.
- Kept the preview development-only and tree-shaken from production; the configured path and preview content are absent from the production bundle.
- Added an Express TypeScript serverless handler with request IDs and normalized health, not-found, malformed-JSON and unexpected-error responses.
- Added strict browser/server environment schemas and stored supplied credentials only in ignored `.env.local` configuration.
- Updated the backend/admin plan to use one full-access `admin` role and environment-configured operations routes instead of `/admin`.
- Added routed foundation pages for Applications, Youth Registry, Programs & Events, News & Content, Media Library and Site Settings under the environment-configured operations base.
- Added typed page configuration, reusable responsive record tables, summary metrics and explicit ready/loading/error-state guidance. All displayed records are marked as demo data until Supabase adapters are connected.
- Consolidated the remaining admin work into two non-overlapping tasks for Sana and two for Asim in `.agent/TASKS.md`.
- Expanded all four member briefs with implementation scope, acceptance criteria and mandatory update-from-main/PR submission instructions. Member PRs must target `main` and are merged only after integration review.

### Shared-file coordination

- This integration-owner task will update `src/App.tsx`, `package.json`, `vercel.json`, environment documentation and backend/admin planning documents.
- The public `SiteHeader`, `SiteFooter`, approved prototype and global public design are outside this task.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Production bundle search: operations preview route and content absent
- Dashboard visual check: pass at 1440×900 and the default 615px-wide preview
- Revised Radix/ShadCN-style concept visually checked at 1440×900 and the default narrow preview; rich metric cards, charts, deadlines and responsive table render correctly.
- Mobile drawer: opens, closes with Escape and presents all navigation labels
- Horizontal overflow: none at desktop or narrow preview widths
- Browser console warnings/errors: none
- Routed Applications page: direct-route and narrow responsive visual check pass

### Remaining work

- Supabase migrations, RLS, active-admin table/claim and invitation flow under B0-1/B0-2.
- Production route activation only after server-side authorization and security checks are complete.

---

## 2026-11-16 — Backend and admin architecture plan

**Owner:** Integration owner

**Branch:** `codex/backend-admin-plan`

**Status:** complete

### Completed

- Defined the Supabase, Vercel function, ImageKit, private-document storage and Resend architecture.
- Defined the admin information architecture, roles, status workflows, database modules, API boundaries and delivery phases.
- Assigned three sequenced tasks each to the integration owner, Sana Abdus Salam and Asim Khan.
- Updated `.env.example` to prefer current Supabase publishable/secret keys and separate browser, server, migration and optional configuration.
- Recorded the domain, DNS, sender verification and credential checklist in `docs/BACKEND-ADMIN-PLAN.md`.

### Security decisions

- ImageKit is for approved public media; sensitive applicant documents use private Supabase Storage.
- Supabase secret keys, ImageKit private keys and Resend keys remain server-only.
- Public applicants do not require accounts; administrator accounts are invite-only and role-controlled.

### Next step

- Create the Supabase project and required credentials, then claim B0-1 on `feature/backend-foundation`.

---

## 2026-11-16 — Integrated React regression and deployment transition

**Owner:** Codex

**Branch:** `codex/react-regression-deploy`

**Status:** complete

### Completed

- Audited all 26 public routes at 1440×900 and 390×844 with no broken images, migration placeholders or horizontal overflow.
- Standardised the shared layout on one focusable `<main id="main-content">`, making the skip link and main landmark available on every route without nested main elements.
- Added a dedicated React not-found page and wildcard route instead of rendering an empty layout for unknown URLs.
- Verified mobile navigation, the Youth of Swat dropdown, form labels, duplicate IDs, application and appointment modals, Escape closing and trigger-focus restoration.
- Replaced the static-prototype Vercel rewrites with the standard Vite SPA fallback to `/index.html`; `static-site/` remains preserved as reference material.

### Shared-file coordination

- `src/App.tsx` now owns the wildcard not-found route and no longer imports the migration placeholder.
- `src/components/layout/SiteLayout.tsx` now owns the single main landmark for every public page.
- `vercel.json`, README, migration documentation and task status now record the React deployment transition.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- 27 direct route requests, including the not-found route: HTTP 200 in local production preview
- Desktop/mobile public-route audit: pass
- Form label and duplicate-ID audit: pass

### Next phase

- Start the Supabase schema, server-side API contracts and authenticated admin foundation.

---

## 2026-11-16 — Public React route review fixes and integration

**Owners:** Sana Abdus Salam (M1-1, M1-2 and M1-3), Asim Khan (M2-3), Integration owner (review and merge)

**Branches/PRs:** `feature/react-youth-pages` (#2), `feature/react-organization-pages` (#3), `feature/react-events-media` (#4), `branch1` (#5)

**Status:** complete and merged to `main`

### Completed

- Integrated all youth, organization, events/media and registration/application React routes while preserving the shared appointment and form-dialog providers.
- Corrected youth profile actions from the undefined `/youth-register` path to the implemented `/register` route.
- Moved the 14 November 2026 sample CV clinic from upcoming/open registration to completed after its date passed.
- Confirmed that Apply, Register, Volunteer and Application Status actions retain direct-page fallbacks while opening in the accessible shared modal during normal in-app navigation.
- Kept `vercel.json` on the approved static prototype; deployment switching remains blocked until the combined responsive/accessibility regression and content checks pass.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass

### Remaining work

- Run the full responsive/accessibility regression across the integrated React application.
- Recheck client-facing content, then separately approve the Vercel SPA rewrite.

---

## 2026-11-16 — Youth registration, apply, volunteer and status forms

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Added a reusable accessible `ModalDialog` and moved `AppointmentDialogProvider` onto it. The old `AppointmentDialog.css` centering override moved to `ModalDialog.css`.
- Added typed reusable form controls (`TextField`, `SelectField`, `TextareaField`, `CheckboxField`, `CheckboxGroup`, `FormSection`, `FormActions`, `FormSubmitButton`, `FormMessage`, `SubmissionMessage`) plus a `useMockSubmission` hook.
- Converted `/register`, `/apply`, `/volunteer` and `/application-status` with shared form bodies used by both standalone pages and the modal.
- Added a form-dialog provider that intercepts same-origin link clicks to those four routes, opens the matching form in the shared modal and keeps direct URLs as fallback. Modifier clicks, new-tab links and downloads are left alone.
- Apply reads `?opportunity=` (default `digital-ai-skills-lab`) and opportunity cards/detail Apply links now include the opportunity id.
- Submissions remain mocked with `REG-`, `APP-` and `VOL-` client-generated references; status lookup shows the static three-step "Under review" result after submit.
- Review fix: `FormReadability.css` sets `align-content: start` on `.field-label`, so labels stay next to their controls and the file input on `/register` lines up with the adjacent "Portfolio or social link" input instead of being pushed down by the taller hint cell. `FormControls.tsx` now imports `FormReadability.css` directly.
- Review fix: the Questions CTA on opportunity detail pages uses a Lucide `ArrowRight` SVG and a larger 1rem label, scoped in the new `OpportunityDetailPage.css`.
- Review fix: the home page "Open gallery" CTA uses a Lucide `ArrowRight` SVG and a larger 1rem label via `.text-link--gallery` in `HomePage.css`.

### Shared-file coordination

- `src/App.tsx`: added the four route entries and mounted `FormDialogProvider` inside the router.
- `src/components/appointments/AppointmentDialog.tsx`: refactored onto the shared modal; public appointment behavior is unchanged.
- `src/components/opportunities/OpportunityCard.tsx` and `src/pages/OpportunityDetailPage.tsx`: Apply links now carry `?opportunity=`.
- No header, footer, global stylesheet or `static-site/` changes.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser checks of the four standalone pages, the intercepted modal flow, focus restoration, Escape/backdrop closing and the status tracker remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — M2-2 review fix and integration

**Owner:** Asim Khan

**Branch/commit:** `branch1` / `2667681`

**Status:** complete and merged to `main`

### Review result

- Services, Jawan Markaz, mentors, mentor booking and contact meet the assigned React migration scope.
- Reusable service, mentor and contact cards, the shared appointment dialog and mock reference flows are implemented.
- Corrected the mobile Youth of Swat dropdown selector so its collapsed-only hover reset checks the `open` state on the owning `details` element.
- The user approved the task after the review correction.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Services, Jawan Markaz, mentors, mentor booking and contact route responses: HTTP 200 during review

### Remaining related work

- Youth Registration, Apply, Volunteer and Application Status remain assigned to task M2-3.
- Vercel continues to serve the approved static prototype until the complete React migration is accepted.

---

## 2026-11-15 — Home page SVG arrows and CTA sizing

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Replaced the hero "Check current registrations" text arrow with a Lucide `ArrowRight` icon (`text-link--with-icon`), with `align-items: center`, a hover nudge and the underline kept on the label only.
- Replaced the registration card footer `→` with a Lucide icon and enlarged the CTA (min-width 115px, min-height 50px, padding 0.9rem 1rem, font 0.8rem).
- Replaced the un-sized `ArrowRight` in "Explore emerging youth" with a sized `ui-icon` and aligned it with the label via `text-link--with-icon`.
- Added scoped `HomePage.css` with higher-specificity selectors so the changes survive the shared stylesheet that loads after this file. The `registration-card__cta` class is used to outrank the shared footer-link rules.
- Left the remaining static-site text arrows (`Activity details`, `Open gallery`) untouched.

### Shared-file coordination

- `src/pages/HomePage.tsx` and a new scoped `src/pages/HomePage.css`. No global stylesheet, routing or shared component changes.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser checks of the hero text link, the larger registration CTAs and the aligned "Explore emerging youth" arrow remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — SVG arrow in the announcement banner link

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Replaced the literal `→` character in the "View current openings" banner link with a Lucide `ArrowRight` icon (`aria-hidden`), matching the other icon buttons on the site.
- Converted the banner link from a plain `<a href>` to a React Router `Link` to `/opportunities`, so it no longer forces a full page reload.
- Added scoped `SiteLayout.css`: inline-flex alignment with `0.35rem` gap, underline kept on the label only, and a `translateX(3px)` icon nudge on hover/focus.
- No change to the approved static prototype or the global stylesheet.

### Shared-file coordination

- `src/components/layout/SiteLayout.tsx` is shared layout chrome (announcement banner). The static prototype's banner is unchanged; only the React layout is affected.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser check of the banner at desktop and mobile widths remains outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — Contact form submit button inside the card

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Moved the Contact page "Send message" action row inside the bordered `.form-section` card, so the button now renders inside the white form panel.
- Added scoped `ContactForm.css` that turns the shared grey action bar into an in-card divider: transparent background, top rule, and `1.25rem` of top space.
- Kept the success message block below the card and left the mock `MSG-` reference flow unchanged.

### Shared-file coordination

- Only `src/components/contact/ContactForm.tsx` and a new scoped `ContactForm.css` changed. The shared `.form-actions` rule in the global stylesheet is untouched; the Jawan Markaz and appointment forms keep their current below-card action bar.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser check of the card at desktop and mobile widths remains outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — Contact link in primary navigation

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Added a `Contact` link to the shared header primary navigation, pointing at the existing `/contact` route, using the `MessageSquareText` Lucide icon already used for the footer contact form entry. It renders last, after About.
- Added the next mobile menu stagger delay (`nth-of-type(6)`, 250ms) so the new link still cascades in.
- Added a scoped 761–900px rule that drops the decorative nav-link icons (the dropdown chevron stays) so all six labels fit on one header row at the narrowest desktop width.
- No route, footer content or global-style changes were made.

### Shared-file coordination

- `src/components/layout/SiteHeader.tsx` and `src/components/layout/SiteHeader.css` are shared header files. The approved static prototype's nav has no Contact link, so this addition is a user-requested change to the shared header rather than a parity fix.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser checks at 761–1120px remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — Footer contact and office icons

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Added matching Lucide icons to the footer Contact items: `Mail`, `Phone`, `Facebook` and `MessageSquareText`.
- Added a `MapPin` icon for the Office address; it sits outside the directions link so only the link text is clickable.
- Added scoped `SiteFooter.css` styling so the icons align with the existing footer typography and the global span heading styles do not affect the new item wrappers.
- Raised the reset selector specificity to `.site-footer__columns .site-footer__list .site-footer__item` so it outranks the shared `.site-footer__columns span` rule that loads after this file.
- Kept the footer column sequence unchanged: Explore, Youth of Swat, Applications, Contact, Office.

### Shared-file coordination

- `src/components/layout/SiteFooter.tsx` and the new `src/components/layout/SiteFooter.css` are shared footer files. No global CSS, routing or footer sequence changes were made.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser footer icon checks remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — Footer column order

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Reordered the shared footer columns to Explore, Youth of Swat, Applications, Contact, Office.
- Kept the existing column content and links unchanged.

### Shared-file coordination

- `src/components/layout/SiteFooter.tsx` is a shared footer file. No global CSS or routing changes were made.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- Browser footer checks remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — Desktop active nav hover contrast

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Fixed the desktop navigation state where an active link kept `aria-current` blue text and icon while the hover background was also blue.
- Added scoped `SiteHeader.css` overrides so active links, the current dropdown summary and current dropdown items use the approved light text on hover, focus and active states.

### Shared-file coordination

- `src/components/layout/SiteHeader.css` is a shared header file. No global CSS, routing or header markup changes were made.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- Confirmed the compiled CSS places the higher-specificity active-hover rules before the shared stylesheet.
- Browser hover checks remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — M2-2 Services, Jawan Markaz, mentors and contact

**Owner:** AI agent
**Branch:** `branch1`
**Status:** in review, uncommitted

### Completed

- Converted `services`, `jawan-markaz`, `mentors`, `mentor-booking` and `contact` into React routes using typed data in `src/data/`.
- Added reusable `ServiceCard`, `MentorCard` and `InfoCard` components with scoped readability styles.
- Added a React-controlled `<dialog>` appointment provider matching the approved `action-modal`; service and mentor actions open it with the relevant request type or mentor preselected.
- Reused one `AppointmentForm` for the dialog, the Jawan Markaz inline form and the standalone `/mentor-booking` fallback, with mock `REQ-` and `APT-` references.
- Added a `ContactForm` with mock `MSG-` references for the approved `/contact#feedback` section.
- Added the missing `mentor-booking` route and made scroll handling hash-aware.

### Shared-file coordination

- `src/App.tsx` now registers the five routes and mounts `AppointmentDialogProvider`.
- `src/routes/routeDefinitions.ts` now includes `mentor-booking`.
- No header, footer, global-style, dependency or `vercel.json` changes were made.
- `static-site/` content was used as the source and left unmodified.

### Follow-up fix

- Restored `margin: auto` on `.action-modal` in the scoped `AppointmentDialog.css`; Tailwind preflight's universal margin reset had removed the browser's automatic dialog centering, so the modal opened against the left edge on desktop.
- The approved mobile bottom-sheet margin from the shared stylesheet still applies at widths up to 600px.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser, mobile and keyboard checks remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 — Mobile nav parity for the “Youth of Swat” dropdown

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Fixed the mobile-only issue where the “Youth of Swat” summary looked active instead of matching the other nav links.
- Hover-to-open now only runs on hover-capable devices wider than the 760px mobile breakpoint, so narrow/hover-capable windows no longer leave the dropdown open.
- The dropdown now closes when the mobile menu closes and when the viewport crosses to mobile width.
- Added a scoped `SiteHeader.css` that resets the sticky mobile `:hover` styling on the collapsed summary; the expanded `[open]` state keeps its indicator and submenu.

### Shared-file coordination

- `src/components/layout/SiteHeader.tsx` and the new `src/components/layout/SiteHeader.css` are shared header files. No shared global CSS was edited.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- Browser/mobile visual checks were not run because the current instruction forbids opening a browser.

---

## 2026-11-14 — M2-1 review and integration

**Owner:** Asim Khan

**Branch/commit:** `branch1` / `19f5590`

**Status:** complete and merged to `main`

### Review result

- No blocking code findings.
- Opportunities listing, opportunity detail and program detail routes meet the assigned scope.
- Typed data models, reusable cards and React-state search/category/status filtering are implemented.
- Shared header and button changes remain compatible with the approved layout.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- Desktop opportunities page: visually reviewed
- Responsive 500px opportunities page: visually reviewed
- Route responses for listing, opportunity detail and program detail: HTTP 200

### Remaining related work

- Apply, Register, Volunteer and Application Status still use migration placeholders until task M2-3.
- Vercel continues to serve the approved static prototype until the complete React migration is accepted.

---

## 2026-11-14 — M2-1 Opportunities, opportunity detail and program detail

**Owner:** AI agent
**Branch:** `branch1`
**Status:** in review

### Completed

- Migrated the approved Opportunities & Programs listing into `OpportunitiesPage` with React-state search, category and status filters.
- Added typed opportunity and program demo data under `src/data/` and reusable `OpportunityCard`, `ProgramCard` and shared status/tone helpers under `src/components/opportunities/`.
- Added `OpportunityDetailPage` and `ProgramDetailPage`, including not-found states, detail sidebars and approved prototype notes.
- Extended `ButtonLink` with a `default` variant so approved outlined buttons render without changing existing homepage usage.
- Wired only `opportunities`, `opportunities/:opportunityId` and `programs/:programId` in `src/App.tsx`; all other routes still use `MigrationPlaceholder`.
- Follow-up feedback: the Category and Status selects now use a local `1rem` font size for readability without changing shared global CSS.
- Follow-up feedback: opportunity age ranges now read “15 to 29” and “18 to 29” instead of using a dash.
- At client request, the shared service-bar label and homepage registration card now also read “15 to 29”. `SiteLayout.tsx` is a shared layout file, so this small copy change is recorded here.
- Follow-up feedback: opportunity card actions now use `1rem` text, and card body, facts, labels and status text were enlarged with improved line-height and contrast in a scoped `OpportunityCard.css`.
- Follow-up feedback: program cards now use larger readable text, the “Program details” link is `1rem` and uses a Lucide `ArrowRight` SVG in a scoped `ProgramCard.css`.
- At client request, the “Youth of Swat” nav dropdown now opens on hover on devices that support hover, while click and keyboard keep the native toggle. Escape also closes it and returns focus to the summary. `SiteHeader.tsx` is a shared layout file, so this change is recorded here.

### Files changed

- `src/App.tsx`
- `src/components/layout/SiteLayout.tsx`
- `src/components/layout/SiteHeader.tsx`
- `src/components/ui/ButtonLink.tsx`
- `src/components/opportunities/OpportunityCard.tsx`
- `src/components/opportunities/OpportunityCard.css`
- `src/components/opportunities/ProgramCard.tsx`
- `src/components/opportunities/ProgramCard.css`
- `src/components/opportunities/opportunityStyles.ts`
- `src/data/opportunitiesData.ts`
- `src/data/homeData.ts`
- `src/data/programsData.ts`
- `src/pages/OpportunitiesPage.tsx`
- `src/pages/OpportunityDetailPage.tsx`
- `src/pages/ProgramDetailPage.tsx`
- `.agent/TASKS.md`, `.agent/HANDOFF.md`, `README.md`, `.agent/PROJECT_CONTEXT.md`

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass (Vite build plus static prototype copy)
- No `.html` links or `any` usage added.
- Browser, responsive and manual keyboard checks were not run because the current instruction forbids opening a browser.

### Intentional differences from the static prototype

- Opportunity detail links now open per-opportunity React routes such as `/opportunities/digital-ai-skills-lab` instead of the single `opportunity-detail.html`.
- Program cards now open per-program routes. Only Digital & AI Skills has the full approved detail content; the other program areas show their approved summary with an admin-managed batch notice rather than invented batches.

### Remaining work

- Review the new routes in a browser at mobile and desktop widths when browser checks are allowed.
- `vercel.json` still serves the static prototype and was intentionally not changed.

### Blockers or decisions needed

- None. Browser verification is deferred by instruction.

---

## 2026-11-14 — TypeScript foundation correction

**Owner:** Integration owner

**Branch:** `main`
**Status:** complete

### Completed

- Converted React components, route definitions, frontend data and Vite configuration to TypeScript.
- Enabled strict TypeScript project settings and added a dedicated type-check command.
- Updated team and AI-agent rules so new frontend and API application code must use TypeScript.

### Verification

- Required checks: `npm run typecheck` and `npm run build`.

### Continue from here

- Teammates must pull the latest `main` before creating their feature branches.
- New React files use `.tsx`; non-JSX models and utilities use `.ts`.

---

## 2026-11-14 — React foundation and collaboration setup

**Owner:** Integration owner  
**Branch/commit:** `main` / React foundation commit `1ddd3f0`  
**Status:** Foundation complete; page migrations available

### Completed

- Added React 19, TypeScript, Vite, Tailwind CSS 4, React Router and Lucide React.
- Added the shared layout, responsive header, footer, route definitions and migrated homepage.
- Added placeholders for routes that still need migration.
- Retained the approved static prototype for the current Vercel deployment.
- Added the team migration plan and AI-agent collaboration documentation.

### Verification

- `npm run build` passed after the React foundation.
- Repository was synchronized and pushed to `origin/main`.

### Continue from here

- Member 1 can claim M1-1, M1-2 or M1-3 in `TASKS.md`.
- Member 2 can claim M2-1, M2-2 or M2-3 in `TASKS.md`.
- Each member should start from the latest `main` and use the suggested branch.

### Important

- Do not change the Vercel rewrite yet.
- Do not remove `static-site/`.
- Coordinate all shared layout, route and global-style changes with the integration owner.

---

## Handoff entry template

```markdown
## YYYY-MM-DD — Task ID and short title

**Owner:** Name or agent  
**Branch/commit:** branch / commit  
**Status:** complete, uncommitted, blocked, in review or complete

### Completed
- ...

### Files changed
- ...

### Verification
- `npm run build`: pass/fail
- Manual checks: ...

### Remaining work
- ...

### Blockers or decisions needed
- None / ...
```
