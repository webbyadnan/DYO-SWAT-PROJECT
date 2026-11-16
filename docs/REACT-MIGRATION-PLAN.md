# DYO Swat React migration plan

## Agreed production stack

- Frontend: React 19, TypeScript, Vite and Tailwind CSS 4
- Routing: React Router
- UI icons: Lucide React
- Database and authentication: Supabase
- Media storage and optimization: ImageKit
- Backend: TypeScript Express-style handlers in Vercel serverless functions under `api/`
- Hosting: Vercel, with frontend and API in this repository

The approved static prototype in `static-site/` remains the visual and content source of truth until every route has been migrated and reviewed. Do not delete or redesign it during the React conversion.

## Integration status

All six member migration tasks were reviewed and integrated on 16 November 2026. The combined responsive/accessibility regression passed, the migration placeholder was removed, a React not-found route was added and Vercel was switched to the React SPA fallback. The approved static prototype remains available as reference material.

## Shared rules

1. Create a feature branch from the latest `main` before starting a task.
2. Use React Router `Link` and `NavLink`; do not add `.html` links in React components.
3. Reuse the shared layout, design tokens, Lucide icons and existing approved assets.
4. Place repeated content in `src/data/` and reusable UI in `src/components/`.
5. Do not edit `SiteHeader`, `SiteFooter`, routing or global CSS without coordinating with the integration owner.
6. Each task must pass `npm run build` before review.
7. Claim work and record handoffs in `.agent/TASKS.md` and `.agent/HANDOFF.md`.
8. Update `README.md` and the relevant `.agent/` file whenever setup, structure, architecture, deployment, ownership or task status changes.
9. Use strict TypeScript for React and future API code; do not create new `.js` or `.jsx` application files.

## Member 1 — public content and media

### Task 1: Youth of Swat pages

Convert Emerging Youth, Talented Youth, Active Youth and Youth Profiles into React pages. Add shared youth profile cards and preserve the consent/review wording.

Suggested branch: `feature/react-youth-pages`

### Task 2: Organization pages

Convert About, Officials/Leadership, Projects, Contributions and Archive. Preserve the current-officer anchor and current/former officer structure.

Suggested branch: `feature/react-organization-pages`

### Task 3: Events and media

Convert Events, Event Detail, Gallery and News/Notices. Create reusable event, gallery and news cards using local demo data.

Suggested branch: `feature/react-events-media`

## Member 2 — opportunities, services and forms

### Task 1: Opportunities and programs

Convert Opportunities, Opportunity Detail and Program Detail. Implement client-side search/category/status filters using React state and reusable cards.

Suggested branch: `feature/react-opportunities`

### Task 2: Services and support

Convert Youth Services, Jawan Markaz, Mentors, Mentor Booking and Contact. Add reusable service and mentor cards; appointment actions should open the shared modal flow.

Suggested branch: `feature/react-services-mentors`

### Task 3: Registration and application flows

Convert Youth Registration, Apply, Volunteer and Application Status. Build reusable form controls and a shared accessible modal. Keep submissions mocked until the API phase.

Suggested branch: `feature/react-forms`

## Integration owner

- Maintain the Vite/Tailwind foundation, router, shared header/footer and design tokens.
- Review and integrate both members' branches.
- Resolve shared-component conflicts and run responsive/accessibility regression checks.
- Switch `vercel.json` from the static prototype to the React SPA only after every route is complete.
- Merge and push the verified result to `main`.

## Definition of React migration complete

- Every approved static route has an equivalent React route.
- No public React route displays the migration placeholder.
- Forms open in modals as approved and work on mobile.
- Navigation, footer, animations and responsive behavior are consistent.
- `npm run build` succeeds and Vercel SPA rewrites are enabled.
- The approved static prototype is retained for reference until final client acceptance.

Status: complete on 16 November 2026. Backend, database, media and admin-panel work continue as separate phases.
