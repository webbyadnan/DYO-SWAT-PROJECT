# Team task board

Update the status and owner before beginning work. Valid statuses: `available`, `in progress`, `blocked`, `in review`, `complete`.

## Integration owner

| Task | Status | Owner | Branch |
| --- | --- | --- | --- |
| React/TypeScript/Vite/Tailwind foundation | complete | Integration owner | `main` |
| Shared header, footer, router and homepage | complete | Integration owner | `main` |
| Review and integrate teammate branches | available | Integration owner | `main` |
| Responsive and accessibility regression pass | available | Integration owner | to be created |
| Switch Vercel from static prototype to React | blocked until all routes pass review | Integration owner | to be created |

## Member 1 — public content and media

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| M1-1 | Convert Emerging Youth, Talented Youth, Active Youth and Youth Profiles | available | Member 1 | `feature/react-youth-pages` |
| M1-2 | Convert About, Officials, Projects, Contributions and Archive | available | Member 1 | `feature/react-organization-pages` |
| M1-3 | Convert Events, Event Detail, Gallery and News/Notices | available | Member 1 | `feature/react-events-media` |

## Member 2 — opportunities, services and forms

| ID | Task | Status | Owner | Suggested branch |
| --- | --- | --- | --- | --- |
| M2-1 | Convert Opportunities, Opportunity Detail and Program Detail with React filters | in review | AI agent | `feature/react-opportunities` |
| M2-2 | Convert Services, Jawan Markaz, Mentors, Mentor Booking and Contact | available | Member 2 | `feature/react-services-mentors` |
| M2-3 | Convert Youth Registration, Apply, Volunteer and Application Status with modal forms | available | Member 2 | `feature/react-forms` |

## Later phases

| Task | Status |
| --- | --- |
| Supabase schema and authentication | planned |
| ImageKit upload and delivery integration | planned |
| Vercel serverless Express API | planned |
| Admin dashboard and role permissions | planned |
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
