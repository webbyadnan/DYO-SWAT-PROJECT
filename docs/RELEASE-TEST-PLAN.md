# Release test plan

## Current release gates

The application, private uploads, durable rate limits, first administrator, verified sender and a controlled real application/status/email round trip are complete. The disposable E2E database and storage records were removed after verification. Production activation now requires only:

- final Vercel environment configuration with fresh rotated credentials;
- final production-domain browser/accessibility smoke checks;
- editorial approval before any of the 56 draft Facebook media assets are published.

All 19 reviewed hosted migrations are applied. The hosted runtime check passes for schema access, Auth administration, private storage, public-content visibility and private-submission denial.

## Automated checks

Run from a clean install with Node.js 20 or later:

```bash
npm ci
npx playwright install chromium
npm run test:release
git diff --check
```

`test:release` runs strict TypeScript checking, the isolated API/auth/email suite, repository migration/security checks, the production Vite build, Playwright Chromium checks at desktop and mobile sizes, and the release configuration audit. The browser suite covers primary public routes, horizontal overflow, modal focus/closure, responsive navigation, not-found recovery and the configured administrator sign-in boundary. After hosted migrations are applied, also run:

```bash
npm run db:runtime-check
```

No automated check may print a secret, applicant record or private document URL.

The real public-to-admin YNDSEDP walkthrough is deliberately opt-in because it creates a short-lived database and private-storage record. Run it only against the approved test environment, then remove its record:

```bash
RUN_LIVE_HUMAN_TEST=1 npx playwright test tests/e2e/live-human-release.spec.ts --project=chromium-desktop
```

## Vercel environment

Configure the following in both Preview and Production as appropriate. Values remain in Vercel and must never be committed.

### Browser/build values

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_IMAGEKIT_PUBLIC_KEY`
- `VITE_IMAGEKIT_URL_ENDPOINT`
- `VITE_ADMIN_BASE_PATH`
- `VITE_GOOGLE_SITE_VERIFICATION` (optional until Search Console verification)

### Server runtime values

- `APP_URL` (the canonical HTTPS origin, with no trailing path)
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `PUBLIC_CONTENT_ENABLED=true`
- `PUBLIC_SUBMISSIONS_ENABLED=true`
- `PUBLIC_RATE_LIMIT_SECRET` (a unique random secret)
- `INTERVIEWER_JWT_SECRET` (a different random secret of at least 32 characters)
- `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_URL_ENDPOINT`
- `EMAIL_ENABLED=true`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `EMAIL_REPLY_TO` (optional)
- `EMAIL_LOGO_URL`
- `ADMIN_RECOVERY_EMAIL` (optional bootstrap fallback)

`SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`, `SUPABASE_DB_URL` and `SUPABASE_ACCESS_TOKEN` are migration/CI values and are not required by the Vercel application runtime. Never give a server-only value a `VITE_` prefix.

## Manual Preview checks for the owner

1. Open the canonical HTTPS domain in Chrome, Edge, Firefox and a mobile browser. Check Home, Opportunities, Services, Events, Gallery, About and all detail routes, including refresh/deep links and the 404 page.
2. At 320, 390, 768, 1366 and 1920 pixel widths, confirm there is no horizontal overflow, clipped modal, unreadable text or inaccessible menu. Use keyboard-only navigation and visible focus.
3. Submit one application, youth profile, volunteer registration, appointment and contact request using approved test data. Confirm each returns a reference and creates exactly one database row.
4. Check an application with the correct reference/phone, then with incorrect values. The failure must not reveal applicant identity or whether a particular phone exists.
5. Upload an approved test document. Confirm it is private, unavailable by a public permanent URL and accessible only through an authorized short-lived link.
6. Sign in at the configured hidden admin path. Confirm an invalid, inactive and expired session cannot render workspace data. Test recovery and sign-out.
7. Create, edit, publish, unpublish and archive one test content record. Confirm the public page changes only when published and the audit log records the action.
8. Upload one approved media file through Admin Media. Check progress/retry, required alt text/credit and ImageKit delivery. Review the 56 staged Facebook assets before assigning any to public content.
9. Enable email only in Preview and submit to an authorized inbox. Confirm the branded HTML and plain-text content, reference number, reply-to behavior, masked delivery record and Resend message ID. Then confirm a controlled provider failure does not fail the saved form.
10. Test slow/offline and server-error states. Forms must keep user input where safe, prevent double submission and show a request ID without database/provider details.

Record browser/device, route, test data label, expected result, actual result, screenshot and request/reference ID for every failure. Never place real citizen data or credentials in screenshots or bug reports.
