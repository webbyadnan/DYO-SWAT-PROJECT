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
| Admin dashboard and role permissions | available after schema/API foundation |
| Email/SMS notifications | planned |
| Production security, backups and monitoring | planned |

## Task completion checklist

- Approved static page content and structure are represented in React.
- Shared components are used instead of duplicated markup.
- New application files use TypeScript and avoid `any`.
- Mobile and keyboard behavior work.
- Links use React Router and no new `.html` URLs are introduced.
- Temporary content is clearly identified.
- `npm run typecheck` and `npm run build` succeed.
- Relevant documentation and handoff notes are updated.
