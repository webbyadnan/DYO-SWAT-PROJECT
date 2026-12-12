# AI Agent Context — DYO Swat Web Application

Keep this file limited to current work, blockers and the next action. Completed history belongs in `HANDOFF.md`.

## Project

- Directory: `D:\Gfix project\DYO-PROJECT`
- Canonical remote: `origin` → `https://github.com/webbyadnan/DYO-SWAT-PROJECT.git`
- Branch: `main`
- Stack: React 19, TypeScript, Vite, Tailwind CSS 4, Express, Supabase, ImageKit, Resend and Vercel
- Public origin: `https://youthaffairsswat.com`

## Active task

**ID:** R1-14
**Status:** complete
**Owner:** Codex / integration owner

Complete the public SEO and Search Console foundation, integrate and correct PR #18, make current-officer email admin-managed, prevent duplicate media uploads, add route/data and image loading feedback, refine public navigation, verify the release and push `main`.

### Acceptance criteria

- Route-aware canonical, search and social metadata are present.
- Stable and managed detail sitemaps are available from the root sitemap index.
- Private workflow routes are excluded and return `noindex`.
- Current officer name, title and email come from Supabase and are editable in admin.
- Duplicate file uploads are rejected by a SHA-256 content hash.
- Public data routes show a skeleton and images show a loading state.
- PR #18 code improvements are retained without stale agent documentation.
- Typecheck, API tests, production build, SEO check and browser smoke tests pass.
- Changes are committed and pushed to `origin/main`.

## Current progress

- PR #18 was integrated; stale PR documentation was restored for correction.
- SEO metadata, structured data, crawler rules and sitemap files are implemented locally.
- Dynamic sitemap endpoint includes published opportunities, programs and events.
- Officer email and leadership migration was applied to hosted Supabase.
- Media content-hash migration was applied to hosted Supabase.
- Typecheck, SEO validation, 157 API tests and production build pass.

## Next action

Deploy `main`, configure the production environment and submit `sitemap.xml` in Google Search Console.

## Blockers

None.
