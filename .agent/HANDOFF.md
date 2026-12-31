# Handoff log

Add new entries directly below this introduction, newest first. Keep notes factual and concise.

## Interview batch selection and original-quality portraits

- Administrators can search the Interview Desk across all batches or a selected batch. Interviewers remain limited to the latest batch.
- Public applications now check duplicates within the current program and batch. A database trigger protects concurrent inserts and preserves historical records.
- Youth portraits retain their original JPEG, PNG or WebP bytes. Files over 1 MB are rejected with a clear message.
- Applied and recorded migration `202612270001` in the configured Supabase project. Rollback-only database checks verified later-batch applications and same-batch CNIC/phone rejection. Existing records were left intact.

## YNDSEDP course actions and youth portraits

- Pulled `main` through `407a517` and preserved the local assigned-batch confirmation fix.
- Added an administrator-only Change course action to the applicant table and selected interview record.
- Added optional, previewable youth photos, resized to at most 1 MB before private upload. Failed submissions clean up temporary uploads.
- Published, consented profiles show circular portraits and open a details dialog. The portrait endpoint rechecks publication and consent.
- Reduced the promotion image area and used contain fitting to preserve the full image.
- Preserved the preceding YNDSEDP confirmation fix so the assigned batch appears in the heading.
- Verification passed: TypeScript, production build, 165 API tests, desktop/mobile profile-dialog Playwright checks and `git diff --check`.
- Hosted photo upload and publication were not exercised with real applicant data.

## 2026-12-27 - Interview Desk admin search scoped to latest batch

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Root cause of "Interview completed" results while Batch 5 is not done: `/api/programs/applications` limits interviewer accounts to the latest batch, but administrator (DYO Staff) searches returned applications from every batch. Hosted data has Batch 5 with 108 applications all `Pending`; earlier batches 1-4 contain completed `Appeared` records, so searching a name could surface a completed earlier-batch applicant.
- `src/admin/yndsedp/InterviewDeskPage.tsx`: the candidate search request now sends `batch=<latestBatch>` and re-runs when the latest batch changes, so admin searches are scoped to the current batch like interviewer searches. The admin Applications grid remains unchanged and can still filter by all batches through its own batch selector.
- Verified with a local signed-in Chrome check: searching `khan` sent `batch=5` and returned 33 candidate cards, all `Pending`, with 0 `Interview completed` badges.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (90/90) and `git diff --check` passed. No screenshots, no commit/push.

## 2026-12-27 - Interview Desk dropdown duplicate program removed

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Root cause of the two dropdown options: `/api/programs/list-admin` selected every `programs` row without filtering publication status, so it returned the archived legacy row `youth-nexgen-digital-skills-entrepreneurship-development-program-yndsedp` alongside the dedicated `yndsedp-2026` program injected by the route.
- `shared/yndsedp.ts`: added `YNDSEDP_LEGACY_PROGRAM_SLUGS` for the legacy duplicate slugs.
- `api/routes/_programs.ts`: `/list-admin` now returns only published rows through `buildInterviewProgramOptions`, excludes legacy duplicate slugs and the canonical YNDSEDP title, and always returns the dedicated `yndsedp-2026` option first.
- Added a regression test in `api/_yndsedp.test.ts` for archived, draft, legacy-slug and normal published rows.
- Verified the live local `/api/programs/list-admin` response with an active administrator session returns only `yndsedp-2026`; the dropdown therefore falls back to a single fixed program instead of showing two options.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (90/90) and `git diff --check` passed. No screenshots, no commit/push.

## 2026-12-27 - Homepage settings modal Save changes fix

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Root cause of Save changes doing nothing: `SettingsEditorShell` rendered the singleton settings fields through `ModalDialog`, which portals its content to `document.body`. The `<form>` wrapped the portal component in React but not the fields or submit button in the DOM, so native submission never fired and `FormData(form)` could not see the settings fields.
- `src/admin/editorial/EditorialPage.tsx`: moved singleton settings `<form>` ownership inside `SettingsEditorShell`'s modal content so the fields, submit button and error messages live inside the real form; section tab navigation now renders outside the form for singleton settings. Non-singleton content forms keep their existing structure.
- Verified with a local browser script that both the "Hero introduction" and "Featured records" (Homepage selections) modals submit all homepage values, preserve saved values, show the "Changes saved" success toast and close after Save changes. The script intercepts the POST so no hosted content was modified.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (89/89) and `git diff --check` passed. No screenshots, no commit/push.

## 2026-12-27 - Admin sign-out loader fix

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Root cause of the “Opening administrator workspace…” screen on logout: `AdminAuthProvider.signOut()` set route status to `checking` before awaiting Supabase sign-out, and `signOutAdmin()` awaited the network refresh-token revocation after local storage was already cleared; background visibility/focus refreshes also re-entered `checking` while unauthenticated.
- `src/lib/adminSession.ts`: `signOutAdmin()` now resolves when Supabase emits `SIGNED_OUT` after local session removal, while the refresh-token revocation request continues in the background with rejections handled.
- `src/admin/auth/AdminAuthProvider.tsx`: sign-out no longer sets `checking`; in-flight refreshes are version-gated so stale restores cannot override sign-out/sign-in; background refreshes preserve non-checking status (including the sign-in page) instead of flashing the boot shell.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (89/89) and `git diff --check` passed. No screenshots, no commit/push.

## 2026-12-26 - Local API hot reload fix after Leaders verification

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Root cause of the delete error: the already-running Vite dev server had loaded `/api/index.ts` at startup before the editorial-delete API changes, so `DELETE /api/internal/content/mentors/:id` still returned the old 404; the admin API client mapped that 404 to the misleading "Sign in with an active administrator account to continue." message.
- Updated `vite.config.ts` so the local API middleware reloads `/api/index.ts` through the Vite SSR module graph on each request; API route/handler edits now apply without restarting `npm run dev` (verified with a temporary header edit).
- Updated `src/lib/adminApiClient.ts` so 404/`not_found` responses report that the record or action is no longer available instead of an authentication message.
- Verified `/api/public/mentors?pageSize=100` returns 9 published leaders including `Test user`, and `/leaders` renders 9 carousel dots + 8 roster previews including `Test user` (last display order).
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (89/89) and `git diff --check` passed. No screenshots, no commit/push.

## 2026-12-26 - Delete text action on admin editorial content lists

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Added a red **Delete** text button next to **Edit** in the Actions column of editorial content tables (News and notices, Projects, Officers, Services, Leaders), matching the existing delivery workspace action style.
- Deleting opens the existing confirmation dialog, calls the protected content delete endpoint, removes the row from the loaded list and shows success/error toast feedback.
- Extended the protected content delete route and `adminContentGateway.removeContent` to support `news` (news posts and notices), `projects`, `officers`, `services` and `mentors`; unsupported kinds such as galleries remain rejected.
- Updated `docs/ADMIN-PANEL-GUIDE.md`, `.agent/TASKS.md` and `AI AGENT CONTEXT.md`.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (89/89) and `git diff --check` passed. No screenshots, no commit/push.

## 2026-12-26 - Admin-managed public Leaders content

**Owner:** DeepSeek V4.1 Flash (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Public `/leaders` carousel now uses published API `mentors` records from `/api/public/mentors?pageSize=100` instead of the hardcoded `featuredMentors` list (removed from `src/data/mentorsData.ts`). The spotlight skeleton and loading/empty states are preserved.
- `/dyo-admin/content/leaders` now edits the leader name, required `role` (mapped to `mentors.title`), optional comma-separated `expertise`, required biography/spotlight `bio`, portrait and publication/order; the admin gateway returns `role` and validates `role` + `bio`.
- Added migration `supabase/migrations/202612260001_public_leaders_seed.sql` (8 published leader portraits + 8 published `mentors` rows ordered by the original spotlight). Applied the equivalent idempotent seed to hosted Supabase and verified via the public publishable key + RLS that 8 published leaders with published portraits are returned.
- Extended `PublicDataSkeleton` with a `spotlight` variant matching the Leaders carousel for desktop/mobile and reduced motion.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (87/87) and `git diff --check` passed. Hosted public data check returned 8/8 published leaders with published portraits. No screenshots, no commit/push.

## 2026-12-22 - Skeleton loading for remaining API-backed public pages

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Added shared `src/components/content/PublicDataSkeleton.tsx` + `.css` with `cards`, `media-cards`, `gallery-cards`, `contact-cards`, `rows`, `event-rows`, `officer` and `timeline` variants, responsive layouts and `prefers-reduced-motion` support.
- `PublicDataState` now renders nothing while loading; errors keep the existing unavailable notice.
- Wired skeletons into `/opportunities`, `/opportunities/:opportunityId`, `/programs/:programId`, `/services`, `/jawan-markaz`, `/leaders`, `/officials`, `/projects`, `/events`, `/events/:eventId` (including bundled fallback events), `/gallery` and `/news`.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` passed. Delayed-API browser checks at 1440×1000, 768×1000 and 390×844 confirmed skeletons visible while loading, no loading-text flash, no horizontal overflow, no page errors and skeletons removed after load; reduced-motion shimmer disabled. No commit/push.

## 2026-12-21 - KP leadership messages and former DYO tenures

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete; pushed and applied to hosted Supabase

- Added official portraits and concise messages for the Governor KP, Advisor to the Governor on Sports & Youth Affairs, Secretary Sports & Youth Affairs and Director Youth Affairs, sourced from the official KP Youth Affairs website.
- Expanded Homepage leadership settings and the public content gateway from three to six editable profiles while preserving the Deputy Commissioner Swat and District Youth Officer Swat cards.
- Corrected Mr. Farhad Ali Khan's tenure to 08 January 2021–11 March 2025 and added Mr. Irshadullah Khan for 18 April 2019–07 January 2021.
- Added editable term start/end fields to the admin officer editor and a database migration for the new media, leadership settings and officer records.
- Verification: `npm run typecheck`, `npm run test:api` (160/160), `npm run build` and `git diff --check` passed.
- Live verification confirmed six Homepage leadership profiles with official portraits and the current plus two former DYO records with the requested service dates.

## 2026-12-21 - New Haider Ali office photo on homepage carousel and `/officials` card

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Uploaded the attached 2000×1125 JPEG to ImageKit as `/dyo-swat/uploads/Haider-Ali.jpeg` (`fileId` `6b296738ead997d09ac0cd9e`, URL `https://ik.imagekit.io/DYOSWAT/dyo-swat/uploads/Haider-Ali.jpeg`).
- Updated hosted Supabase `media_assets` row `10000000-0000-4000-8000-000000000003` to the new ImageKit metadata/URL; this row is referenced by homepage `site_settings.value.leader2MediaId` and the current officer `officers.portrait_media_id`.
- Added migration `supabase/migrations/202612210001_haider_ali_portrait_update.sql`; updated fallback image URL/alt text in `HeroLeadersCarousel.tsx` and `organizationContent.ts`.
- Follow-up layout fix: updated `src/pages/OfficialsPage.css` so the `/officials` current officer image fills the full left side of the card edge-to-edge (`padding: 0`, `gap: 0`, stretched image with `object-fit: cover`, content padded separately); below 650px the image stacks full width at 16:9 above the content.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (86/86) and `git diff --check` passed. Local Vite API + browser checks at 1440×1000, 768×1000 and 390×844 confirmed both `/api/public/homepage` leader-2 and `/api/public/officers` current officer return the new URL, the `/officials` image covers the left column (364×372 desktop, 220×386 tablet, 356×200 full-width mobile) and both UI surfaces render without overflow or page errors. No commit/push.

## 2026-12-21 - Home and Leaders page carousel interval changed to 10 seconds

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- User request: “On home page carousal and leaders page carousal slider make it's time 10s.”
- Changed the shared `HeroLeadersCarousel` auto-advance interval from 6,000 ms to 10,000 ms; both the Home page leadership carousel and the Leaders page spotlight carousel use this component.
- `EventMediaCarousel` (homepage/events/gallery activity photos) remains at 3,000 ms.
- Updated `README.md` documented leadership carousel rotation from six seconds to ten seconds.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` passed. No commit/push.

## 2026-12-21 - Contact Official social page card follows footer social links

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Follow-up request: keep the existing `/contact` “Official social page” card and add the other three social links from the footer (X/Twitter, Instagram, TikTok) inside it with Facebook; no separate card was created.
- Extended `InfoCardData` with `links` and `ContactLink.icon`; `InfoCard` renders the four social links with accessible brand icons. The card label is now “Social” with a Settings-style share icon while the heading remains “Official social page”.
- Centralized the shared social URLs in `src/data/contactData.ts` (`SOCIAL_PROFILE_URLS` / `socialContactLinks()`) and reused the shared X/TikTok brand SVG components (`src/components/ui/SocialBrandIcons.tsx`) across the footer and contact card.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` passed (CRLF advisory warnings only). Preview browser checks at desktop 1440×1000 and mobile 390×844 confirmed one social card, four icon links with the `dyaswat` URLs, `target="_blank"` + `rel="noreferrer"`, and no horizontal overflow. No commit/push.

## 2026-12-21 - Public footer social links (X/Twitter, Instagram, TikTok)

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Shared-file coordination: added “Official X (Twitter)”, “Official Instagram” and “Official TikTok” links/icons to `src/components/layout/SiteFooter.tsx` after the existing Official Facebook link.
- Used Lucide `Instagram`; added local `XBrandIcon` and `TikTokBrandIcon` SVGs because Lucide 0.468.0 has no current X or TikTok brand mark. Added `.site-footer__item > .ui-icon--brand` styling in `SiteFooter.css` so filled brand marks align with the existing footer icons.
- URLs currently use `https://x.com/dyoswat`, `https://www.instagram.com/dyoswat` and `https://www.tiktok.com/@dyoswat`, inferred from the existing Facebook handle. Confirm official handles before deployment and update the three href values if needed.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` passed (CRLF advisory warnings only). No commit/push.

## 2026-12-20 - Mentors renamed to Leaders (public route/tab/page)

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete

- Renamed public route/path/title from `/mentors` to `/leaders` and updated header/boundary/CTA links.
- Replaced visible Mentors wording with Leaders on the leaders page, booking page title/hero, appointment eyebrow, and mentor card badge.
- Left internal identifiers and the existing public API endpoint `/api/public/mentors` unchanged.
- Verification: `npm run typecheck` and `npm run build` passed. No commit/push.

## 2026-12-18 - YNDSEDP live status and card-media refresh

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete locally

- YNDSEDP public configuration now revalidates against the live API on every page load and window focus while retaining the last valid snapshot during the request.
- Corrected the Homepage and Opportunities YNDSEDP card media to show the complete admin-selected image on desktop and mobile rather than cropping it.
- Verification: live production config returned `open` with the current ImageKit asset; `npm run typecheck`, `npm run test:api` (160/160), `npm run build` and `git diff --check` passed.

## 2026-12-18 - Recent Moments action refinement

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete

- Upgraded each Homepage Recent Moments `View activity` link into a compact, accessible action button with an arrow, responsive hover/focus feedback and reduced-motion support.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` passed.

## 2026-12-18 - PR #21 YNDSEDP fixes integrated

**Owner:** Asim Khan / Codex integration review
**Branch:** `main`
**Status:** complete; reviewed for merge

- Integrated Asim's YNDSEDP fixes on top of the latest main without losing grouped activity galleries, youth age classification or administrator documentation.
- Consolidated YNDSEDP form status into program content, added admin-managed card media, protected content loading, applicant deletion, toast feedback and a single public modal provider with persistent post-submit confirmation.
- Preserved the Youth Talent Registry fallback image and the latest shared Media Library multi-image behavior.
- PR documentation conflicts were resolved by retaining current main history and recording this consolidated integration entry.
- Verification: `npm run typecheck`, `npm run test:api` (86/86), `npm run db:check`, `npm run build`, `git diff --check` and two focused Chromium release tests passed.

## 2026-12-18 - Grouped activity galleries and administrator handover

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete locally

- Added ordered, maximum-five image sets to events, opportunities, programs, news, projects and services; the first image is the cover and administrators can add, remove and reorder images.
- Event saves now synchronise one gallery album per activity. Public event cards, event detail, Homepage Recent Moments and Gallery use three-second automatic rotation with manual arrows and dots.
- Imported and published two verified official DYO Swat Facebook activity sets: Computer Course Third Batch Closing Ceremony and Awareness Seminar on Ending Gender-Based Violence, with five photos each.
- Added Youth (15-29) and Ex-Youth (30+) classification to reviewed/public youth profiles while keeping private birth data protected.
- Confirmed the public DYO office phone is editable under Site Settings > Office details and opening hours.
- Added the shareable administrator PDF and Markdown source; changed the main navbar label to `DYO's` and the Explore `Mentors` label to `Leaders`.
- Hosted migrations through `202612180002` are applied. Verification: typecheck, 158 API tests, database foundation check and production build passed.

## 2026-12-14 - Public email links open Gmail compose

**Owner:** AI assistant
**Branch:** `branch1`
**Status:** complete locally; uncommitted

- Updated the Footer, About, Contact and Officials email links to open a Gmail compose window in a new tab.
- Contact links use the static email address when office settings are unavailable and the configured address when live office data is available.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` passed.

## 2026-12-14 - Dedicated YNDSEDP public cards restored

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete; pushed to `main`

- Restored the dedicated YNDSEDP application card to Homepage Available Now, Opportunities and Training Programs following the updated meeting decision.
- All three public presentations read the program config managed under `Applications → YNDSEDP Program`; no duplicate generic opportunity/program database record was restored.
- Homepage keeps a compact three-card layout by pinning YNDSEDP first and filling the remaining two positions from administrator-selected/open standard opportunities.
- Details and Apply continue to open the dedicated in-page program modal, whose availability follows the admin-managed form status.
- Verification: `npm run typecheck`, `npm run build`, focused Playwright desktop/mobile coverage and `git diff --check` passed.

## 2026-12-13 - YNDSEDP isolated from generic delivery directories

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete; pushed to `main`

- Applied the meeting decision that YNDSEDP belongs only under `Applications → YNDSEDP Program`.
- Removed its manually injected Home/Opportunities cards, generic program-card special case and legacy detail redirect.
- Public opportunity/program APIs now exclude the YNDSEDP and legacy NextGen slugs even if stale generic rows exist.
- Removed synchronization from dedicated YNDSEDP content, form-status and batch changes into generic `opportunities`/`programs` records.
- Added an idempotent cleanup migration that removes unreferenced generic duplicates while preserving all dedicated applicants, batches, content and interviewer data.
- Future standard opportunities and training programs retain their existing generic editor, publication and application behavior.
- Verification: `npm run typecheck`, `npm run test:api` (158 passed), `npm run build`, focused Playwright desktop/mobile coverage and `git diff --check` passed.

## 2026-12-13 - Opportunity/program editor data-flow repair

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete locally

- Clarified the then-current content model; the newer meeting decision above supersedes YNDSEDP's generic public records.
- Fixed timezone-backed deadline values so saved timestamps hydrate into `datetime-local` controls and serialize back as ISO timestamps.
- Aligned frontend and server validation: an ongoing opportunity may have no fixed deadline, no seat cap and no extra requirements. Eligibility, location and application state remain required.
- Added effective fallback-image previews and linked the YNDSEDP program/opportunity records to the existing published `Next Gen hub` media asset without overwriting future administrator choices.
- Corrected Batch 5 deadline/interview dates from 30 to 31 December 2026 and replaced legacy Batch 4/verification copy with “Batch 5 Admissions Will Start Soon.”
- This synchronization was removed by the newer meeting decision documented above.
- Additional application-requirement lines now appear in the public opportunity detail eligibility list.
- The top-bar Clear all action now clears persisted notification-delivery records as well as the local request-feed cutoff. Twelve previously cleared legacy delivery records were removed from the hosted database.
- Save failures now show their safe API message rather than the generic “could not be saved” text.
- Verification: `npm run typecheck`, `npm run test:api` (158 passed), `npm run build` and `git diff --check` passed.

## 2026-12-13 - Delivery forms: inline required asterisk and normalized field layout

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Created shared `AdminFormField` + `AdminFieldLabel` (`src/admin/components/AdminFormField.tsx`, `.css`): label above control with an inline `aria-hidden="true"` asterisk (`Title *`), label-to-control gap of 6px, field gap via the form grid.
- Restructured `DeliveryPage.tsx` `fieldControl()` so every field is a direct `.delivery-form` grid child (no nested wrapper `<div>`), Title/Publication/Description sit at the top before config fields, Description moved after config fields on stepped editors, and wide fields (textarea, asset/media picker) span both columns.
- Added `label` prop to the inline `MediaPicker` so its required mark uses `AdminFieldLabel` instead of a hand-rolled `<strong>` + span.
- Updated `DeliveryPage.css`: `.delivery-form` is an explicit 2-column grid (`repeat(2, minmax(0, 1fr))`, `gap: 18px 20px`, `align-items: start`); `.delivery label` is `display: block` (no more grid rows splitting label/asterisk/control); `.delivery-wide` removed; `.delivery-form .delivery-step-hidden` hides stepped fields safely; inputs/selects/textareas share uniform height, border radius and font size.
- Adjacent fields now share the same y-position; long titles no longer push neighbouring fields out of alignment. Asterisks render inline with label text (`aria-hidden="true"`); inputs keep `required`/`aria-required`.
- Verification: `npm run typecheck`, `npm run build`, `npm run test:api` (83/83) all pass. Chrome layout inspection at 1440×1000 and 700×900 confirmed labels and controls align across columns, required marks are inline and hidden from the accessibility tree, and the stepped media picker spans both columns on step 3. Form-data save verification confirmed all values (title, publication, description, category, organizer, cover position) are submitted on explicit "Save changes".

## 2026-12-13 - Programs & Events editor: shared admin modal and no save on step 3

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Root cause of the step-3 save: the stepped editor rendered "Continue" (`type="button"`) and "Save record" (`type="submit"`) as the two branches of one ternary, so React reused the same DOM node. Clicking Continue re-rendered the node as a submit button before the browser ran the click's default action, and the form submitted. Programs and events saved on step 2 → 3; opportunities only appeared safe because validation rejected the payload.
- Step navigation and implicit submits can no longer persist: the save button sets a `submitIntent` ref, and `submit()` returns early unless that intent is present. The Continue/Save branches also carry distinct `key`s, and pressing Enter in a field now never saves.
- The Programs & Events create/edit/save modal now uses the shared `ModalDialog` (`src/components/ui/ModalDialog.tsx`) like the editorial admin pages, instead of the legacy `AdminRecordModal`: same eyebrow + title header, close control, wide 960px layout and sticky footer with "Save changes" / "Cancel". The editor header no longer repeats the modal title.
- Added `delivery-record-modal` CSS to neutralize the page panel styling inside the modal and pin the action row like the editorial modal footer; the mobile sheet keeps the same stacked actions.
- `RecordDetail` inside the modal now gets an `onClose` handler, so "Return to records" closes the dialog instead of navigating to the current URL. Batches stay a full-page editor (`modalKinds` excludes them because batch creation is linked from program detail) but share the same "Save changes" wording, header and submit-intent guard.
- Verification: `npm run typecheck`, `npm run build` and `npm run test:api` (83/83) pass. Chrome session against the local dev server (non-GET content requests blocked) confirmed 0 write attempts on step 1 → 2, step 2 → 3, Cancel and Enter for opportunities, programs and events; an explicit "Save changes" click does fire the save request; the detail modal switches to edit correctly; batches still render the page editor. Nothing committed or pushed.

## 2026-12-13 - Event card preview: word boundary, Read more and full detail text

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted; stored preview backfilled

- Root cause: the admin save path stored the public list `summary` with a hard `description.slice(0, 500)` in `api/_lib/adminContentData.ts` (events, opportunities and programs). The full `description` was saved correctly, but cards read `summary`, so long events ended mid-word ("…analysis, and ac") with no ellipsis. The DB columns are `text` and the public API returned both fields intact, so no schema change was needed.
- Added `api/_lib/textPreview.ts`: normalizes whitespace, cuts at the last word boundary within 240 characters and appends "…" only when text was removed. It now generates `summary` for events, opportunities and programs, and the admin notice preview uses it with a 280-character limit.
- `EventCard` and the Events-page `MediaCard` now clamp the preview to three lines (`-webkit-line-clamp`/`line-clamp`) and expose a "Read more →" link (with an aria-label) to the detail page. Media-card clamping only applies when a detail link exists, so News album cards keep their full text.
- `eventFromApi` uses the shared preview as the detail hero lead and renders the full `description` in the "About this event" section only when it differs, so the page shows the complete text once instead of repeating it.
- Added `scripts/backfill-content-previews.mjs` (dry-run by default, `--apply` to write). It repaired 1 of 6 content records: the "Research Methodology Workshop | Department of Political Science, Government Jahanzeb College" summary now 239 characters and ends at a word boundary, with `description` unchanged at 792.
- Verification: `npm run typecheck`, `npm run build` (including API type project) and `npm run test:api` (83/83) pass. Chrome checks on a local dev server confirm the card text ends with "…", computes a 3-line clamp, links to the detail page, and the detail page shows the 792-character description with the old mid-word cut gone. Nothing committed or pushed.

## 2026-12-13 - Admin tab titles, legacy admin redirects and auth loading state

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Root cause of the false admin-tab title: `SiteSeo` treated every path without a public route definition as a 404, including `/dyo-admin/*`, `/admin-password-reset`, `/interviewer/*` and `/interview-desk`. It now skips public title/metadata work for admin paths so the protected screens own the tab, while still forcing `noindex, nofollow, noarchive` robots metadata there.
- Added `src/lib/useDocumentTitle.ts` and `src/admin/adminTitles.ts` so every admin screen sets `<page> | Admin | District Youth Office Swat` on mount and route/state change: workspace sections (`Dashboard`, section labels, forced password change), sign-in/recovery, auth checking/retry/concealed states, password reset, interviewer login and interview desk.
- `src/admin/AdminPreviewPage.tsx` now registers its effects before conditional returns, keeping hook order stable when the forced-password-change screen toggles.
- `src/admin/components/AdminBootShell.tsx` now renders an explicit “Opening administrator workspace…” spinner inside the boot silhouette instead of an empty canvas, with a reduced-motion fallback.
- Added `src/admin/LegacyAdminRedirect.tsx` and matching routes in `src/App.tsx`. `/admin`, `/admin/login` and `/admin/dashboard` (plus other legacy `/admin/*` bookmarks) redirect to the canonical `/dyo-admin` workspace; `login` maps to `/dyo-admin/sign-in`, `/interviewer` and `/interviewer/*` map to `/interviewer/login`, and the interview desk maps to `/interview-desk`. This is a compatibility redirect only; authorization and the canonical route remain `/dyo-admin`.
- Deep-link hosting was already correct: `vercel.json` rewrites `/(.*)` to `/index.html`, and `index.html` preboots `/dyo-admin` paths. No server-config change was needed.
- Added a Playwright regression for the legacy admin redirects, admin tab title, visible admin content and runtime page errors (`tests/e2e/public-release.spec.ts`).
- Verification: `npm run typecheck` and `npm run build` pass. Targeted desktop Chromium checks pass for the new admin regression and the public unknown-route test (run with the installed Chrome channel because Playwright's bundled browser is not installed). Nothing committed or pushed.

## 2026-12-13 - Mobile navigation close animation: remove opaque empty gap

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- The mobile panel stayed at `opacity: 1` because a later `SiteHeader.css` override pinned it, while the shared stylesheet only toggled `visibility` after a 380ms delay. Items faded in 220ms, leaving a full opaque empty sheet for the rest of the delay before the page popped back in.
- `src/components/layout/SiteHeader.css` now gives the panel the same transition as the items (`opacity 220ms ease`, `transform 360ms var(--ease-silk)`) and keeps `visibility` visible until the 360ms transition finishes via `visibility 0s linear 360ms`.
- The open state explicitly restores `opacity: 1`, `visibility: visible`, `pointer-events: auto` and the settled transform with zero delay, so open mirrors close.
- The panel fades/slides out instead of remaining opaque, so page content shows through during the close and no `display: none` is used mid-transition.
- Added a `prefers-reduced-motion: reduce` rule for the mobile panel and its items so they show/hide immediately without fading or delayed visibility.
- Verification: `npm run typecheck` and `npm run build` pass. Nothing committed or pushed.

## 2026-12-13 - Merge origin/main into branch1 (conflict resolution)

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; merge resolved, not committed

- Resolved the merge of `origin/main` (`54d61d0`) into `branch1`.
- `main` already contains an identical copy of branch1's admin work (`039ca8e` and `9c611c9` have identical trees) plus later refinements, so the four source-code conflicts resolve to `main`'s newer versions without losing any branch1 fix.
- Code files resolved to the incoming versions: `src/admin/delivery/DeliveryPage.tsx`, `src/admin/editorial/EditorialPage.tsx`, `src/data/organizationContent.ts` and `src/lib/publicContentAdapters.ts`.
- Kept `main`'s 2026-12-13 public performance, navigation and SEO entries together with branch1's detailed 2026-12-12 admin entries.
- Verification: `npm run typecheck` and `npm run build` pass; `git diff --check` clean apart from the pre-existing `.agent/AI AGENT CONTEXT.md` LF/CRLF notice.
- Nothing committed or pushed; the resolved merge is staged for user review.

## 2026-12-13 - Event loading correctness and public perceived performance

**Owner:** Codex / integration owner
**Branch:** `main`
**Status:** complete

- Event detail routes now show a skeleton while the record is loading and only show not-found after a completed empty/failed lookup.
- Managed event, opportunity and program list responses prime their detail caches, eliminating a second request delay when users open a listed record.
- Public JSON is reused from safe session storage on repeat navigation/reload and revalidated when stale or after an admin update.
- Removed the artificial route-settle timeout and stopped the homepage from blocking on secondary feeds and image downloads.
- TypeScript, production build and six focused desktop/mobile Playwright regressions passed.

## 2026-12-13 — Public review cleanup and mobile drawer correction

**Owner:** Codex / integration owner
**Branch:** `main`
**Status:** complete

- Fixed mobile drawer vertical centering, active-link contrast and immediate label/icon visibility.
- Removed redundant hero information cards from Services, Mentors, Events, News, Gallery, Active Youth, Leaders and Projects, plus the project verification note and Facebook highlight cards.
- Simplified Contact, made office hours consistent, added restrained orange contact accents, centred desktop service labels, aligned homepage gallery images, strengthened event status badges and standardized the Jawan Markaz CTA.
- TypeScript, production build and desktop/mobile public-route regressions passed.

## 2026-12-13 — Public recovery actions and mobile menu contrast

**Owner:** Codex / integration owner
**Branch:** `main`
**Status:** complete

- Made every mobile primary-navigation label and icon immediately readable by overriding the inherited white animation colour and delayed opacity.
- Replaced the passive public render-error notice with a responsive recovery panel containing Try again, Homepage and context-aware Opportunities/Events/News links.
- TypeScript, production build and the phone navigation regression test passed.

## 2026-12-12 — Remove repeated admin page introduction blocks

**Owner:** Codex / integration owner
**Branch:** `main`
**Status:** complete

- Removed the repeated visible page-introduction heading/description blocks across admin queue, content, delivery, settings and staff pages on desktop and mobile.
- Preserved section identity in the breadcrumb/sidebar and retained all operational actions such as Create, Add record, Refresh, Export and Clear log.
- Individual record/detail headings remain visible.
- TypeScript and production build passed.

## 2026-12-12 — Mobile navigation contrast and same-page behavior

**Owner:** Codex / integration owner
**Branch:** `main`
**Status:** complete

- Made the mobile navigation drawer fully opaque, viewport-height and internally scrollable so page content cannot bleed through it.
- Gave top-level and dropdown links consistent solid surfaces and readable contrast.
- Every navigation selection now closes the drawer; selecting the current page also scrolls smoothly to the top.
- Verified with TypeScript, production build and the mobile navigation Playwright regression test.

## 2026-12-12 — R1-14 SEO, review integration and public loading

**Owner:** Codex / integration owner
**Branch:** `main`
**Status:** complete

- Integrated PR #18's admin confirmation dialogs, modal styling, filter persistence, empty-state fixes and live gallery cleanup while restoring the shared agent documents for accurate paths and status.
- Added admin-managed officer email end to end and applied the hosted migration that publishes Mr. Haider Ali as District Youth Officer Swat with the verified DYO email.
- Added route/data skeleton gating, automatic public image loading states and a calmer responsive navigation treatment.
- Added full route-aware search/social metadata, organization/page/breadcrumb/event structured data, private-route `noindex`, a root sitemap index, static page sitemap and live managed-content sitemap.
- Added Search Console documentation and automated SEO validation.
- Added SHA-256 media-upload fingerprints and a unique database index to prevent future duplicate uploads; the hosted migration is applied.

### Verification so far

- `npm run typecheck`: passed.
- `npm run check:seo`: passed.
- `npm run test:api`: 157 passed.
- `npm run build`: passed.
- Public Playwright suite: 19 passed and 3 skipped; the two loading regressions found by the suite were fixed, rebuilt and passed on desktop and mobile.

## 2026-12-12 - Replace phone with email on /officials District Youth Officer card

**Owner:** Big Pickle (OpenCode)  
**Branch:** `branch1`  
**Status:** complete locally; not pushed  

- Replaced the "Phone" fact row with an "Email" fact row (`youthofficeswat@gmail.com` mailto link) on the `/officials` District Youth Officer card.
- Added `email?: string` to the `Officer` interface and `email: "youthofficeswat@gmail.com"` to `CURRENT_OFFICER` in `src/data/organizationContent.ts`.
- `OfficerFeature` in `src/components/organization/OrganizationParts.tsx` now renders Email instead of Phone.
- `officersFromApi` in `src/lib/publicContentAdapters.ts` maps email so API data preserves it.
- Typecheck passes (`npx tsc -b tsconfig.app.json tsconfig.node.json tsconfig.api.json tsconfig.worker.json`). Nothing committed or pushed.

## 2026-12-12 - Media card edit button and filter persistence fix

**Owner:** Big Pickle (OpenCode)  
**Branch:** `branch1`  
**Status:** complete locally; not pushed  

- Replaced the "Edit details or rename" `<Link>` in media asset/gallery cards with an "Edit details" `<button>` placed beside the "Delete media" button in `.editorial-media-card__actions` (`src/admin/editorial/EditorialPage.tsx`, styled in `EditorialPage.css`).
- Lifted filter state (`search`, `status`, `album`, `sort`, `page`) from `EntryList` to `Category` and passed it through `EditorialRecordModal`, so search/status/album/sort/page filters persist when navigating to edit/view and back instead of resetting.
- Typecheck passes (`npx tsc -b tsconfig.app.json tsconfig.node.json tsconfig.api.json tsconfig.worker.json`). Nothing committed or pushed.

## 2026-12-12 - Admin empty tables: stray "0" rendered below list

**Owner:** AI agent  
**Branch:** `branch1`  
**Status:** complete locally; not pushed  

- Fixed a React `&&` short-circuit bug in `src/admin/editorial/EditorialPage.tsx:561` where `{entries.length && <ListPagination ... />}` rendered the number `0` as text when `entries.length === 0`, appearing at the bottom left of empty data tables on `/content/news` and `/content/mentors`.
- Changed the guard to `{entries.length > 0 && <ListPagination ... />}` so nothing renders when the list is empty (the `OpsStatePanel` empty-state already covers that case).
- Verification: `npm run typecheck` and `npm run build` pass. Nothing committed or pushed.

## 2026-12-12 - Admin edit modals: organized fields, styled labels, visible actions

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Root cause: `ModalDialog` portals its dialog to `document.body`, outside `.ops-shell`, so two style systems stopped applying inside every edit dialog — the admin design tokens (`--teal-dark`, `--ink`, …) were declared only on `.ops-shell` and computed as invalid (the primary “Save changes” button had a transparent background under its white label, i.e. invisible), and the `.editorial` form rules (stacked labels, bordered full-width inputs, textarea sizing, focus/invalid states) had no `.editorial` ancestor, leaving labels inline against unstyled inputs in the unscoped 4-column `.editorial-grid`.
- `src/admin/AdminServiceDesk.css` now mirrors the design tokens onto `body:has(.ops-shell)`, so any portaled admin dialog (record editors, staff editor, confirmations, email composer) resolves `var(--teal-dark)` and friends. Body background/color only change while the admin shell is mounted.
- `src/admin/editorial/EditorialPage.tsx` adds the `editorial` class to both modal wrappers (`EditorialRecordModal` and `SettingsEditorShell`), restoring the standard admin label/input styling inside the portal, and drops the form's duplicate inner `h2` (“Edit record”) because the dialog header already shows it. The view panel keeps its record-title heading.
- `src/admin/editorial/EditorialPage.css` switches the modal field grid (`.editorial-fields` and `.editorial-details`) to two columns with a one-column collapse at ≤560px, removes the media-specific 3-column override, and makes the sticky action bar fully opaque (`#fffef9` instead of 97 % alpha) so the media picker's “Adjust visible image area” panel no longer bleeds through it.
- The Staff access editor (`AdminStaffPage`) already had its own two-column `.staff-editor` layout and only needed the token fix for its primary button.
- Verification passed: `npm run typecheck` and `npm run build`. Visual check in the browser remains for the user; nothing committed or pushed.

## 2026-12-12 - Admin success message: remove duplicate inline banner above data cards

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Saving an editorial record showed two success confirmations: the global toast (`showToast({ title: 'Changes saved', … })`) plus an inline green `.editorial-notice` banner above the list/table (“Changes were saved.”, “<title> was deleted.”, bulk-delete counts). The toast already confirms the result, so the inline banner was redundant and pushed the data cards down.
- `src/admin/editorial/EditorialPage.tsx`: dropped the `notice` state in `Category`, removed `setNotice(...)` calls from `onSave`, `onDelete` and `onBulkDelete`, removed the `{notice && …editorial-notice…}` banner and the now-unneeded `onClick={() => setNotice('')}` on “Add record”. Success/error toasts remain the only confirmation.
- `src/admin/editorial/EditorialPage.css`: removed the unused `.editorial-notice` rule.
- `src/admin/AdminServiceDesk.css`: dropped `.editorial-notice` from the shared notice rule, keeping `.delivery-notice` because Delivery shows its inline notice and never shows a toast.
- Audited the other admin modules: only Editorial rendered an inline result banner alongside a toast; no other change needed.
- Verification passed: `npm run typecheck` and `npm run build`. Nothing committed or pushed.

## 2026-12-12 - Admin empty-state: unify "no records" message across data tables

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Two admin pages showed a plain `<p>` tag with "No records yet" style text when no records matched, while other pages (ReviewQueuePage, OperationQueuePage, NotificationsPage, LogsPage) used the shared `OpsStatePanel` empty-state component with a "Clear filters" button.
- `src/admin/editorial/EditorialPage.tsx`: replaced `<p>{query || status || album ? 'No records match these filters.' : 'No records yet.'}</p>` with `<OpsStatePanel variant="empty" title="No records match these filters" message="Adjust or clear the search and filters to see more records." onReset={resetFilters} />`. Added `resetFilters()` that resets search, status, album, sort and page.
- `src/admin/delivery/DeliveryPage.tsx`: replaced `<p>{data.records.length ? 'No records match your search or filters.' : 'No records yet. Create a record to get started.'}</p>` with `<OpsStatePanel variant="empty" title="No records match these filters" message="Adjust or clear the search and filters to see more records." onReset={resetFilters} />`. Added `resetFilters()` that resets query, publication, filter and sort.
- Verification passed: `npm run typecheck` and `npm run build`. Nothing committed or pushed.

## 2026-12-12 - Public gallery: duplicate “Dyo Pictures” card removed

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; live data changed, no repository code changed

- `/gallery` showed the photo card twice because the “Dyo Pictures” album had two published `gallery_items` rows pointing to two media assets whose ImageKit files are byte-identical (same SHA-256 `8D956CBA…8AE295`, same byte length and 864×1296 dimensions).
- Deleted the later duplicate item `ba08c549-393b-48f5-8d7d-4c7b6233daab` (media `d04c4635…`, uploaded 2026-12-01) from the hosted Supabase `gallery_items` table. The original item `b3cf1c07-a3b0-49dd-b047-8be3a780e4d3` (media `7af65634…`, uploaded 2026-11-29) remains published.
- Verified with the public key using the `listGalleries` logic: “Dyo Pictures” now returns one item; the other published albums keep their previous item counts.
- Media asset `d04c4635-948c-4876-b13e-789236023f91` is now unreferenced but was left in the admin media library. Delete it through Editorial if the duplicate upload should also be removed from the library.
- No source files changed for this task; `npm run typecheck` and `npm run build` still pass.

## 2026-12-12 - Admin native confirm prompts: shared confirmation modal

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review; uncommitted

- Replaced all six `window.confirm()` calls under `src/admin/` (Editorial archive + single/bulk media delete, Delivery archive + record delete, YNDSEDP bulk applicant delete).
- Added `src/admin/components/AdminConfirmDialog.tsx` + `.css` and the promise-based `useAdminConfirm` hook. Cancel, Escape or close resolves false; the confirm action resolves true, so the existing archive/delete guard flows stay unchanged.
- `ModalDialog` now accepts an optional `lockScroll` prop (default `true`). The admin confirm opts out when another modal already owns the scroll lock, so closing a confirmation inside the record modal does not unlock the page or restore scroll underneath the parent.
- The dialog reuses the shared `ModalDialog` and admin eyebrow/title/lead layout. A dedicated danger action style is used because `.ops-button--danger` is scoped to `.ops-review`.
- The confirmation body opts out of the approved stylesheet's 240 px modal-body minimum, matching `.ops-confirm`, so short confirmations no longer show empty space below the action row.
- No behavior change for existing `ModalDialog` callers, the public site or the operations dialogs.
- Verification passed: `npm run typecheck`, `npm run build`, `rg "window\.confirm" src/admin` (no matches) and `git diff --check`.

## 2026-12-11 - Mentors spotlight: compact desktop card keeps portraits sharp

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** approved by user; uncommitted

- The four stacked preview cards shared the featured card's grid row and forced it to ~750 px, upscaling the 400×400 mentor portraits ~1.9× and making them look blurred.
- `HeroLeadersCarousel` now accepts an optional `className`; `MentorsPage` passes `hero-carousel--mentors`.
- Above 1120 px, the modifier keeps the featured card at a 400 px minimum, tightens the copy type scale, and turns the queue into four compact rows with 96 px thumbnails, one-line names and two-line roles. The portrait now renders at close to native size.
- The homepage “From the office” carousel and the ≤1120 px single-column (mobile/tablet) layouts are unchanged.
- Verification passed: `npm run typecheck` and `npm run build`.

## 2026-12-11 - YNDSEDP modal: coloured left borders removed

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** approved by user; uncommitted

- Removed the three coloured `border-left` stripes from `src/components/opportunities/ProgramDetailApplyModal.css`: the blue accent on the status/meta bar, the blue accent on the “Applications are open” panel, and the orange accent on the closed notice.
- Kept each panel's background, spacing, radius and shadow so the surfaces stay distinct; no other modal or site card was changed (scope confirmed with the user).
- Verification passed: `npm run typecheck` and `npm run build`.

## 2026-12-11 - Full-screen public modals on mobile

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Public dialogs now open as a true full-screen sheet at ≤600 px instead of a content-height bottom sheet, removing the empty page space above the modal.
- `src/components/ui/ModalDialog.css` pins the dialog to all viewport edges with `100dvh` (and a `100vh` fallback), removes the mobile border/shadow, and gives the body `flex: 1 1 auto; min-height: 0; max-height: none` so long forms scroll inside the sheet.
- The rule is scoped with `body:not(:has(.ops-shell))`, so admin dialogs keep their existing `body:has(.ops-shell)` sizing; desktop layout is unchanged.
- Verification passed: `npm run typecheck` and `npm run build`.

## 2026-12-11 - Form-modal stepper centering and YNDSEDP modal mobile layout

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Centred the shared three-step progress indicator on desktop. The connector line previously used `flex: 1` inside each step, so it consumed the free space and pushed the numbered circles against the left edge of every column. The line is now absolutely positioned between circle centres and each step stacks its label under the circle, giving equal spacing in `src/components/forms/FormStepper.css`.
- Made the wide YNDSEDP detail/apply dialog responsive on phones. `action-modal--wide` kept its desktop `calc(100vw - 2rem)` width in the mobile bottom-sheet mode, leaving a gap on the right; it now uses the same full-width layout as the Youth Talent Registry dialog in `src/components/ui/ModalDialog.css`.
- Added small-screen refinements in `src/components/opportunities/ProgramDetailApplyModal.css`: single-column course/fact lists, compact meta spacing, full-width action and status-lookup buttons, and wrapping form navigation.
- Verification passed: `npm run typecheck` and `npm run build`.

## 2026-12-11 - Home “What is happening now” cards: link and CTA cleanup

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete; uncommitted

- Fixed the “Show more” link inside the home-page event cards: the approved `.home-event-card__body > a` rule (magenta) out-ranked the `ButtonLink` dark variant, leaving dark-magenta text on the dark button. Added `color: var(--paper)` to the scoped `.home-event-card__body > .button` override in `src/pages/HomePage.css`.
- Card media and button now open the specific event detail (`/events/{slug}`) when the item comes from the public API, falling back to the `/events` section anchors for static placeholder events. Button label is now “View details”.
- Replaced the duplicated footer pair (“Upcoming events” + “Recent activities”) with a single **View all events** action to `/events`, since both card links already covered those anchors and the Events page shows both sections.
- Verification passed: `npm run typecheck` and `npm run build`.

## 2026-12-11 - Hobby-plan Vercel Function consolidation

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete

- Kept `api/index.ts` as the single public Vercel Function and renamed route modules and test files with Vercel's documented `_` private-file convention. All existing Express API URLs continue through the `/api/(.*)` rewrite into the same app.
- Added a release-config regression check that fails unless exactly one deployable source file remains under `api/`.
- This removes the Hobby-plan deployment failure caused by more than 12 detected Serverless Functions without requiring a Pro subscription.

## 2026-12-11 - Vercel NodeNext TypeScript compilation hotfix

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete

- Replaced the recursively generic YNDSEDP Supabase filter helper with a bounded runtime-query interface so Vercel no longer reaches TypeScript's deep-instantiation limit in application list/export paths.
- Preserved the Supabase Auth user tuple type when constructing the staff lookup map, removing the widened `unknown` record errors.
- Made the shared admin-session import NodeNext-compatible and used explicit discriminant comparisons that narrow correctly under Vercel's compiler.
- Verification passed under explicit NodeNext module resolution, normal project typechecking, all 81 API tests, the production build and `git diff --check`.

## 2026-12-11 - Final YNDSEDP release hardening and live walkthrough

**Owner:** Codex / Integration owner
**Branch:** `main`
**Status:** complete; ready for Vercel environment configuration

- Hardened YNDSEDP public status checks so a registration ID must be paired with the matching CNIC or WhatsApp value; private domicile references are validated and verified in Supabase Storage before submission.
- Moved interviewer authentication from browser storage to an HttpOnly session cookie signed by a dedicated `INTERVIEWER_JWT_SECRET`; login and public program endpoints now share the durable Supabase-backed rate limiter.
- Removed YNDSEDP batch email/message actions to prevent accidental high-volume Resend usage. Individual transactional email remains unchanged.
- Fixed human-readable interview dates before database insertion, replaced the temporary-password prompt with a protected dialog, and moved shared dialogs to a document-level portal so nested dialogs close independently and remain centered.
- Split large production dependencies into stable vendor chunks and excluded generated browser artifacts from Vite watching, removing the local reload/lag loop.
- Added focused API security tests, desktop/mobile status-lookup coverage and an opt-in live walkthrough. The live walkthrough submitted an application, verified its two-factor status, signed into the admin workspace and found the same record; its two disposable records were deleted afterward.
- Verification: 81 API tests passed, 19 migrations/44 tables passed the foundation check, 14 production browser tests passed across desktop/mobile with four intentional project/opt-in skips, the hosted runtime check passed, the production build passed and release configuration/diff checks passed.
- Cropped local evidence is under `artifacts/predeployment-review/` and is intentionally not committed. Configure the Vercel values documented in `docs/RELEASE-TEST-PLAN.md`, deploy only after owner confirmation, then repeat the production-domain smoke checks.

## 2026-12-09 - Merged `main` into `feat/yndsedp-unified-programs`

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** merge resolved; staged, not committed

- Merged `9949e79` (PR #14 from `branch1`) into the feature branch. The only textual conflict was this handoff log; both sides' entries were kept newest-first (the Mentors carousel entry now sits with the other 2026-12-08 entries).
- Incoming main changes auto-merged cleanly: `/mentors` office-style carousel with supplied profiles (`HeroLeadersCarousel` optional `profiles`/`labels`, `mentorsData.ts`, `MentorsPage.tsx`), roster grid rows, and the “District Youth Affairs Swat” header/footer label.
- No feature-branch work was dropped; `.agent/TASKS.md` retains both the new Mentors row and the YNDSEDP/admin rows.
- Verification on the merged tree: `npm run typecheck`, `npm run test:api` (76 passing) and `npm run build` all pass.
- The merge is staged but not committed; `git commit` concludes it.

## 2026-12-09 - Admin notifications: clear-log action with confirmation

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Added a destructive **Clear notification log** button to the `/admin/notifications` header in `src/admin/operations/NotificationsPage.tsx`. It stays disabled until the log has loaded and contains at least one record.
- Pressing it opens a danger-tone confirmation modal that states the total record count, explains that delivered, failed, queued and suppressed records will be permanently deleted, and offers **Cancel** / **Delete notifications**. The backdrop cannot dismiss the modal while the request is running.
- Added `DELETE /api/internal/notifications` behind the existing `notifications` permission. The data gateway counts and deletes all `notification_deliveries` rows and writes a `notification.cleared` audit entry (`api/_lib/adminData.ts`, `api/routes/internal.ts`, `api/_lib/adminDataHelpers.ts`).
- Added the `adminNotificationClearResultSchema` contract (`shared/adminApi.ts`), an adapter function (`src/admin/operations/operationsAdapter.ts`), and an API route test covering the authenticated context and returned count (`api/api.test.ts`).
- Confirmation modals now hug their content: the shared `.action-modal__body` carried a 240px minimum height from the approved stylesheet, which left empty space below short confirm dialogs. A scoped admin rule removes that minimum only when the body contains `.ops-confirm` (`src/admin/AdminServiceDesk.css`).
- Verification passed: `npm run typecheck`, `npm run test:api` (76 passing) and `npm run build`.

## 2026-12-09 - Admin Applications: Interview Desk button + password reveal

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Defined the previously missing `.ops-button--ghost` style in the shared admin stylesheet (`src/admin/AdminServiceDesk.css`), so the “Interview Desk” action on `/admin/applications` (YNDSEDP program tab) and the other ghost-class admin actions now render as outlined buttons instead of bare text. Anchor variants also get explicit colours and no underline.
- Added a show/hide eye control to the “Temporary Password” field in the Interview Team → Add Interviewer Account form (`src/admin/yndsedp/YndsedpAdminPage.tsx`). It toggles `type="password"`/`type="text"`, exposes an accessible label and `aria-pressed`, and resets to hidden after an account is created.
- No API, payload or authentication changes.
- Verification passed: `npm run typecheck`, `npm run build` and `git diff --check`.

## 2026-12-09 - Removed the clipped ring from the first-visit intro

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Removed the `.public-visit-intro::before` decorative ring that appeared partly off-screen at the top-left of the first-visit splash, which read as a broken layout (`src/components/layout/PublicVisitIntro.css`). The intro logo, wordmark, tri-colour rule and progress line are unchanged.
- Verification passed: `npm run build`.

## 2026-12-09 - Removed decorative corner circle from program area tiles

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Removed the `.prog-tile::after` decorative colored circle from the bottom-right of the “Explore Program areas” cards on `/opportunities` (`src/components/opportunities/ProgramCard.css`). The numbered badge, hover accent and footer action are unchanged.
- Verification passed: `npm run build`.

## 2026-12-09 - YNDSEDP detail/apply modal restyled to the public site UI

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Replaced the modal's green/mint theme in `src/components/opportunities/ProgramDetailApplyModal.css` with the public site palette: paper surfaces, ink text, magenta accents, orange notices, lime only for the admit-card success edge.
- The detail view now uses a magenta-edged meta bar, magenta status pills, paper fact tiles, Sora section/course headings, higher-contrast body copy, and soft rounded cards consistent with the homepage/opportunities UI.
- The Apply flow keeps the same fields, validation, upload and API payload. Steps now sit on a soft paper panel, error messages use a readable rose treatment, and disabled controls stay legible.
- Mobile keeps the program lead text visible, stacks the modal status/actions, and shows full-width action buttons. `prefers-reduced-motion` still disables course hover motion.
- Verification passed: `npm run typecheck` and `npm run build`; nothing committed or pushed.

## 2026-12-09 - `/interviewer/login` aligned with the public site UI

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Rebuilt `src/admin/yndsedp/InterviewerLoginPage.tsx` around the public site's visual language: a sticky brand header with a “Public website” action, a Fraunces/magenta intro headline, rule-separated capability notes, an orange-offset programme facts strip, and a paper sign-in card with ink borders, squared fields and offset-shadow buttons.
- The “Public website” and brand links now use React Router `Link` instead of raw anchors.
- Authentication is unchanged: the same `/api/interviewer-auth/login` and `/change-password` calls, token/profile storage, first-time password change step and `/interview-desk` redirect.
- Login styles were rewritten in `src/admin/yndsedp/InterviewDesk.css` under the existing `.interview-login` scope, with tablet/mobile rules and `prefers-reduced-motion` fallbacks.
- Verification passed: `npm run typecheck` and `npm run build`; `git diff --check` reports CRLF warnings only. Nothing committed or pushed.

## 2026-12-09 - YNDSEDP admin Courses & Closed Notice structured editor

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Replaced the raw JSON textarea in Admin → Applications → YNDSEDP → **Courses & Closed Notice** with `src/admin/yndsedp/ProgramContentEditor.tsx`: labelled inputs for program identity and public facts, per-course add/remove plus topic add/remove, and a closed-notice editor with add/remove bullets.
- Saving now validates required fields with plain-language messages, trims blanks, and sends the typed `YndsedpProgramContent` payload to the existing `PUT /api/programs/content`. The tab shows a live course count and a **Preview public page** link to `/opportunities?program=yndsedp-2026`.
- Extended the `api/routes/programs.ts` content schema to keep the optional public detail fields (`duration`, `startDate`, `endDate`, `location`, `organizer`, `fee`, `classesSchedule`, `description`, `importantNotice`) instead of stripping them on save.
- Verification re-run: `npm run typecheck`, `npm run test:api` (75/75) and `npm run build` passed; `git diff --check` reports CRLF warnings only.

## 2026-12-09 - YNDSEDP opportunities/homepage, detail/apply modal and branded interview desk

**Owner:** Big Pickle (OpenCode)
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete; uncommitted

- Replaced the live NextGen opportunity row in place (same UUID) with `yndsedp-2026` via idempotent migration `supabase/migrations/202612090001_yndsedp_opportunity_switch.sql`, applied live with `@supabase/supabase-js` (no PostgreSQL client installed). The migration also normalises `programs.summary`/`description` and backfills `program_content` title/subtitle/WhatsApp fields.
- Added `normalizeYndsedpContent()` in `shared/yndsedp.ts` for the legacy `time`/`target`/`summary`/`badge`/`points`/`buttonText`/`modalMessage` shape plus optional public detail fields (duration, dates, venue, organizer, fee, class schedule, description, important notice). `/api/programs/config` returns the normalised contract.
- `/opportunities` renders YNDSEDP through `YndsedpProgramCard` with Eligibility, Gender, Location and Organizer only (no age/seats), keeps the six curated “Explore Program Areas”, and filters YNDSEDP out of that grid. Old and canonical detail URLs redirect to `/opportunities?program=yndsedp-2026`, which opens the detail modal.
- `ProgramDetailApplyModal` now supports detail → course selection → applicant details → confirmation → admit card, reuses `FormStepper`/`FormControls`, gates Apply on `form_status`, and keeps the existing `/api/programs/apply` payload. The homepage uses `YndsedpRegistrationCard` with Details always visible and Apply only while admissions are open.
- Interview Desk and Interviewer Login now use `District Youth Affairs Swat Logo.png`, a branded split sign-in layout, animated boot/loading state, candidate entrance animation and `prefers-reduced-motion` fallbacks (`src/admin/yndsedp/InterviewDesk.css`).
- Deleted `public/assets/images/programs/youth-next-gen-digital-hub.jpg`; both cards use `digital-skills-in-practice.jpg`.
- Card redesign draft (for review, no commit): `/opportunities` now uses wide `opp-row` record cards (image + body + action rail) in a single-column `opportunity-grid--records`; “Explore program areas” uses numbered `prog-tile` cards; homepage “Available now” uses matching `reg-row` rows in `registration-grid--rows`. Copy is line-clamped so a long summary cannot stretch neighbouring cards, and each row owns its own height. New `src/pages/OpportunitiesPage.css` holds the directory layout.
- Verification passed: `npm run typecheck`, `npm run test:api` (75/75), `npm run build`, `npm run db:check` (19 migrations, 44 tables) and `git diff --check` (only CRLF conversion warnings).

## 2026-12-08 - Unified Training Programs, In-Modal 2-Step Apply, Batch Deadlines & /interview-desk

**Owner:** AI agent
**Branch:** `feat/yndsedp-unified-programs`
**Status:** complete locally; pushed to `feat/yndsedp-unified-programs` and `main`

- Unified YNDSEDP (`yndsedp-2026`) into `Opportunities & programs → Training programs` (replacing `youth-next-gen-digital-skill-hub` in Supabase `programs`) and added a 3-step `Create training program` modal in `src/admin/delivery/DeliveryPage.tsx`. Saving any training program in `api/routes/adminContent.ts` automatically initializes its Batch 1, default `program_content`, and closed form status via `ensureProgramWorkspace`.
- Removed standalone `YNDSEDP Program` from the Admin sidebar (`AdminPreviewPage.tsx`) and integrated dynamic per-program tabs alongside `Submissions` inside `Applications` (`src/admin/yndsedp/ApplicationsWorkspace.tsx` + `YndsedpAdminPage.tsx` with `embedded` layout fix).
- Removed standalone `/yndsedp` and `/freecourse` pages and the `View Application Page` button; updated `src/components/opportunities/ProgramCard.tsx`, `ProgramDetailApplyModal.tsx`, and `HomePage.tsx` so clicking **Program details** or **Apply** opens an in-modal course selector (`COURSE 1 • ICT` / `COURSE 2 • BUSINESS`), compact 2-step application form, and Admit Card + WhatsApp Group lock without navigating away.
- Added `deadline` and `interview_date` columns to `yndsedp_batches` (`supabase/migrations/202612080002_batch_deadline_interview_date.sql`), a `Create Batch` modal that auto-calculates `interview_date = deadline + 1 day`, and a pre-filled `Message Batch` interview invitation template supporting `{{full_name}}`, `{{registration_id}}`, `{{course_applied}}`, and `{{interview_date}}`.
- Moved and redesigned the standalone Interview Desk to `/interview-desk` and `/interviewer/login` (`src/admin/yndsedp/InterviewDeskPage.tsx`, `InterviewerLoginPage.tsx`) in a clean light layout with DYO Swat branding, `Welcome, <username>`, centered `CANDIDATE LOOKUP` search, and 2-column candidate cards.
- Verification passed: `npm run typecheck`, `npm run test:api` (`75/75`), `npm run db:check` (`18` migrations, `44` tables), and `npm run build`.

## 2026-12-08 - Mentors page office-style carousel

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** in review

- Reused the home-page `HeroLeadersCarousel` card/carousel design on `/mentors`, adding optional `profiles` and label props while keeping homepage behavior unchanged.
- Added the five supplied mentor profiles to `src/data/mentorsData.ts`.
- All upcoming profiles are shown as name/title preview cards in cyclic order (no two-preview cap); the roster uses flexible auto rows so four previews share the height cleanly.
- Existing API-driven mentor directory and appointment booking are untouched.
- `npx tsc -b tsconfig.app.json tsconfig.node.json tsconfig.api.json tsconfig.worker.json`, `npx vite build` and `git diff --check` pass. Browser review of `/mentors` remains for the user.
- Changes remain uncommitted; no commit or push was requested.

## 2026-12-08 - YNDSEDP public registration, batch/applicant admin, interviewer accounts & Interview Desk

**Owner:** AI agent
**Branch:** `main` working tree
**Status:** complete locally; not pushed

- Added Supabase migration `supabase/migrations/202612080001_yndsedp_programs.sql` creating RLS-protected tables `program_applications`, `yndsedp_batches`, `program_content`, and `program_interviewers`, plus seeding `site_settings` key `yndsedp_form_status = 'closed'`. (`yndsedp_batches` avoids colliding with the existing `program_batches` FK table in `202611170002_domain_schema.sql`.)
- Added `supabase/seed/yndsedp_batches_1_to_4_backup.json` and repeatable idempotent seed script `scripts/seed-yndsedp.mjs` to import Batches 1–4 (641 historical records, up to `YNDS-2026-0643`) so new registrations/batches begin at Batch 5 / `YNDS-2026-0644`.
- Added shared contracts & validation (`shared/yndsedp.ts`), interviewer scrypt+HS256 JWT auth (`api/_lib/interviewerAuth.ts`, `api/routes/interviewerAuth.ts`), and YNDSEDP endpoints (`api/_lib/yndsedp.ts`, `api/routes/programs.ts`) mounted in `api/index.ts`.
- Added DYO-styled public registration & status tracker (`src/pages/YndsedpPage.tsx` on `/yndsedp` and `/freecourse`), DYO Service Desk YNDSEDP admin section (`src/admin/yndsedp/YndsedpAdminPage.tsx`), 2-step Interviewer Login (`src/admin/yndsedp/InterviewerLoginPage.tsx` on `/admin/interviewer/login`), and standalone Interview Desk (`src/admin/yndsedp/InterviewDeskPage.tsx` on `/admin/interview-desk`).
- Verification passed: `npm run typecheck`, `npm run test:api` (`75/75`), `npm run db:check` (`17` migrations, `44` tables), and `npm run build`.

## 2026-12-08 - Admin workflow, staff permissions, password security and test recovery

**Owner:** AI agent (continuing interrupted Codex session)
**Branch:** `main` working tree
**Status:** complete locally; not pushed
- Hosted DB check: `202612060001_homepage_leadership_order.sql` and `202612070001_content_cover_position.sql` (`cover_object_position` on `opportunities`, `programs`, `events`) are verified on the hosted Supabase project.

- Fixed the 4 failing tests in `api/adminContent.test.ts` by populating `accessRole`, `permissions`, and `mustChangePassword` on the `allowAdmin` mock and guarding `admin.permissions?.includes(...)` in `api/routes/adminContent.ts`.
- Completed staff access-control enforcement in the browser: `AdminPreviewPage.tsx` and `EditorialPage.tsx` now filter sidebar navigation, workspace routes, Help Center links, and Site Settings areas (`settings` vs `staff`) using the authenticated staff member's `accessRole` and `permissions`.
- Added first-login forced password change (`AdminForcePasswordChange.tsx` + `POST /api/internal/account/change-password`) and sign-in audit logging (`POST /api/internal/session/login-audit` triggered from `AdminAuthProvider.tsx`).
- Replaced the staff recovery redirect with a server-issued, SHA-256-hashed 30-minute single-use password reset token stored in `site_settings` (`staff-reset:<hash>`), emailed via `staff_password_reset`, and handled by `GET`/`POST /api/admin-auth/staff-reset` and `/admin-password-reset` (`AdminPasswordResetPage.tsx`).
- Verification passed: `npm run typecheck`, `npm run test:api` (`72/72`), `npm run db:check` (`16` migrations, `40` tables), `npm run db:runtime-check`, `npm run check:release-config`, `npm run build`, `npm run test:e2e` (`12` passed, `2` expected viewport skips), and `git diff --check`.

## 2026-12-06 - Settings workflow, homepage ordering and modal media management

**Owner:** Codex / Integration owner
**Branch:** `main` working tree
**Status:** complete locally; not pushed

- Split Homepage, Office, Website/SEO and Administrator Security settings into focused tabbed groups while keeping one validated settings record per section. Added a sticky save area and global accessible success/error toast feedback for admin mutations and public submissions.
- Added administrator-selected ordering for the three homepage registration cards. Published opportunities chosen under Site settings / Homepage selections are placed first in the selected order; empty slots fall back to the nearest open deadline rather than random records.
- Corrected leadership order to Adnan Ibrar, Haider Ali and Dr. Noman Mujahid, with automatic six-second rotation and database-managed copy/portraits.
- Added direct authenticated image upload to all editorial media pickers, including Featured Activity. New images are saved as Media Assets and selected immediately without submitting or refreshing the parent settings page. Uploads show progress plus persistent done/error state; credit is optional while accessible alt text remains required. Placement previews include horizontal/vertical focus controls for managed homepage images.
- Changed Media Asset and Gallery Album create, view, edit and rename routes into wide centered dialogs over the retained list, with internal scrolling and unchanged authenticated CRUD behavior.
- Verification passed: `npm run typecheck`, all 72 API/auth tests, `npm run db:check`, production build, `git diff --check`, and 12 applicable desktop/mobile E2E checks (2 viewport-specific checks skipped as designed).

## 2026-12-07 - Public header dropdown hover freeze

**Owner:** Big Pickle (OpenCode)
**Branch:** `branch1`
**Status:** complete

- Fixed the shared `SiteHeader` `Youth of Swat` and `Explore` dropdowns freezing when the pointer crossed the panel from bottom to top.
- The native `<details>` element is now the single owner of the `open` state. The React-controlled `open` prop and `onToggle` were removed, so a native summary toggle or queued `toggle` event can no longer desync React state from the DOM and leave the panel stuck.
- Hover-intent handlers set `element.open` directly through refs, use pointer enter/leave and a 160 ms close delay that is cancelled on re-entry and cleared on route change/menu close/unmount.
- Added scoped `SiteHeader.css` overrides so a closed dropdown that keeps `:focus-within` cannot retain the revealed panel or rotated chevron.
- Shared-file coordination: `src/components/layout/SiteHeader.tsx` and `src/components/layout/SiteHeader.css` are intentionally modified per the user's request. No global stylesheet or routing changes were made.
- `npx tsc -b tsconfig.app.json tsconfig.node.json tsconfig.api.json tsconfig.worker.json`, `npx vite build` and `git diff --check` pass. The user confirmed in a browser that both dropdowns open and close cleanly on hover.
- Changes remain uncommitted; no commit or push was requested.

## 2026-12-07 - Officials page contact-link refinement

**Owner:** Copilot CLI (Copilot SDK in VS Code)
**Branch:** `branch1`
**Status:** in review

- Increasing the `/officials` contact-link label from the shared text-link size to 1rem.
- Replacing the Unicode arrow in the published officer source label with a Lucide SVG arrow.
- Scope is limited to the officials officer-card link and its local page stylesheet.
- `npm run typecheck` passes after restoring dependencies with `npm install`.
- `npm run build` passes; Vite reports only existing large-chunk and dependency annotation warnings.

## 2026-12-05 - Talent Registry upload, fresh public content and youth directory scale

**Owner:** Codex / Integration owner
**Branch:** `codex/public-visit-intro`
**Status:** complete locally; not pushed

- Aligned the private Supabase application-document bucket with the Talent Registry contract so PDF, DOC and DOCX CVs are accepted; the live bucket was updated and a repeatable migration plus storage reconciliation script were added.
- Added real upload progress, selected-file details and removal to the CV control. Talent submission success and failure now open an accessible result dialog; successful dialogs show the reference number and failed dialogs preserve the form plus safe request details.
- Public APIs now prevent stale CDN/browser responses. Admin saves clear same-tab caches and broadcast an invalidation to other open tabs, while normal React navigation retains its in-memory deduplication for speed.
- Replaced the oversized Emerging/Talented Youth introductions with compact headers and a shared consent-approved directory. The directory uses server pagination, public-name search, talent-category filtering, newest/name sorting and real portrait media; no subjective ranking is applied.
- Live DOCX signed-upload verification returned HTTP 200 and the temporary object was discarded successfully. `npm run typecheck`, all 72 API/auth tests, `npm run db:check`, the production build and 12 applicable desktop/mobile E2E checks pass (2 viewport-specific checks skipped as designed).

## 2026-12-05 - Public first-visit intro

**Owner:** Codex / Integration owner
**Branch:** `codex/public-visit-intro`
**Status:** complete locally; not pushed

- Adding a short DYO-branded intro only inside the persistent public layout, so it appears on the initial public visit but never during React route changes or inside the admin workspace.
- The intro automatically exits after about one second and provides a reduced-motion presentation.
- Browser verification confirmed it is visible on the first public render, is removed after 1.25 seconds and does not replay after navigating to another public route.

## 2026-12-05 - Form, event and media regression audit

**Owner:** Codex / Integration owner
**Branch:** `codex/form-media-regression-fix`
**Status:** in review; pushed

- Kept Radix dropdown portals inside their active native dialog, restoring Talent, Opportunity and Volunteer form selection; made the public header sticky and restored event-cover fallbacks.
- Replaced long admin asset selects with a reusable newest-first thumbnail picker and searchable full-library modal while preserving authenticated ImageKit upload and selected-image removal.
- Implemented the approved Concept 1 leadership layout with a six-second accessible rotation; all three names, roles, messages and portraits are managed under Site settings / Homepage selections.
- Added an admin-managed public promotion popup under Site settings / SEO and website settings, with visibility, image, copy and destination controls.
- Removed the single-admin access sentence from sign-in. Password recovery now uses a server-only eligible address and starts a persistent 24-hour IP lock on the third incorrect address, with a visible countdown.
- Recovery email, incorrect-attempt threshold and lock hours now live in the private `site_settings.security` record and are editable at Site settings / Administrator security; the hashing secret remains environment-only.
- Verification passed: `npm run typecheck`, 72 API/auth tests, `npm run db:check`, `npm run build`, desktop/mobile browser checks, automatic leadership rotation, event images and sticky header. Code was pushed to `origin/codex/form-media-regression-fix`.

## 2026-12-04 - Editorial pagination and status text fix

**Owner:** AI agent  
**Branch:** uncommitted local working tree  
**Status:** complete locally; not pushed  

- Added pagination (10 per page) to the Media Assets and Galleries list views in `EditorialPage.tsx`; `EntryList` now slices filtered entries into pages and renders `ListPagination` below the media card grid and editorial table.
- Fixed vertical "Draft" status text inside media image cards by adding `white-space: nowrap` to `.editorial-status` in `EditorialPage.css`.
- Narrow typecheck (`npx tsc -b tsconfig.app.json tsconfig.node.json tsconfig.api.json tsconfig.worker.json`) passes. Full `npm run typecheck`/`npm run build` remain blocked by missing `@playwright/test` types.
- Files changed: `src/admin/editorial/EditorialPage.tsx`, `src/admin/editorial/EditorialPage.css`.

## 2026-12-04 - Remove plain "N records" line above admin tables

**Owner:** AI agent  
**Branch:** uncommitted local working tree  
**Status:** complete locally; not pushed  

- Removed the `<p role="status">{records.length} ...</p>` status line above the Delivery table in `src/admin/delivery/DeliveryPage.tsx`.
- Removed the `<p role="status">{entries.length} ...</p>` status line above the Editorial table in `src/admin/editorial/EditorialPage.tsx`.
- Summary cards and empty-state messages remain unchanged.
- Files changed: `src/admin/delivery/DeliveryPage.tsx`, `src/admin/editorial/EditorialPage.tsx`.

## 2026-12-04 - Editorial summary cards follow active filters

**Owner:** AI agent  
**Branch:** uncommitted local working tree  
**Status:** complete locally; not pushed  

- The Delivery and Editorial summary cards now calculate Total, Published, Unpublished and Archived counts from the same filtered record list used by the table, so counts update with search/publication/category/album changes.
- Files changed: `src/admin/delivery/DeliveryPage.tsx`, `src/admin/editorial/EditorialPage.tsx`.

## 2026-12-03 - Public form completion and contact activity

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Reset Contact, Opportunity Apply, Volunteer and Appointment forms to Step 1 after a successful submission while preserving the server-issued confirmation/reference; Talent Registry already used this behavior.
- Removed the conflicting Radix item-close handler that prevented reliable Talent Registry gender selection and added a shared visible asterisk to required text, select, textarea, date and checkbox controls.
- Added live contact messages to the Overview Latest submissions / Review queue and Needs attention panel. The top bell now combines recent contact requests with delivery activity and refreshes whenever it is reopened.
- Reduced the notification center to a viewport-safe fixed height with an independently scrolling activity list and persistent header, summary and action footer.
- Browser checks confirmed Talent Registry gender selection, required markers, a mocked successful Contact submission returning to Step 1 with its reference visible, live contact records in both the bell and Overview queue, and a 374 x 540 mobile notification panel contained within a 390 x 844 viewport with an internal scrollbar.
- `npm run typecheck` and `npm run build` pass; no browser console errors were observed.

## 2026-12-03 - Visual media selection and inline upload

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Replaced the Opportunity/Event cover-image name dropdown with a searchable thumbnail grid sourced from published Media Library images, so administrators no longer need to remember filenames.
- Added an inline upload panel with image file, saved name, alt text and credit fields plus progress feedback. Uploads use the existing server-signed ImageKit flow, save as a published media asset and become selected immediately.
- Added selected-image thumbnail/name feedback, an accessible X removal action and a live public-card preview using the current title, description, category/status, location/venue and cover.
- Kept the full Media Library manager intact for album, caption and broader metadata workflows. No test upload was persisted during browser verification.
- Authenticated desktop checks passed for search, thumbnail selection, removal, upload controls and preview. At 390 x 844 the dialog, picker and page have no horizontal overflow; no console errors were observed after network recovery.
- `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 2026-12-03 - Opportunity and event modal workflows

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Replaced Opportunity and Event create/edit route transitions with centered dialogs that preserve the list, filters, sidebar and URL behind them. Clicking a record title opens its details in the same dialog and Edit transitions inside the dialog.
- Split both editors into three concise steps. Opportunity steps cover basic information, eligibility/availability and application/image; Event steps cover event information, registration/attendance and report/image.
- Added a clear cover-image selector state with an immediate thumbnail/name preview from published Media Library assets.
- Intentionally left Training programs and Program batches on their existing routes until the client provides the dedicated training-program requirements.
- Authenticated browser checks passed for Opportunity create/edit and Event create on desktop. At 390 x 844 the dialog remains within the viewport with no horizontal overflow; no console errors were observed.
- `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 2026-12-03 - Dynamic homepage, public card media and protected contact completion

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Expanded Homepage selections so the administrator can edit hero text, all three actions, service ticker, featured activity, youth story, links and both managed images; expanded Website settings with banner action, SEO keywords and Google Search Console verification.
- Added typed public settings endpoints, route-aware SEO/canonical/social metadata, sitemap, robots and manifest assets. Backfilled the hosted homepage settings so the newly editable fields are populated rather than blank.
- Renamed the delivery navigation to Opportunities & programs and clarified that it controls public cards. Added ImageKit cover selection for opportunity cards alongside the existing program/event cover controls, and connected the cover through Supabase and the public homepage/directory APIs.
- Reviewed Sana's media-management branch and integrated its safe selection/bulk-removal capability without taking its reference-clearing or concealed-auth regressions. Deletion now refuses media used by any supported content relationship.
- Kept queue contacts masked while exposing verified phone/email and call/email actions in authenticated review and service-request dialogs. Notification detail now exposes the actual recipient address to the authenticated administrator while the notification list stays masked.
- Applied `202612020001_notification_recipient_address.sql`, `202612030001_opportunity_cover_media.sql` and `202612030002_homepage_settings_expansion.sql` to the configured hosted Supabase project.
- Browser verification confirmed populated Homepage selections, the opportunity create/edit route with a public cover selector, DB-backed homepage copy, and real contact/call/email actions in a contact-message modal. No console errors were observed.
- `npm run typecheck`, all 70 API tests, database checks, production build, release configuration checks and 12 applicable Playwright desktop/mobile tests pass; two device-specific tests are intentionally skipped by project configuration.

## 2026-12-02 - Admin identity and homepage portrait corrections

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Replaced the missing admin logo URL in the sign-in page, persistent sidebar and hard-refresh shell with the approved logo asset already used by the public site.
- Removed the complete bottom sidebar administrator card, including its avatar, `DYO Administrator`, `Full access` and three-dot menu. The authenticated top-bar account menu remains available for sign-out.
- Added a per-image crop position for Dr. Noman Mujahid's homepage leadership portrait so the active card shows his complete seated portrait without changing the other slides.
- Browser checks confirm both admin logo instances load at their native 112 x 107 size, the sidebar profile card is absent and the Dr. Noman image uses its corrected focal point.
- `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 2026-12-02 - Public content media relationships completed

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Confirmed Rohana's approved Haider portrait and organization-data update are present in the latest `main`. The published Supabase officer record was taking precedence over the local official-source fallback but had no `portrait_media_id`, which hid the committed portrait.
- Added published Media Asset selectors and protected persistence for program/event/news/project covers, officer/mentor portraits and gallery covers. The existing public APIs already resolve those relationships and now receive the administrator-managed media IDs.
- Added a missing-portrait fallback merge on the Officials page, uploaded the approved portrait to ImageKit, registered it as a published media asset and assigned it to the current officer record. The public page now renders the ImageKit portrait at its full 864 x 1296 dimensions.
- Verified the officer editor and program editor expose published-image selectors, and verified the live Officials page loads the assigned portrait.
- `npm run typecheck`, all 68 API tests, `npm run build` and `git diff --check` pass.

## 2026-12-02 - Admin staff-facing copy cleanup

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Removed visible developer-oriented labels and explanations such as `Protected API`, `Protected internal API`, `Protected workspace`, private-storage implementation notes and similar technical copy from review queues/details, service requests, notifications, logs, delivery and editorial pages.
- Replaced them with concise staff-facing labels such as Current records, Applicant documents, Delivery records and Manage current DYO records. Authentication, contact masking, document authorization and audit behavior are unchanged.
- Removed the final `(protected)` suffix generated by the review API for identity, photo and CV document labels.
- Verified the Applications queue and `APP-26-001003` modal in the authenticated browser; no demo, simulated or protected-internal wording remains visible.
- `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 2026-12-02 - Youth and volunteer public status lookup correction

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Live acceptance testing created youth reference `YTH-26-001010` successfully, then reproduced a public status-check validation failure because the shared lookup contract accepted only `APP-` references.
- Extended the public status contract and Supabase gateway to resolve `APP-`, `YTH-` and `VOL-` references against their private source tables using the submitted phone number. Youth and volunteer results expose only the same safe public status fields and no private profile data.
- Added regression coverage for youth and volunteer references. The live youth lookup now returns `new`, and the protected Youth profiles queue/modal shows the record with masked list contact data and verified single-record contact actions.
- `npm run typecheck`, all 68 API tests, `npm run build` and `git diff --check` pass.

## 2026-12-01 - Persistent zero-flash admin navigation completed

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; not pushed

- Removed the pathname key from the shared route error boundary and replaced it with a state-only reset, so sidebar navigation no longer unmounts the complete authenticated shell.
- Added protected GET request deduplication/cache, idle and intent-based section prefetching, direct nested-route targets and React transitions. The current right-side content stays visible until the prefetched destination is ready instead of exposing a loader or blank frame.
- Added an eager/static Service Desk boot silhouette and warm document canvas for hard refreshes. Mandatory session restoration remains active, but no `Verifying administrator session` screen is displayed.
- Removed the sidebar security notice, added a persistent desktop collapse control and kept the mobile drawer behavior intact.
- Simplified the top navigation account control to an avatar-only menu; administrator title and access-level text remain available in the account/sidebar context instead of crowding the header.
- Changed review, service-request and notification row actions to centered native dialogs that keep the originating queue visible behind them and close through the X or Escape. Protected applicant detail responses now include verified phone/email only for the single-record view, with direct call/email actions; queues remain masked. Opportunity details display a stable readable `OPP-...` reference instead of exposing the UUID.
- Frame-by-frame browser checks confirm zero empty frames and zero sidebar/topbar remounts when moving between Applications, Youth profiles, Programs & events and Media. `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 2026-11-30 - Admin inner-page redesign and notification center started

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-inner-ui-polish`
**Status:** complete locally; awaiting owner review

- Expand the approved Service Desk design beyond the shell into page headers, summary cards, filters, tables, forms, detail drawers/cards, dialogs and all supporting states.
- Keep the fixed DYO identity and administrator profile areas stable while the long navigation list scrolls independently with a clear scrollbar and active-item visibility.
- Remove oversized cross-page skeleton presentations and replace the bell redirect with an accessible, data-backed notification popover plus a clear path to the full log.

### Delivered and verified

- Reworked the complete inner-page system: larger page headers, four-tone summary cards, full filter surfaces, readable tables, spacious forms, fact cards, decision side panels, notes, document lists, timelines, empty/error states, media cards and administration dialogs.
- Replaced full page-shaped skeletons with a quiet progress rail and removed the visible administrator-session verification interstitial while keeping the protected session check and server authorization active.
- Added a live notification center that opens on hover/focus, pins on click, reports totals/in-progress/attention counts, lists recent masked delivery records and links to record details or the full notification log.
- Made only the long navigation list scroll, with persistent DYO identity and administrator profile areas plus a visible themed scrollbar.
- Verified Applications, Programs & events, Media library, application detail/decision panels, notification center and a 390px detail layout in the authenticated browser. Typecheck/build and the 12-test desktop/mobile release suite pass; two device-specific skips remain intentional.
## 2026-12-01 - Tighten GFix footer logo and text spacing

**Owner:** Integration owner / AI agent
**Branch:** local working tree
**Status:** implemented locally; no commit or push
**Shared-file coordination:** `SiteFooter.css` is intentionally updated to keep the GFix descriptor close to the logo, with the logo on its left.

- Left-aligned the GFix text beside its logo and reduced the internal gap.
- `npx vite build` and `git diff --check` pass. The build retains its existing non-blocking dependency-comment and large-chunk warnings.

## 2026-12-01 - Align GFix Digital branding beside DYO logo

**Owner:** Integration owner / AI agent
**Branch:** local working tree
**Status:** implemented locally; no commit or push
**Shared-file coordination:** `SiteFooter.tsx` and `SiteFooter.css` are intentionally updated to place GFix Digital branding on the right of the DYO brand on wide screens.

- Grouped both footer brand blocks in a responsive row, with the GFix Digital link right-aligned.
- Preserved the external link's new-tab behavior.
- Targeted TypeScript checks, `npx vite build`, and `git diff --check` pass. The Vite build retains its existing non-blocking dependency-comment and large-chunk warnings.

## 2026-12-01 - Open GFix Digital link in a new tab

**Owner:** Integration owner / AI agent
**Branch:** local working tree
**Status:** implemented locally; no commit or push
**Shared-file coordination:** `SiteFooter.tsx` is intentionally updated to set the GFix Digital external link to open in a new tab.

- Added `target="_blank"` and `rel="noopener noreferrer"` to the GFix Digital footer link.
- Existing footer logo and content changes in the working tree are preserved.
- Targeted TypeScript checks, `npx vite build`, and `git diff --check` pass. `npm run typecheck` and `npm run build` stop before compiling because `@playwright/test` is missing from `node_modules`.

## 2026-12-01 - About page SVG arrow labels

**Owner:** Integration owner / AI agent
**Branch:** local working tree
**Status:** implemented locally; no commit or push

- Replaced the two static Unicode arrows on the About page text links with Lucide `ArrowRight` SVG icons using the existing `text-link--with-icon` and `ui-icon` classes.
- Preserved the existing external Jawan Markaz and internal Contributions link destinations and sidebar arrow buttons.
- Verification pending: `npm run typecheck`, `npm run build`, and `git diff --check`.

## 2026-12-01 - Header and footer logo replacement

**Owner:** Integration owner / AI agent
**Shared-file coordination:** `SiteHeader.tsx` and `SiteFooter.tsx` are intentionally affected through their shared logo asset; their markup is unchanged.

- Replaced `/assets/images/dyo-swat-logo.png` in `public/` with the supplied transparent District Youth Affairs Swat PNG so both the shared header and footer use the new mark and the old image bytes are removed.
- The new source is 349×350 PNG and fits the existing square logo boxes. The shared `.brand__logo` rule forced a white background, border and square hover shadow, so scoped overrides in `SiteHeader.css` and `SiteFooter.css` make the React header/footer logos transparent and borderless; component markup is unchanged.
- The approved `static-site/` reference copy was left untouched.

## 2026-12-01 - Available now card description toggle

**Owner:** Integration owner / AI agent
**Branch:** `feature/form-validation-documents` (uncommitted working tree)

- Added a `More`/`Less` disclosure to Available now registration cards so long API summaries are clamped to two lines by default. The button is measured against actual overflow and is hidden for short descriptions such as Youth Talent Registry.
- Used an accessible `aria-expanded`/`aria-controls` button in `HomePage.tsx` and scoped the clamp/button styling to `HomePage.css`; no shared stylesheet was changed.

## 2026-12-01 - Home hero leadership carousel

**Owner:** Integration owner / AI agent
**Branch:** `feature/form-validation-documents` (uncommitted working tree)
**Status:** implemented locally; no commit or push

### Scope and coordination

- Added a three-card leadership carousel below the approved hero copy/card row using the three supplied PNGs. The card order is name/title, photo, then temporary message; the active card starts on Dr. Noman.
- Uploaded the images server-side through ImageKit to `/dyo-swat/home/hero-leaders/` with stable filenames. The private key was never exposed to React.
- Kept `A public platform for young Swat` in its original position at the top of the hero copy after owner correction; the temporary band below the hero was removed. The carousel design and placement are unchanged.
- Scoped the new hero grid areas to `HomePage.css`; no shared stylesheet, routing, header or footer was changed.
- Auto-rotation pauses on hover/focus, arrows and dots provide manual control, and `prefers-reduced-motion` disables the timer/transitions.
- Mobile layout was simplified after owner feedback: only the active card renders, cards return to normal flow instead of the desktop side-card transform, and the arrows sit below the card with the dots.
- Mobile-only override removes the lime hover/focus background from the arrows; the outline and scale motion remain.

### Verification

- Targeted `npx tsc -b tsconfig.app.json tsconfig.node.json tsconfig.api.json tsconfig.worker.json`: pass.
- `npx vite build`: pass; the existing bundle-size advisory remains non-blocking.
- `git diff --check`: pass.
- `npm run typecheck` and `npm run build` are currently blocked before compiling application code because `@playwright/test` is listed in `tsconfig.e2e.json` but is absent from `node_modules`. No packages were installed.
- No browser, dev server, screenshots, screen recording, commit or push were performed.

## 2026-11-30 - Admin Service Desk redesign completed

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-service-desk-redesign`
**Status:** complete locally; awaiting owner approval before push

### Approved direction

- Replace the existing small-type ShadCN-style admin presentation with the client-approved Service Desk concept: dark institutional sidebar, prominent DYO identity, larger readable typography, warm light workspace, teal primary actions and restrained orange/magenta/purple status accents.
- Rework the shared admin shell and page hierarchy across Overview, review queues/details, operations, programs/events, editorial, media, settings, logs and authentication while preserving every live API, privacy rule and mutation workflow.
- Keep the public website, API contracts, database behavior, routing security and deployment configuration unchanged.

### Shared-file coordination

- This integration-owner task intentionally owns the shared admin shell and all admin-scoped styles under `src/admin/`.
- No teammate branch overlaps the current work. Nothing has been pushed or deployed.

### Delivered and verified

- Added one last-loaded admin design layer that unifies the protected shell, review queues/details, service requests, programs/events, editorial, media, settings, logs, help panel, filters, forms and responsive states without changing their APIs or workflows.
- Rebuilt Overview around live protected totals, a restrained attention panel, review queue and upcoming-date surface; removed the former small dashboard presentation while retaining skeleton, empty, error and refresh behavior.
- Restyled sign-in, recovery and session states to the same DYO Service Desk identity and improved the shell labels to Dashboard and Youth profiles.
- Verified the live authenticated Overview, Applications, Programs & events and 390px mobile navigation in the browser. `npm run typecheck`, `npm run build`, the 12-test desktop/mobile release suite and `git diff --check` pass (two device-specific tests are intentionally skipped).

## 29 November 2026 - Live acceptance test and branded email logo

**Owner:** Codex / Integration owner
**Branch:** `codex/final-content-release`

- Confirmed Resend reports `youthaffairsswat.com` as verified. Uploaded the approved DYO logo to ImageKit at `/email/dyo-swat-logo.png` and added optional server-only `EMAIL_LOGO_URL` support to the shared HTML email template.
- Created and re-read a fully populated draft program, course batch, opportunity and event through the protected admin API, then removed those temporary content records after verification. The active admin session exposes the configured display name, email and single `admin` role.
- Completed real submissions to the authorized masked Gmail inbox for application `APP-26-001003`, youth profile `YTH-26-001004`, volunteer `VOL-26-001005`, appointment `APT-26-001006`, suggestion `MSG-26-001007` and logo verification `MSG-26-001008`. A phone-only contribution enquiry `MSG-26-001009` also passed and appears in Contact messages as expected.
- Verified the application status lookup and protected admin queues. The suggestion correctly routes to Complaints & suggestions/Feedback; the volunteer and administrator profile were also confirmed through a real browser session.
- Supabase records all six emails as sent and Resend reports all six as delivered. The final logo email contains the stable ImageKit logo URL. Acceptance submission records remain temporarily available for owner review and should be removed after sign-off.
- `npm run typecheck`, all 67 API tests, `npm run build` and `git diff --check` pass.

## 29 November 2026 - Homepage programme image alignment

**Owner:** Codex / Integration owner
**Branch:** `codex/final-content-release`

- Replaced generic homepage imagery for Digital skills in practice, Youth Next Gen Digital Skill Hub, Youth Talent Registry and Career & Enterprise Support with optimized project-local editorial assets.
- Per owner direction, every new scene is male-only, including background participants. Mixed-gender generated drafts were rejected and never added to the repository.
- Generated assets contain no embedded text, logos or watermarks and are saved under `public/assets/images/programs/` at approximately 289–443 KB each.
- Verified desktop hero, registration-card cropping and the 412px mobile hero visually. `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 29 November 2026 - Final live-content parity and release URL audit

**Owner:** Codex / Integration owner
**Branch:** `codex/final-content-release` from local release-hardening commit `3e7718a`
**Status:** in progress

### Scope and coordination

- Audit the content Sana entered manually through the protected admin workspace and preserve all verified records.
- Complete missing Jawan Markaz services and correct public office/officer data only from official Directorate sources; do not invent facilities, dates or people.
- Connect published gallery, project, office/settings and homepage selections to typed public APIs so admin changes reach the website.
- Correct incomplete published media metadata and relationships without deleting source assets or applicant data.
- Run the complete release suite and final local/production URL checks. Do not deploy or publish code until the owner confirms the release target.

### Implemented and verified

- Added typed public projects, gallery albums/assets and office-settings endpoints, then connected Projects, Gallery, Contact, Jawan Markaz and homepage feeds without changing the approved visual structure.
- Added an explicit Youth service/Jawan Markaz selector to protected service management so future edits retain the correct public directory.
- Preserved Sana's opportunity, program, batch and event records. Corrected two published media records and their event/album covers; returned the empty research-workshop album to draft without deleting it.
- Synced eight official Jawan Markaz facilities, current officer Haider, documented former officer Farhad Ali Khan, three official-report projects and verified office contact details. Source: `https://kpyouthaffairs.gov.pk/facilities/jawan-marakiz/13` and the official Directorate contact/report records.
- Live gateway verification returns 8 services, 2 officers, 3 projects, 2 non-empty published galleries, 2 opportunities and 3 events.

### Release verification

- `npm run typecheck`: pass.
- `npm run test:api`: pass, 67 tests.
- `npm run build`: pass.
- Playwright desktop/mobile: 12 pass, 2 expected viewport-specific skips after installing the matching Chromium runtime.
- `npm run check:release-config`: pass; `npm run db:runtime-check`: pass, including active admin, private storage and RLS isolation.
- `git diff --check`: pass.
- Public URL audit: `youthaffairsswat.com` and its `www` host resolve to Hostinger `2.57.91.91` and currently serve the Hostinger parked-domain page. `/api/health` also returns that same HTML instead of the API health response. DNS/deployment cutover remains required after owner approval.

## 26 November 2026 - Release hardening and browser E2E foundation

**Owner:** Codex / Integration owner
**Branch:** `codex/release-e2e-hardening` from `main` commit `29ec0d4`
**Status:** complete

### Scope and coordination

- Add a production-like browser test harness for public routing, responsive navigation, modal forms, accessibility-critical interactions, admin authentication boundaries and horizontal-overflow regression checks.
- Audit release configuration and document the final deployment gates without publishing, deploying or changing production environment values.
- This branch may update `package.json`, `package-lock.json`, test configuration, release documentation and new test files. The shared-package change is coordinated here before editing.
- Do not edit Sana's homepage/content parity, opportunity content, Jawan Markaz facilities, gallery/media assignments, office details or other public editorial files while her task is active.
- Do not change approved public visuals, shared routing, `SiteHeader`, `SiteFooter`, global styles, database content or production deployment state.

### Completed

- Added Playwright Chromium projects for 1440×900 desktop and Pixel 7 mobile behavior, with failure-only screenshots, videos, traces and an ignored HTML report.
- Added browser checks for 21 stable public routes, main headings, horizontal overflow, the recoverable not-found route, registration/status modal routing, required-field focus, Escape closure/focus restoration, responsive navigation and the configured admin sign-in boundary.
- Added a release configuration audit that verifies API-before-SPA Vercel rewrites, no-cache service-worker headers, server-only environment naming and the absence of configured server secrets from browser output.
- Extended `test:release` to run type checking, 66 API/auth/email tests, migration checks, the production build, Playwright and release configuration checks in one command.
- Updated README and the release test plan with browser installation, commands, coverage and the corrected eight-migration checkpoint.

### Verification

- `npm run test:release`: pass.
- Playwright: 12 pass and 2 intentional project-specific skips across desktop/mobile projects.
- API/auth/email: 66 pass.
- Supabase foundation: 8 migrations and 40 tables pass.
- Production build: pass; the existing main-bundle size advisory remains non-blocking.
- Release configuration: 6 browser scripts inspected; pass.
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities.
- `git diff --check`: pass with line-ending notices only.

### Remaining release work

- Review and integrate Sana's content/media task, then rerun `npm run test:release` against the combined branch.
- Run the documented production-domain cross-browser/manual checks after Vercel environment configuration and only deploy after owner confirmation.

## 26 November 2026 - M2-4 integration corrections after direct main push

**Owners:** Asim Khan (original implementation), Integration owner (review and corrections)
**Branch:** `codex/review-asim-main` from direct `main` commit `ee250fd`
**Status:** complete

### Preserved work

- Retained Asim's navigation ordering, shared directory toolbars, form-card refinements, overflow fixes, route error boundary, modal scroll-lock work, clearable fields and the remaining extra UI improvements included in the direct push.
- Did not change Sana's content/media ownership areas or replace the approved public design.

### Integration corrections

- Enforced gender, tehsil, village/city, short profile and talent/work/achievements in the shared Talent Registry contract and server handler; the UI now captures achievements separately and preserves optional portfolio/social and CV fields.
- Preserved the selected published opportunity slug through the application flow and added regression coverage for dynamic opportunities and mandatory Talent Registry fields.
- Added an authenticated pending-CV discard endpoint, client cleanup after failed registrations and throttled server cleanup for private pending uploads older than 24 hours.
- Kept the branded Radix select on touch devices instead of reverting to the native unstyled control.
- Reworked protected admin document review around the native modal dialog, Escape handling, focus restoration and an in-place authenticated download flow that does not open a new tab.
- Restored application-status checking to the existing on-page modal flow.
- Rechecked hosted youth-document metadata before cleanup: the single stored document has a valid linked youth profile, so it was retained and no applicant data or storage object was deleted.

### Verification

- `npm run typecheck` passed.
- `npm run test:api` passed with 66 tests.
- `npm run db:check` passed with 8 migrations and 40 tables.
- `npm run build` passed; the existing main-bundle size advisory remains non-blocking.
- `git diff --check` passed.

## 24 November 2026 - Public form UX, Talent Registry, CV review and submission validation

**Owner:** Asim Khan / AI agent
**Branch:** `feature/form-validation-documents` (from latest `main`)
**Status:** in progress

### Scope

- Reproduce and fix opportunity application `Submission not completed — The request contains invalid or missing fields.` failures across published opportunities, with field-specific errors, retained form state, step focus and regression tests.
- Align Talent Registry required fields, optional portfolio/social link, optional private CV upload, protected document metadata and admin CV preview/download modal.
- Add editable consent controls with Agree-to-all while preserving private-by-default youth publication gates.
- Upgrade shared public dropdowns and verify three-step application, Talent Registry, volunteer, contact, Jawan Markaz and mentor form behavior on desktop and mobile.
- Required checks: `npm run typecheck`, `npm run test:api`, `npm run db:check`, `npm run build` and `git diff --check`.

### Coordination

- SiteHeader navigation order changed per user request: the Explore dropdown now immediately follows the Youth of Swat dropdown. Updated `.agent/HANDOFF.md` before editing shared header.
- Do not edit Sana's opportunity content, Jawan Markaz content, gallery albums, office information or public media assignments.
- Shared form components, public runtime contracts, public API handlers and protected document endpoints may be changed as required by this task; record any shared-file coordination here.
- No screenshots or recordings have been produced yet; evidence and request-ID/root-cause reporting remain pending.

### Progress (this session)

- Root cause for application validation: published (API-driven) opportunities reached `/apply?opportunity=<slug>` but `getApplyOpportunity` fell back to the static `youth-talent-registry` slug, so submissions either silently no-oped or targeted the wrong opportunity. ApplyForm now resolves the slug directly and no longer gates submission on a static record; field-specific validation errors are surfaced with step focus.
- API validation errors now include per-field `details` (path + message); `PublicSubmissionError` carries `fieldErrors`; all public forms render them and preserve entered values (hidden steps keep DOM state).
- `youthRegistrationSchema` now requires email, talents (≥1), and added optional CV metadata; consent step gained an "Agree to all" control.
- Added optional private CV upload for Talent Registry: `POST /api/public/youth-cv-uploads`, `youth_documents` table + migration, gateway move/cleanup, admin review documents, and an accessible preview/download modal.
- Upgraded shared public dropdowns to a Radix-based branded select (`SelectField`) with keyboard navigation and escape-to-close.
- Fixed latent empty-string `mentorId` submission in AppointmentForm.
- Checks run: `npm run typecheck`, `npm run build`, `npm run test:api` (65 pass), `npm run db:check`, `git diff --check`.
- Applied `202611240001_youth_cv_documents.sql` to the configured hosted Session Pooler target with `supabase db push`. The already-applied `202611230001_public_rate_limits.sql` was marked applied in remote migration history without replaying its schema. Verified `public.youth_documents` exists with RLS enabled and the three admin policies; remote history now ends at `202611240001`, and `db push --dry-run` reports up to date. No applicant data was changed.
- Extracted the `/opportunities` search + two-select toolbar into shared `DirectoryToolbar` and applied the same labels, 1rem controls, right-aligned chevrons and responsive grid to `/opportunities`, `/news` and `/archive`. Removed the obsolete page-specific Opportunities CSS; admin styling was not changed.
- Shared `ButtonLink` gained an `openInNewTab` option. The Youth Talent Registry step-3 "Check existing submission" link uses it so an accidental click opens status in a new tab and leaves the in-progress form/modal intact. `FormDialogProvider` already ignores `_blank` links, so no dialog-routing change was needed.
- Removed `ModalDialog` backdrop-click dismissal per client request. The explicit close button remains the pointer dismissal method; native Escape/cancel behavior is unchanged.
- Removed the remaining pale green action-bar backgrounds from public forms via `FormReadability.css` and strengthened the stepper override. Contributions page now imports the shared readability layer. Admin styling and intentional lime/status accents were left unchanged.
- Moved the action row visually inside the bordered `form-section` for the two single-section public forms (`ContributionsPage` enquiry and `ApplicationStatusForm` status check). Buttons remain descendants of `<form>`; multi-step form action footers were intentionally unchanged.
- Restyled `/contact` `ContactForm.css` so the three-step form renders as a compact bordered card matching the `/contributions` enquiry card: removed the tall rounded panel, reset the offset progress row, and kept the action row inside the same card. Step behavior and fields are unchanged.
- Shared `TextField` now shows an accessible clear (X) button for non-empty text/email/tel/url/search inputs. It clears via a native `input` event so controlled and uncontrolled parents both receive the change, then refocuses the field. File inputs and disabled/read-only fields are excluded.
- Rebuilt the `/contributions` enquiry form with the shared `FormSection`, `TextField`, `SelectField`, `TextareaField`, `CheckboxField`, `FormActions` and `FormSubmitButton` controls, matching the `/contact` form's bold readable labels, branded chevron dropdown, and clearable text inputs. Field names and submission payload are unchanged.
- Mobile fixes: removed the stepper progress `margin-left: 26%` that caused horizontal overflow; set `body { min-width: 0; overflow-x: clip; }`; forced all readable form controls (including calendar year/month selects) to 16px on small screens to stop iOS focus zoom. `useSwatLocationOptions` now catches aborted fetches explicitly so unmount/StrictMode cancellations stay silent. The `runtime.lastError` console line is browser-extension noise, not application code.
- `/opportunities` mobile overflow: the approved stylesheet's `1fr` grids use auto minimums, and the nowrap deadline status pill plus toolbar minimum widths can make the page wider than the viewport. Added high-specificity `minmax(0, 1fr)` grid tracks, `min-width: 0` on children, wrapping status labels and `html { overflow-x: clip; }` in `src/styles/index.css`. Shared global-style coordination is recorded here.
- Blank-page investigation: public list responses were cast to typed envelopes without runtime validation, and adapter helpers dereferenced fields such as `items`, `category`, `trainerNames`, `availability` and `talents` directly. A malformed or partial API response could throw during render and unmount the app. `usePublicContent` now validates the response shape before storing it, adapters coerce malformed fields to safe display values, and `App.tsx` is wrapped by a route-scoped `RouteErrorBoundary` so a future render failure shows a recoverable notice instead of a white screen. Shared routing coordination is recorded here.
- `FormDialogProvider` now closes any open form modal when `location.pathname` changes, including history entries that reuse the same location key, so the registration dialog cannot remain visually over another page.
- Extracted the `/contact` three-step card styling from `ContactForm.css` into shared `src/components/forms/FormCard.css` as `form-shell--card`. `AppointmentForm` gained an `appearance="card"` option; `/jawan-markaz` now uses it so the form under "Tell us what you need" matches the contact form card exactly, while the modal and mentor-booking instances keep the default appearance. Field names and submission payload are unchanged.
- Explore-page mobile intro clipping: `NotFoundPage.css` contained an unscoped `.inner-hero__lead { width: 730px; }`. Because component CSS is global, every Explore page hero using `PageHero`/`.inner-hero__lead` inherited the fixed 730px width and wrapped at desktop width, so mobile users saw only the first part of the sentence. Scoped the override to `.not-found-hero .inner-hero__lead` with `max-width: 730px`; all other pages now use the approved `max-width: 780px` auto-width rule. No shared stylesheet rule was changed for this fix.
- Modal background movement: the earlier `html { overflow-x: clip }` fix meant `body.modal-open { overflow: hidden }` no longer propagated to the viewport. The first fix locked the root and reserved the scrollbar width, but shaking continued when interacting with branded dropdowns because Radix Select's `react-remove-scroll` writes `position: relative`, `margin-right` and `overflow` onto `<body>` with `!important` each time a Select opens. `ModalDialog` now stores scroll position and scrollbar width, fixes the body at `top: -scrollY`, disables root smooth scrolling while open, and restores scroll position on close. A high-specificity `html.modal-open body[data-scroll-locked]` rule keeps Radix from undoing the fixed lock. Controlled focus calls use `preventScroll`, and `useScrollToMessage` now scrolls only the nearest scrollable ancestor instead of using `scrollIntoView` on the document. Shared global-style coordination is recorded here.

## 24 November 2026 - Three-step public forms and managed Swat locations

- Added a reusable responsive three-step form flow and applied it to opportunity applications, youth registration, volunteering, mentor/Jawan Markaz appointments and contact submissions. Only the active step is displayed; native required-field validation runs before advancing.
- Made opportunity application full name, phone, email, date of birth, gender, tehsil, village/city and address mandatory in both the shared runtime contract and server submission handler.
- Added a branded custom calendar picker and upgraded the shared public select styling with clearer hover, focus and open-state affordances.
- Added typed public form-option delivery from protected Website Settings. Administrators can maintain newline-separated Swat tehsils and `Tehsil | Locality` village/city entries; the public client uses a verified seven-tehsil fallback if settings are unavailable.
- Kept the two-field application-status lookup compact instead of forcing it into three steps.
- Shared form CSS and public/admin content contracts were intentionally updated by the integration owner for this cross-form request.
- Verification passed with `npm run typecheck`, all 61 API tests, `npm run build` and `git diff --check`.

## 24 November 2026 - Public content parity audit and route discovery

- Audited every public route against the protected content managers and typed public APIs.
- Confirmed live public reads for opportunities, programs/batches, events, news, officers, services, mentors and consent-approved youth profiles.
- Recorded the remaining parity scope: homepage selections/images, projects, gallery albums/assets, office/site settings and the remaining organization/youth editorial pages still render approved local content.
- Added a responsive `Explore` dropdown to the shared header so Opportunities & Training, Youth Services, Jawan Markaz, Mentors, News & Notices, Gallery, Active Youth, Youth Profiles, Contributions, Archive and Contact are no longer discoverable only through the footer.
- Preserved the two-item Youth of Swat dropdown and existing direct Home, Leaders, Projects, Events and About navigation.
- Shared-file coordination: `SiteHeader.tsx` and `SiteHeader.css` were intentionally updated by the integration owner in response to the client request.

## 24 November 2026 - Admin workspace UX completion

- Restored the richer Overview presentation with live application, youth, volunteer and published-activity totals, a seven-day submission chart and upcoming stored dates. Empty values remain zero/empty; no fabricated demo records were added.
- Removed route-change session verification. Authentication still runs on initial entry and safe background refreshes, while internal workspace navigation keeps the verified shell visible.
- Made the Help Center control open an accessible guidance panel with working links to audit and settings areas.
- Added reusable responsive skeletons to Overview, Programs/Events, Content, Media and Settings; existing review, service, notification and log skeletons remain in place and visible loading labels were replaced with neutral protected-state copy.
- Reworked Media Assets and Gallery Albums into thumbnail cards with saved-name, filename and album search, status filters, original filename fallback, edit/rename actions and current-image previews inside detail/edit screens.
- Live protected checks returned 200 for all Overview sources and confirmed 56 real image assets have valid URLs and image MIME metadata.
- Added a production-only TypeScript service worker for persistent public image caching. It serves `/assets/` and ImageKit images from Cache Storage on repeat visits, revalidates in the background with `cache: no-cache`, replaces updated responses and caps the cache at 240 entries.
- Private API routes, Supabase signed document URLs and non-ImageKit third-party images are deliberately excluded. The service worker script itself is deployed with no-cache and root-scope headers.
- Verification passed with `npm run typecheck`, all 59 API tests, `npm run build` and `git diff --check`.

## 23 November 2026 - Local full-stack Vite runtime

- Added a development-only Vite middleware that loads and mounts the existing TypeScript Express application for `/api/*` requests through Vite's server-side module loader.
- Local administrator authentication and protected workspace requests now reach the real API instead of falling through to the React HTML shell.
- Vite loads `.env.local` into the Node configuration process; normal Vite rules still prevent non-`VITE_` server secrets from being bundled into browser code.
- Replaced Overview links that incorrectly reused sidebar navigation styles with dedicated responsive management cards, preventing the collapsed and overlapping text visible near tablet widths.
- Verification passed with `npm run typecheck`, all 59 API tests and a production build.
- The production Vercel serverless entry point and routing are unchanged.

## 2026-11-23 - Release data cleanup, submission security and live E2E verification

**Owner:** Codex / Integration owner
**Branch:** `codex/admin-content-api-integration`
**Status:** release implementation merged to `main`; Vercel login and domain attachment pending

- Created and verified the first active single-role Supabase administrator. Password sign-in and authenticated profile access passed.
- Removed fabricated public/admin records and browser-generated references. Preserved verified DYO/Facebook content, published the official Youth Talent Registry opportunity and retained 56 ImageKit assets as unpublished editorial drafts.
- Connected public registration, volunteer, contact, appointment, application and status flows to runtime-validated APIs.
- Added short-lived signed uploads for required identity/photo and optional certificate files. Files stay in private Supabase Storage, are verified for stored size/type, moved under the accepted application ID and exposed to admins only through expiring authorized links.
- Applied the seventh hosted migration with a private hashed-IP counter and security-definer rate-limit function. Every public submission/status/upload route now fails closed and returns `429` plus `Retry-After` when limited.
- A disposable real E2E flow passed: signed upload, storage write, application receipt, status lookup, protected metadata, Resend provider acceptance and delivery logging. The application, files, delivery log and rate counters were removed afterward.
- Verified changes were committed, merged and pushed to `origin/main` at merge commit `79ecc63`. Vercel deployment could not be started because this workstation has no linked Vercel project or authenticated Vercel session; `youthaffairsswat.com` currently resolves to a Hostinger parked page.

## 2026-11-22 - A1-3 integration-owner takeover

**Owner:** Integration owner / AI agent
**Branch:** `codex/admin-content-api-integration` from merge commit `342dabd`
**Status:** code complete locally; hosted runtime and deployment require separate user confirmation

- The user reassigned Sana's remaining A1-3 live content/media/settings integration to the integration owner. No Sana feature branch or pull request existed at takeover time.
- Scope remains limited to the delivery/editorial React modules, dedicated protected admin-content API/contracts/data modules, the minimal API router mount and required documentation/tests.
- Asim's authentication work is already merged in PR #7 and must not be modified. Public-site design remains out of scope.
- After implementation, complete the final verification pass. Do not deploy or change deployment configuration until the user explicitly confirms deployment.

### Implemented

- Added shared runtime contracts plus protected `/api/internal/content/*` list/save and ImageKit authentication routes. The minimal router mount is in `api/index.ts` and reuses the active-admin middleware.
- Replaced delivery/editorial in-memory adapters with authenticated API clients while preserving the approved UI. Added ImageKit file selection, progress, retry, metadata handling and archive confirmation.
- Added typed Supabase mappings for all A1-3 collections, safe audit writes, slug/date/publication/media validation and gallery-media assignments.
- Corrected the hosted readiness script to use real limited reads rather than unreliable HEAD-only table checks.

### Verification and remaining gates

- `npm run typecheck`: pass
- `npm run build`: pass
- `npm run test:api`: pass (51 tests)
- `npm run db:check`: pass (6 migrations, 39 tables)
- `git diff --check`: pass
- ImageKit signature runtime check: pass; no private key in the response
- Hosted Supabase normal reads: blocked with `PGRST205`; migrations are not present in the hosted schema cache
- First active administrator and authenticated browser smoke test: pending
- No deployment, hosted migration, administrator creation or production mutation was performed

## 2026-11-22 - A2-4 secure admin authentication completed

**Owner:** Asim Khan / AI agent
**Branch:** `feature/admin-auth-session` (created from the latest `main`)
**Status:** reviewed and corrected; approved for merge in PR #7; live administrator checkpoint pending

### Scope and coordination

- Added Supabase password sign-in with visibility control, generic password-recovery requests, sign-out, session restoration/refresh and accessible expired/offline/retry/concealed-not-found screens under `src/admin/auth/`.
- The route guard verifies `/api/internal/session` before rendering the operations workspace and only redirects back inside the configured admin base path. Server-side bearer and active-admin checks remain the security boundary; the hidden path is navigation only.
- Improved `src/lib/adminSession.ts`, added an optional verified token to `src/lib/adminApiClient.ts` and added a runtime session DTO in `shared/adminApi.ts`.
- The only shared routing change is one guarded `src/App.tsx` route mounted when `VITE_ADMIN_BASE_PATH` is configured; `AdminPreviewPage` gained only an account-menu sign-out action. Sana's delivery/editorial components, content API modules, shared header/footer and global styles were not changed.
- No public registration, no additional roles, no tokens in URLs/logs/local error text and no production credentials or invitations were used.
- Review corrected the Supabase expiry timestamp from seconds to epoch milliseconds so valid sessions are not refreshed on every route check. Unrelated public 404-page and approved static-prototype styling edits were removed from the PR.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `npm run test:api`: pass (45 tests, including new auth/session/route-policy coverage)
- `npm run db:check`: pass
- `git diff --check`: pass

### Remaining checkpoint

- The integration owner must control the first administrator invitation, create the matching active `admin_profiles` row and complete the live authenticated session smoke test. No real user was created and no production credential was used.

## 2026-11-21 - Next team assignments prepared

**Owners:** Sana Abdus Salam and Asim Khan
**Deadline:** end of day 25 November 2026 (Pakistan time)
**Status:** available; branches must start from the latest `main`

### Assignment boundaries

- Sana owns A1-3: authenticated content/delivery/editorial CRUD plus server-signed ImageKit media management in dedicated admin-content modules.
- Asim owns A2-4: Supabase admin sign-in, session restoration/refresh, recovery/logout UX and protected-route activation.
- Sana must not modify Asim's auth components; Asim must not modify Sana's delivery/editorial components or content API modules.
- Shared router mounting or `src/App.tsx` changes must stay minimal, be recorded here and be synchronized with `origin/main` before either PR is submitted.

## 2026-11-21 - B0-2E hosted Supabase runtime verification

**Owner:** Codex / Integration owner
**Branch:** `codex/supabase-runtime-auth`
**Status:** complete; hosted checks pass and integration is authorized

### Scope

- Add a repeatable read-only runtime check for hosted schema availability, service-side Auth access, active administrator readiness, public/anonymous RLS behavior and the private applicant-document bucket.
- Run a migration dry-run before any hosted schema change and never print connection strings, keys or record data.
- Keep all work outside Sana Abdus Salam's admin Content, Media and Settings scope and outside Asim Khan's future operations-integration scope.

### Coordination

- The direct Postgres hostname is not reachable from this IPv4-only environment. Do not guess a shared-pooler cluster hostname; use the exact Session Pooler URL from the Supabase Connect panel if migrations must be applied.
- Integration was authorized on 21 November 2026 after the three team pull requests were merged.

### Completed

- Added a repeatable hosted runtime checker that reports only readiness and counts; it never prints keys, URLs or record contents.
- Verified the hosted schema tables used by content, submissions, service requests and audit logging through the server client.
- Verified server-side access to the Supabase Auth administration API.
- Verified anonymous clients can see no private application rows while published-content policies remain queryable.
- Added an idempotent storage bootstrap command and created the missing private `application-documents` bucket with a 10 MB limit and PDF/JPEG/PNG allowlist.
- Confirmed the hosted runtime checker passes after the storage repair. No application, youth or contact records were created.
- Installed the Supabase CLI only in a task-specific cache on D: because C: has insufficient free space. A migration dry-run made no database changes and confirmed the direct Postgres hostname is unreachable from this IPv4-only environment.

### Verification

- `node --env-file-if-exists=.env.local scripts/check-supabase-runtime.mjs`: pass, with active administrator correctly reported as pending
- `node --env-file-if-exists=.env.local scripts/ensure-supabase-storage.mjs`: pass and idempotent
- Hosted schema, Auth admin API, private Storage and anonymous RLS checks: pass

### Remaining checkpoint

- Obtain the intended administrator email, send the invite only after explicit confirmation, create the matching active `admin_profiles` row through a controlled server-side operation and verify the live protected session endpoint.
- Copy the exact Session Pooler URL from the Supabase Connect panel before running remote CLI lint or future migration pushes; do not infer the pooler cluster hostname from the region.

## 2026-11-21 - A2-3 review and operations API integration

**Owner:** Asim Khan / AI agent
**Branch/PR:** `branch1` / PR #3
**Status:** complete; reviewed and merged in PR #3

### Completed

- Added protected internal API routes for application, youth, volunteer, mentor appointment, facility request, contact message, complaint/suggestion, partnership, notification, status-history and audit-log data.
- Added authenticated server data/audit helpers with active-admin enforcement, Zod-validated requests, paginated filtered queries, safe DTO mapping, audit/status-history writes and normalized request-ID errors.
- Added a browser internal API client that sends the active Supabase access token and handles expired sessions, network failures, permission denials and safe error messages.
- Replaced review and operations demo adapters with API-backed adapters while preserving the approved screens, domain interfaces, loading/empty/success/error states and confirmation flows.
- Added server- and client-side publication consent checks, metadata-only document handling with short-lived authorized links, and masked notification recipients.
- Corrected live-data lookups to resolve opportunity, mentor and notification-template labels from their foreign keys instead of record IDs; missing notification and document records now produce safe not-found responses.
- Added isolated admin API tests and verified `npm run typecheck`, `npm run build`, `npm run test:api`, `npm run db:check` and `git diff --check`.
- Integration review updated the Supabase foundation checker so self-contained migrations must prove RLS, forced RLS and revoked anonymous/authenticated defaults.

### Coordination and limitations

- No changes were made to Sana's Content, Media, Programs, Events or Settings pages, shared routing, `SiteHeader`, `SiteFooter`, global admin layout, public pages, `static-site/` or the Vercel rewrite.
- No secrets, service-role keys or private ImageKit credentials were added to browser code or environment examples.
- Hosted schema, Auth administration, private storage and anonymous RLS checks pass; the first active administrator, authenticated session smoke test and live Resend delivery remain pending.
- The integration owner must control the first administrator invitation/profile and complete the authenticated smoke test before production activation.
## 2026-11-21 - A1-2 editorial, media and settings review

**Owners:** Sana Abdus Salam (implementation), Integration owner (review cleanup)
**Branch/PR:** `feature/admin-media-settings` / PR #2
**Status:** complete; reviewed and merged in PR #2

### Completed

- Added typed demo management routes for news, projects, officers, services, mentors, media assets, galleries and site settings.
- Added publication readiness validation, album assignment, homepage selections, office details, urgent banner, social links and SEO settings.
- Kept ImageKit uploads server-signing-ready without exposing a private key, and kept all changes inside the development-only admin workspace.
- Consolidated the duplicated handoff notes and cleaned repository diff formatting during integration review.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `npm run test:api`: pass (25 tests)
- `git diff --check`: pass

## 2026-11-21 - A1-1 content and delivery management review

**Owners:** Sana Abdus Salam (implementation), Integration owner (review cleanup)
**Branch/PR:** `feature/admin-content-delivery` / PR #1
**Status:** complete; reviewed and merged in PR #1

### Completed

- Added typed demo management routes for opportunities, programs, batches and events with list, create, detail and edit states.
- Added responsive search, filters, publication state, validation and session-only save feedback without changing the approved public website.
- Cleaned shared admin routing imports and repository diff formatting during integration review.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `npm run test:api`: pass (25 tests)
- `git diff --check`: pass
## 2026-11-19 - Secured GitHub repository migration

**Owner:** Integration owner
**Repository:** `webbyadnan/DYO-SWAT-PROJECT`
**Status:** complete

### Completed

- Created the new repository as private under the secured `webbyadnan` account and set `main` as its default branch.
- Migrated the complete Git commit history plus every branch available in the emergency mirror and four additional local review branches; the new repository contains 16 branches and no tags existed to migrate.
- Renamed the compromised local remote to `compromised-origin`, kept its fetch URL for recovery comparison and disabled its push URL.
- Configured the secured repository as `origin` and moved local branch tracking to it without force-pushing or overwriting the newer `branch1` history.
- Updated setup documentation to use the secured clone URL.

### Teammate rule

- Teammates must preserve uncommitted work before changing remotes, add the secured repository as `origin`, fetch it, rebase or merge their task branch with `origin/main`, and open future pull requests only against `webbyadnan/DYO-SWAT-PROJECT`.
- The old `gfixdigital` repository must not receive new pushes, pull requests, credentials or deployment connections.

## 2026-11-18 — A2-2 integration review and approval

**Owners:** Asim Khan (implementation), Integration owner (review and fixes)
**Branch/PR:** `branch1` / PR #7
**Status:** complete and approved for merge




### Review result

- Service-request queues, notification delivery records, status history and audit logs meet the A2-2 scope.
- Corrected demo email and notification-recipient masking so the UI's privacy claims match every displayed record.
- Aligned audit samples with the single-admin-role architecture; denied unauthenticated access remains clearly distinguished without introducing another role.
- Connected the header notification bell to the notification records page.
- Hid the closed mobile navigation drawer from assistive technology while retaining its smooth transition and keyboard-accessible open state.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `npm run test:api`: pass (25 tests)
- `git diff --check`: pass
- Desktop rendered review: request queue/detail, notification records and audit log pass.
- Mobile rendered review at 390×844: responsive layout and closed-drawer accessibility pass.
- Archive confirmation: Escape closes the dialog and restores focus to the triggering action.

## 2026-11-17 — A2-2 service requests and operations log

**Owner:** Asim Khan
**Branch:** `branch1`
**Status:** complete; reviewed and approved in PR #7

### Completion summary

Task A2-2 is implemented on `branch1`. It adds five typed service request queues and detail views — mentor appointments, Jawan Markaz/facility requests, contact messages, complaints/suggestions and partnership requests — with debounced search, status/response/type/assignee/date filters, an archived-records toggle, and assignment, internal note, response-state, workflow-status and archive actions. All mutations are clearly labelled in-memory simulations with loading, busy, success, empty, permission-denied, failure and retry states; errors carry demo request IDs. Notification delivery records show masked recipients, channel, delivery state, failure code/reason, attempts and attempt history, and retries require confirmation before queueing a simulated attempt. Reusable status-history and audit-log views support search, entity/actor/outcome/date filters and expandable safe detail. Audit interfaces intentionally have no payload, token, key, password or raw-request fields; masked network addresses and field-level changes are the only extra detail. The adapter appends safe audit and history entries when operations actions, assignments, notes, response states and retries are applied.

Admin section configs and navigation were extended in `src/admin/AdminSectionPage.tsx` and `src/admin/AdminPreviewPage.tsx`, with a small sidebar scroll adjustment in `src/admin/AdminPreviewPage.css` for the longer navigation. `src/App.tsx`, public pages, `static-site/`, `SiteHeader`, `SiteFooter` and global styles are unchanged. Live delivery APIs remain blocked by B0-2, so the typed demo adapter stays in place until integration.

### Scope

- New typed module under `src/admin/operations/`:
  - `operationsTypes.ts` — domain contracts, per-queue config, action guards, notification/log models and formatters.
  - `operationsData.ts` — 15 synthetic masked requests, six delivery records, ten status-history entries and eight audit entries.
  - `operationsAdapter.ts` — replaceable adapter with scenario controls, list/get queries, simulated mutations and safe log appends.
  - `OperationsParts.tsx` — status/response/delivery badges, state panels, skeleton, notices and shared confirmation dialog.
  - `OperationQueuePage.tsx` and `OperationDetailPage.tsx` — request queues and detail screens.
  - `NotificationsPage.tsx` and `NotificationDetailPage.tsx` — delivery log with confirmation-based retries.
  - `LogsPage.tsx` — reusable status-history and audit-log views.
  - `OperationsPages.css` — scoped styling for the new controls.
- Updated: `.agent/TASKS.md`, this handoff log, `README.md` and `.agent/PROJECT_CONTEXT.md`.
- Verification: `npm run typecheck`, `npm run build` and `git diff --check` pass.

## 2026-11-17 ΓÇö A2-1 submission review workflows

**Owner:** Asim Khan / AI agent
**Branch:** `branch1`
**Status:** complete; committed as `d1094c4`, merge `69b4d24`; approved for merge in PR #6 after integration fixes

### Completion summary

Task A2-1 is implemented on `branch1` in PR #6. It adds typed demo queues and detail views for opportunity applications, youth talent registry profiles and volunteer registrations. Queues support debounced search plus status, type and submission-date filters, with loading, empty, permission-denied and error states. Detail views separate applicant information, kind-specific context, eligibility answers, consent, protected-document indicators, internal notes and status history. Status actions cover under review, request information, shortlist, approve, reject and archive, plus youth publish/unpublish with destructive-action confirmation. Youth profiles remain private by default and publication is blocked in both UI and adapter until consent is recorded and the private profile is approved. Integration review added a guardian-consent guard for minors in the UI and adapter. Sensitive documents are protected metadata only with no public ImageKit URLs, and every write is a clearly labelled in-memory simulation. A Volunteers section and navigation item and base-path-aware admin links were added without changing shared routing, global styles or `static-site/`. Typecheck, build, diff and responsive browser checks pass.

### Scope

- New typed review module under `src/admin/reviews/`:
  - `reviewTypes.ts` ΓÇö per-kind status catalogs, action definitions, availability/consent guards and formatters.
  - `reviewData.ts` ΓÇö 19 synthetic, masked records across applications, youth profiles and volunteer registrations.
  - `reviewAdapter.ts` ΓÇö replaceable typed adapter with normal/empty/permission-denied/error scenarios, list/get queries and simulated status, note and consent mutations.
  - `ReviewParts.tsx` ΓÇö status/consent/document badges, state panels, skeleton and confirm dialog built on the shared `ModalDialog`.
  - `ReviewQueuePage.tsx` and `ReviewDetailPage.tsx` ΓÇö queue and detail screens.
  - `ReviewPages.css` ΓÇö styles scoped under `.ops-review`.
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
- `git diff --check`: pass.
- Integration review covered desktop and 390px mobile layouts with no browser console warnings or errors.
- PR #6 targets `main`; no `static-site/` or shared global-style changes remain in its scope.

---

## 2026-11-17 ΓÇö B0-2C public React content integration started

**Owner:** Codex / Integration owner

**Branch:** `codex/public-content-react`

**Status:** in review; based on `codex/public-content-api`

### Scope

- Connect only public React content pages to the typed public read APIs.
- Preserve approved demo data as a fallback while default-off APIs and migrations are awaiting live verification.
- Add explicit loading, empty and recoverable error states without redesigning approved pages.

### Coordination

- Do not edit `src/admin/`; admin API integration is deferred until teammate admin pages are complete and reviewed.
- Do not edit shared routing, `SiteHeader`, `SiteFooter` or global styles.
- A later admin API integration task will be handled by the integration owner or explicitly assigned to the responsible teammate.

### Completed

- Added an abort-safe public fetch hook that keeps approved prototype data available when default-off APIs are unavailable.
- Added typed DTO-to-view adapters for opportunities, programs/batches, events, news, officers, services, mentors/availability and consent-approved youth profiles.
- Connected the public opportunities/detail, program detail, events/detail, news, officials, services, Jawan Markaz, mentors and youth profiles pages.
- Added reusable loading/fallback feedback and explicit empty states without changing the approved design system.
- Added verified-mentor labeling and optional officer portrait/contact rendering for live records.
- Did not edit `src/admin/`, shared routing, header, footer or global styles.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Desktop browser review: pass across 11 connected routes
- Mobile 375px overflow review: pass across 11 connected routes
- Browser console errors: none

### Remaining work

- Apply/verify the database migrations and enable `PUBLIC_CONTENT_ENABLED` in a safe environment to test real records.
- Connect public submission forms in the separate `codex/public-form-react` task.
- Keep admin API integration deferred until the teammate admin pages are complete and reviewed.

---

## 2026-11-17 ΓÇö B0-2B public content APIs started

**Owner:** Codex / Integration owner

**Branch:** `codex/public-content-api`

**Status:** in review; based on `codex/public-submission-api`

### Scope

- Add paginated public reads for published opportunities, programs, events, news, officers, services, mentors and approved youth profiles.
- Add safe slug-based detail reads for content used by existing React detail pages.
- Return approved media metadata without exposing ImageKit identifiers, unpublished records or admin-only columns.

### Coordination

- This branch owns public API contracts, server gateways, tests and related backend documentation.
- It does not connect or modify the React pages yet and does not edit teammate admin UI or shared layout files.

### Completed

- Added paginated, searchable typed reads for all eight assigned public content groups.
- Added slug detail reads for opportunities, programs/batches, events and news.
- Added public media mapping, mentor availability and consent-gated youth talent data without private fields.
- Used a publishable-key Supabase client so RLS remains active; the privileged secret client is not used for reads.
- Kept the full public content router behind default-off `PUBLIC_CONTENT_ENABLED`.
- Added seven route/contract tests; the complete isolated API suite now contains 25 passing tests.

### Verification

- `npm run typecheck`: pass
- `npm run test:api`: pass (25 tests)
- Live Supabase reads: deferred until the existing Docker/Supabase runtime checkpoint

### Remaining work

- Apply and verify migrations, then enable the read router in a safe development environment.
- Replace React demo data with query adapters only after the dependent API/database branches are integrated.

---

## 2026-11-17 ΓÇö B0-2A public submission APIs started

**Owner:** Codex / Integration owner

**Branch:** `codex/public-submission-api`

**Status:** in review; based on `codex/api-auth-foundation`

### Scope

- Add validated public endpoints for applications, youth registry entries, volunteers, appointments and contact messages.
- Add privacy-preserving application status lookup by reference number plus normalized phone number.
- Keep database access behind typed injectable gateways so API behavior is testable without live credentials.

### Coordination

- This branch owns `api/`, shared submission contracts and related backend documentation.
- It does not edit public React forms, admin UI, shared routing, layout components or global styles.
- Private document uploads and notification delivery remain separate follow-up phases.

### Completed

- Added strict shared contracts and normalized phone handling for all six public workflows.
- Added injectable server-only Supabase submission gateway and non-cacheable Express routes.
- Kept every public submission route behind the server-only, default-off `PUBLIC_SUBMISSIONS_ENABLED` release switch.
- Enforced published/open opportunity windows and privacy-safe status lookup.
- Added database duplicate guards for active applications, youth profiles and volunteer registrations.
- Added ten public API tests; the complete isolated API suite now contains 18 passing tests.

### Verification

- `npm run typecheck`: pass
- `npm run test:api`: pass (18 tests)
- `npm run db:check`: pass (5 migrations, 37 tables)
- Live Supabase writes: deferred until the existing Docker/Supabase runtime checkpoint

### Remaining work

- Connect the reviewed React forms only after this branch and its prerequisite branches are integrated.
- Add controlled private-document uploads, distributed rate limiting/spam protection and Resend delivery before production launch.

---

## 2026-11-17 ΓÇö B0-2 API/auth foundation started

**Owner:** Codex / Integration owner

**Branch:** `codex/api-auth-foundation`

**Status:** in progress; based on `codex/supabase-foundation`

### Scope

- Add a server-only typed Supabase client, bearer-session validation and active-admin authorization middleware.
- Add normalized API errors, Zod validation helpers, pagination parsing and audit-log utilities.
- Establish separate public and protected internal routers without changing the admin UI or public pages.

### Coordination

- This branch owns `api/`, shared API contracts and related documentation.
- It does not edit `src/admin/`, `src/App.tsx`, public pages or global styles.
- After B0-1 is validated and merged, this branch must be updated from `origin/main` before review.

### Completed in the first increment

- Added a typed, lazily initialized server-only Supabase client with session persistence, refresh and URL detection disabled.
- Added bearer-token verification through Supabase Auth `getUser(token)` followed by an active `admin_profiles` database check.
- Added a protected, non-cacheable `GET /api/internal/session` endpoint; missing, invalid, inactive and non-admin sessions share the same not-found response.
- Extracted normalized HTTP/Zod error handling, request validation/pagination helpers and a typed audit-log writer.
- Documented the API authorization boundary and server-only environment contract in `api/README.md`.
- Refactored authorization and audit writes behind typed injectable gateways and added eight Node HTTP/unit tests without introducing another test dependency.

### Verification

- `npm run typecheck`: pass
- `npm run test:api`: pass (8 tests)
- `npm run db:check`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Runtime auth verification: pending B0-1 migration execution and an invited test administrator

### Deferred runtime checkpoint

- After Docker/Supabase tooling is installed: run `supabase db reset` and `supabase db lint`, invite the first administrator, create the controlled active `admin_profiles` record, and test protected-session behavior for missing, invalid, inactive and active-admin access.
- Production admin routing remains disabled until this checkpoint passes.

---

## 2026-11-17 ΓÇö B0-1 Supabase foundation started

**Owner:** Codex / Integration owner

**Branch:** `codex/supabase-foundation`

**Status:** in progress

### Scope

- Add reproducible Supabase migrations for the approved content, submission, media, settings, notification and audit modules.
- Add explicit grants, RLS policies, private document storage rules and the single active-admin authorization helper.
- Add shared TypeScript database/domain contracts plus a safe development seed strategy.

### Coordination

- This branch owns `supabase/`, backend/domain contracts and related documentation.
- It will not edit `src/admin/`, public page components, shared routing or global styles while Sana and Asim complete their assigned admin UI tasks.

### Blockers

- Local Supabase execution is not available on this machine because the Supabase CLI, PostgreSQL client and Docker are not installed. The migrations have structural checks but still require a clean `supabase db reset` and `supabase db lint` before completion or remote application.
- Live project application and admin invitation will be handled only after the migration is reviewed and credentials are rotated/confirmed.

### Completed in the first increment

- Added four ordered migrations covering 37 tables, shared enums/reference helpers, indexes and updated-at triggers.
- Added explicit grants and RLS: published content is publicly readable; all management operations require an authenticated active administrator.
- Added a consent-gated public youth projection and a private `application-documents` Storage bucket.
- Added intentionally unpublished seed records without real people, shared Zod/TypeScript domain contracts and split server environment validation.
- Added `npm run db:check` to verify migration transactions, RLS coverage, required security markers and obvious credential/direct-anonymous-insert mistakes.

### Verification

- `npm run db:check`: pass (4 migrations, 37 tables)
- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass

---

## 2026-11-16 ΓÇö Admin foundation coordination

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
- Expanded all four member briefs with implementation scope, acceptance criteria and mandatory update-from-main/PR submission instructions. Member PRs must target `main` and are merged only after integration review. Members record their branch and completion note before opening a PR; the integration owner records the PR URL later so members do not need a URL-only follow-up commit.

### Shared-file coordination

- This integration-owner task will update `src/App.tsx`, `package.json`, `vercel.json`, environment documentation and backend/admin planning documents.
- The public `SiteHeader`, `SiteFooter`, approved prototype and global public design are outside this task.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Production bundle search: operations preview route and content absent
- Dashboard visual check: pass at 1440├ù900 and the default 615px-wide preview
- Revised Radix/ShadCN-style concept visually checked at 1440├ù900 and the default narrow preview; rich metric cards, charts, deadlines and responsive table render correctly.
- Mobile drawer: opens, closes with Escape and presents all navigation labels
- Horizontal overflow: none at desktop or narrow preview widths
- Browser console warnings/errors: none
- Routed Applications page: direct-route and narrow responsive visual check pass

### Remaining work

- Supabase migrations, RLS, active-admin table/claim and invitation flow under B0-1/B0-2.
- Production route activation only after server-side authorization and security checks are complete.

---

## 2026-11-16 ΓÇö Backend and admin architecture plan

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

## 2026-11-16 ΓÇö Integrated React regression and deployment transition

**Owner:** Codex

**Branch:** `codex/react-regression-deploy`

**Status:** complete

### Completed

- Audited all 26 public routes at 1440├ù900 and 390├ù844 with no broken images, migration placeholders or horizontal overflow.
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

## 2026-11-16 ΓÇö Public React route review fixes and integration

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

## 2026-11-16 ΓÇö Youth registration, apply, volunteer and status forms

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

## 2026-11-15 ΓÇö M2-2 review fix and integration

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

## 2026-11-15 ΓÇö Home page SVG arrows and CTA sizing

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Replaced the hero "Check current registrations" text arrow with a Lucide `ArrowRight` icon (`text-link--with-icon`), with `align-items: center`, a hover nudge and the underline kept on the label only.
- Replaced the registration card footer `ΓåÆ` with a Lucide icon and enlarged the CTA (min-width 115px, min-height 50px, padding 0.9rem 1rem, font 0.8rem).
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

## 2026-11-15 ΓÇö SVG arrow in the announcement banner link

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Replaced the literal `ΓåÆ` character in the "View current openings" banner link with a Lucide `ArrowRight` icon (`aria-hidden`), matching the other icon buttons on the site.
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

## 2026-11-15 ΓÇö Contact form submit button inside the card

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

## 2026-11-15 ΓÇö Contact link in primary navigation

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Added a `Contact` link to the shared header primary navigation, pointing at the existing `/contact` route, using the `MessageSquareText` Lucide icon already used for the footer contact form entry. It renders last, after About.
- Added the next mobile menu stagger delay (`nth-of-type(6)`, 250ms) so the new link still cascades in.
- Added a scoped 761ΓÇô900px rule that drops the decorative nav-link icons (the dropdown chevron stays) so all six labels fit on one header row at the narrowest desktop width.
- No route, footer content or global-style changes were made.

### Shared-file coordination

- `src/components/layout/SiteHeader.tsx` and `src/components/layout/SiteHeader.css` are shared header files. The approved static prototype's nav has no Contact link, so this addition is a user-requested change to the shared header rather than a parity fix.

### Verification

- `npm run typecheck`: pass
- `npm run build`: pass
- `git diff --check`: pass
- Browser checks at 761ΓÇô1120px remain outstanding because the current instruction forbids opening a browser.

---

## 2026-11-15 ΓÇö Footer contact and office icons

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

## 2026-11-15 ΓÇö Footer column order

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

## 2026-11-15 ΓÇö Desktop active nav hover contrast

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

## 2026-11-15 ΓÇö M2-2 Services, Jawan Markaz, mentors and contact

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

## 2026-11-15 ΓÇö Mobile nav parity for the ΓÇ£Youth of SwatΓÇ¥ dropdown

**Owner:** AI agent
**Branch:** `branch1`
**Status:** complete, uncommitted

### Completed

- Fixed the mobile-only issue where the ΓÇ£Youth of SwatΓÇ¥ summary looked active instead of matching the other nav links.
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

## 2026-11-14 ΓÇö M2-1 review and integration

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

## 2026-11-14 ΓÇö M2-1 Opportunities, opportunity detail and program detail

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
- Follow-up feedback: opportunity age ranges now read ΓÇ£15 to 29ΓÇ¥ and ΓÇ£18 to 29ΓÇ¥ instead of using a dash.
- At client request, the shared service-bar label and homepage registration card now also read ΓÇ£15 to 29ΓÇ¥. `SiteLayout.tsx` is a shared layout file, so this small copy change is recorded here.
- Follow-up feedback: opportunity card actions now use `1rem` text, and card body, facts, labels and status text were enlarged with improved line-height and contrast in a scoped `OpportunityCard.css`.
- Follow-up feedback: program cards now use larger readable text, the ΓÇ£Program detailsΓÇ¥ link is `1rem` and uses a Lucide `ArrowRight` SVG in a scoped `ProgramCard.css`.
- At client request, the ΓÇ£Youth of SwatΓÇ¥ nav dropdown now opens on hover on devices that support hover, while click and keyboard keep the native toggle. Escape also closes it and returns focus to the summary. `SiteHeader.tsx` is a shared layout file, so this change is recorded here.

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

## 2026-11-14 ΓÇö TypeScript foundation correction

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

## 2026-11-14 ΓÇö React foundation and collaboration setup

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

## 2026-12-11 — Deployment route, talent form and release-data cleanup

**Owner:** Integration owner / Codex

**Branch/commit:** `main` working tree / uncommitted
**Status:** complete; owner authorized push to `main`

### Completed

- Fixed administrator navigation at `/dyo-admin` without a Vercel browser environment variable.
- Added Step 2 talent-profile validation, compact category selection, character feedback, portfolio URL normalization and consistent form-step positioning.
- Pointed homepage activity actions to the upcoming and recent event sections and renamed logo files for reliable case-sensitive deployment.
- Applied the shared bold display-heading treatment to current and former office-holder names.
- Removed test applications, youth profiles, volunteer registrations, appointments and contact messages plus their related private documents and metadata.
- Preserved all 641 YNDSEDP `program_applications` rows unchanged.

### Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- Focused Playwright release checks: 6 passed across desktop and mobile.
- `git diff --check`: passed (Git reports only its existing line-ending notice).
- Live read-only count check: public test-submission tables are empty and `program_applications` remains at 641.

### Remaining work

- Complete the production deployment and smoke test after GitHub/Vercel finishes building this release.

### Blockers or decisions needed

- None.

---

## 2026-12-11 — Image cache and managed-content first-paint repair

**Owner:** Integration owner / Codex

**Branch/commit:** `main` working tree

**Status:** complete; owner authorized push to `main`

### Completed

- Fixed every initial-shell reference to the renamed DYO logo, including favicon, Apple icon and administrator preboot markup.
- Upgraded the production image worker to cache v2 with network-first delivery, MIME validation and offline-only cache fallback.
- Added eager loading for the public/onboarding/admin logo, homepage registration images and the active leadership portrait.
- Prevented homepage and officer database fallbacks from flashing before the current API response by showing stable loading placeholders.
- Made the current officer's database-backed name the primary card heading, with “Currently serving” retained only as its status label.
- Added browser coverage for first and repeat visits, public/admin images and delayed database-backed content.

### Verification

- `npm run typecheck`: passed through the production build.
- `npm run build`: passed.
- Full public desktop/mobile browser suite: 20 passed, 2 intentional device-specific skips.
- Release configuration check: passed.

### Remaining work

- Confirm the new worker activates on the deployed domain after the release reaches production.

### Blockers or decisions needed

- None.

---

## 2026-12-11 — Public mobile review improvements

**Owner:** Integration owner / Codex
**Branch/commit:** `main` working tree
**Status:** complete; authorized for push to `main`

### Completed

- Coordinated the homepage skeleton with critical image decoding so leadership portraits do not appear blank during fast phone scrolling.
- Improved Haider Ali's mobile crop, the service ticker layout and the long YNDSEDP registration title.
- Fixed first-tap expansion for both mobile navigation dropdowns.
- Replaced the opportunities directory's large filter area with an accessible modal and removed the requested space-heavy hero cards.
- Added a safe recent-reference list for applications, talent profiles and volunteer registrations; status lookup still requires the submitting phone number.
- Added application-status access within the YNDSEDP application view and updated the live website announcement.

### Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- Mobile public browser suite: navigation, forms, routes, managed-content loading and admin entry checks passed; the activity-label assertion was corrected from the old wording before the final rerun.
- `git diff --check`: passed.

### Remaining work

- Confirm the updated crop and compact hero treatment on the user's physical phone after deployment.

### Blockers or decisions needed

- None.

---

## 2026-12-12 — Sticky public navigation and route skeletons

**Owner:** Integration owner / Codex
**Branch/commit:** `main` working tree
**Status:** complete locally

### Completed

- Added a persistent glass-blur public header and verified its top position after phone scrolling.
- Converted the Youth of Swat and Explore dropdowns to controlled state; both reveal their links on the first phone tap.
- Improved phone leadership portrait framing and redesigned the service-category strip.
- Lazy-loaded every public route behind one shared skeleton, reducing the initial public JavaScript bundle while keeping layout chrome stable.
- Compacted the mobile footer into two-column link groups.
- Added browser coverage for both first-tap dropdowns and the sticky glass header.

### Verification

- `npm run typecheck`: passed.
- `npm run build`: passed.
- Mobile public browser suite: 11 passed, 1 intentional desktop-only skip.
- Desktop public browser suite: 10 passed, 1 intentional mobile-only skip.
- Manual phone viewport: header top remained `0`, computed position was `sticky`, blur was active and both dropdown link groups were visible after one tap.

### Remaining work

- Confirm the deployed appearance on the user's physical phone after the release is pushed and built.

### Blockers or decisions needed

- None.

---

## 2026-12-12 — Vercel build repair after content-delete merge

**Owner:** Integration owner / Codex
**Branch/commit:** `main` working tree
**Status:** complete locally; deployment repair ready to push

### Completed

- Pulled PR #17's content-delete changes and reproduced the Vercel TypeScript failure locally.
- Added the missing `removeContent` implementation to the typed API test gateway.
- Added a focused authenticated content-delete route test.
- Removed temporary permission, list, save and delete debug logging from the production admin-content router.
- Confirmed `cache-dir` is not configured in this repository and is injected by the Vercel environment.

### Verification

- `npm run typecheck`: passed.
- `npm run test:api`: 163 passed.
- `npm run build`: passed.
- `git diff --check`: required before commit.

### Remaining work

- Push the repair and redeploy the latest `main` on Vercel.

### Blockers or decisions needed

- None.

---

## 2026-12-12 — Event editor and mobile media/menu improvements

**Owner:** Integration owner / Codex
**Branch/commit:** `main` working tree
**Status:** complete locally

### Completed

- Added visible required markers and matching frontend/server validation to the event editor.
- Kept the database-required event start time mandatory; made venue, end time and capacity optional as requested.
- Connected the post-event report control to `event_reports` for durable save and edit behavior.
- Enlarged the media browser to 6 full-image cards per page with search and Previous/Next pagination so each asset can be inspected before selection.
- Added a live focal-point indicator so horizontal and vertical crop adjustments are both immediately visible.
- Fixed the phone menu to open below the sticky header at the visitor's current scroll position.
- Made the native disclosure toggle drive both phone dropdowns so the first tap reliably opens Youth of Swat or Explore on real touch browsers.
- Made event start/end dates optional end to end and added `202612120001_event_optional_dates.sql` for the live schema.

### Verification

- `npm run typecheck`: passed.
- `npm run test:api`: 156 passed.
- `npm run build`: passed.
- Mobile browser suite: 11 passed, 1 intentional desktop-only skip.

### Remaining work

- Commit and push after owner confirmation.

### Blockers or decisions needed

- None.

---

## Handoff entry template

## 2026-12-17 — Recent official events and five-image galleries

**Owner:** Integration owner / Codex
**Branch/commit:** `main` working tree
**Status:** complete locally

### Completed
- Reviewed the authenticated official DYO Swat Facebook page in the built-in browser.
- Replaced old event/gallery content with the Swat Talent Hunt Program 2026 Grand Finale and Swat-or-Uddiyana Heritage Conference.
- Imported and published nine official photos in ImageKit and Supabase.
- Added ordered `events.media_ids` storage with a maximum of five images and first-image cover behavior.
- Added multi-select event media editing and three-second public carousels.
- Removed 20 old media assets only after confirming they were exclusive to the replaced event/gallery records.

### Verification
- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm run test:api`: 158 passed.
- Hosted data audit: 2 published events, 2 published albums, 9 gallery items; covers match the first ordered event image.

### Remaining work
- Commit and push after final browser smoke testing.

### Blockers or decisions needed
- None.

---

```markdown
## YYYY-MM-DD ΓÇö Task ID and short title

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
