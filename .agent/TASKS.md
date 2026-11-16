# Team task board

Update the status and owner before beginning work. Valid statuses: `available`, `in progress`, `blocked`, `in review`, `complete`.

## Integration owner

| Task | Status | Owner | Branch |
| --- | --- | --- | --- |
| React/TypeScript/Vite/Tailwind foundation | complete | Integration owner | `main` |
| Shared header, footer, router and homepage | complete | Integration owner | `main` |
| Review and integrate teammate branches | complete | Integration owner | `main` |
| Responsive and accessibility regression pass | complete | Codex | `codex/react-regression-deploy` |
| Switch Vercel from static prototype to React | complete | Codex | `codex/react-regression-deploy` |

## Member 1 — public content and media

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| M1-1 | Convert Emerging Youth, Talented Youth, Active Youth and Youth Profiles | complete | Sana Abdus Salam | `feature/react-youth-pages` |
| M1-2 | Convert About, Officials, Projects, Contributions and Archive | complete | Sana Abdus Salam | `feature/react-organization-pages` |
| M1-3 | Convert Events, Event Detail, Gallery and News/Notices | complete | Sana Abdus Salam | `feature/react-events-media` |

## Member 2 — opportunities, services and forms

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| M2-1 | Convert Opportunities, Opportunity Detail and Program Detail with React filters | complete | Asim Khan | `branch1` |
| M2-2 | Convert Services, Jawan Markaz, Mentors, Mentor Booking and Contact | complete | Asim Khan | `branch1` |
| M2-3 | Convert Youth Registration, Apply, Volunteer and Application Status with modal forms | complete | Asim Khan | `branch1` |

## Later phases

| Task | Status |
| --- | --- |
| Supabase schema and authentication | available |
| ImageKit upload and delivery integration | planned |
| Vercel serverless Express API | available |
| Operations dashboard and single-admin authorization | design preview in review; auth after schema/API foundation |
| Email/SMS notifications | planned |
| Production security, backups and monitoring | planned |

## Backend and admin foundation — three-member assignment

Complete foundation tasks before feature tasks that depend on them. Branches must start from the latest `main`.

### Integration owner

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| B0-1 | Supabase migrations, shared TypeScript domain contracts, environment validation and seed strategy | in progress | Codex / Integration owner | `codex/admin-foundation` |
| B0-2 | Vercel API router, request validation, error/reference utilities, RLS/RBAC and invite-only admin auth | blocked by B0-1 | Integration owner | `feature/api-auth-foundation` |
| B0-3 | Integrate member branches, run security/regression checks and control production data/deployment changes | blocked by B0-2 | Integration owner | `main` |

### Sana Abdus Salam — admin content and media

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| A1-1 | Protected admin shell, navigation, dashboard cards, tables, loading/error/empty states | design foundation in review; auth blocked by B0-2 | Codex + Sana Abdus Salam | `codex/admin-foundation` then `feature/admin-shell` |
| A1-2 | Content managers for opportunities, programs/batches, events, news, projects, officers and services | blocked by A1-1 | Sana Abdus Salam | `feature/admin-content` |
| A1-3 | ImageKit media/gallery manager plus public site settings and homepage selections | blocked by A1-1 | Sana Abdus Salam | `feature/admin-media-settings` |

### Asim Khan — submissions and notifications

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| A2-1 | Public application, youth, volunteer, appointment, facility and contact submission APIs | blocked by B0-2 | Asim Khan | `feature/public-submission-api` |
| A2-2 | Admin application/youth/volunteer/request review pages, status history, notes and private document access | blocked by A2-1 | Asim Khan | `feature/admin-review-workflows` |
| A2-3 | Resend templates, notification delivery log, safe retries and status-check integration | blocked by A2-1 | Asim Khan | `feature/email-notifications` |

## Task completion checklist

- Approved static page content and structure are represented in React.
- Shared components are used instead of duplicated markup.
- New application files use TypeScript and avoid `any`.
- Mobile and keyboard behavior work.
- Links use React Router and no new `.html` URLs are introduced.
- Temporary content is clearly identified.
- `npm run typecheck` and `npm run build` succeed.
- Relevant documentation and handoff notes are updated.
