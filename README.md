# DYO Swat Web Application

Official web application project for the District Youth Office (DYO), Swat. The platform will publish youth opportunities, programs, events, services, leadership information, media, youth profiles and application services.

The approved frontend prototype is being migrated from static HTML into a production React application. Backend and admin development will begin after the public React migration is complete.

## Current project status

- Approved static prototype: complete and retained in `static-site/`
- React/TypeScript/Vite/Tailwind foundation: complete
- React homepage: migrated
- React opportunities, opportunity detail and program detail: reviewed and complete
- React services, Jawan Markaz, mentors, mentor booking and contact: reviewed and complete
- React youth, organization, events and media pages: reviewed and complete
- React youth registration, apply, volunteer and application status: reviewed and complete
- Shared accessible modal, reusable cards, form controls and mock form references: implemented
- Planned public React routes: migrated and integrated; responsive/accessibility regression remains
- Supabase, ImageKit and API integration: planned after the React migration
- Admin panel: planned after the backend foundation
- Current Vercel deployment: intentionally serves the approved static prototype

See [the migration plan](docs/REACT-MIGRATION-PLAN.md) and [the team task board](.agent/TASKS.md) for the detailed status.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite and Tailwind CSS 4 |
| Routing | React Router |
| Icons | Lucide React |
| Database and authentication | Supabase |
| Media storage and optimization | ImageKit |
| Backend | Express-style Vercel serverless functions in `api/` |
| Hosting | Vercel |

The frontend and backend will remain in this repository as one application.

## Getting started

Requirements:

- Node.js 20 or newer
- npm 10 or newer
- Git

Install and run the React application:

```bash
git clone https://github.com/gfixdigital/DYO-SWAT-PROJECT.git
cd DYO-SWAT-PROJECT
npm install
npm run dev
```

Create a local environment file only when integration work begins:

```bash
cp .env.example .env.local
```

Never commit `.env`, `.env.local`, Supabase service-role keys or ImageKit private keys.

## Available commands

```bash
npm run dev       # Start the Vite development server
npm run build     # Build React and retain the approved static deployment
npm run preview   # Preview the production build
npm run typecheck # Run strict TypeScript checking
npm run check     # Run the current project verification command
```

## Repository structure

```text
.
├── .agent/                 # Shared context, tasks and handoffs for people and AI agents
├── docs/                   # Project plans and technical documentation
├── public/assets/          # React application images and public assets
├── scripts/                # Build and migration helper scripts
├── src/
│   ├── components/         # Shared layout and UI components
│   ├── data/               # Temporary frontend demo data
│   ├── pages/              # Route-level React TypeScript pages
│   ├── routes/             # Route definitions
│   └── styles/             # Tailwind entry point and migration styles
├── static-site/            # Approved static prototype and visual source of truth
├── AGENTS.md               # Entry instructions automatically discovered by AI agents
├── package.json
├── vercel.json
└── vite.config.js
```

The future `api/` directory will contain TypeScript Vercel serverless backend handlers. Do not add secrets or privileged operations to browser-side React code.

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

## Documentation maintenance rule

Documentation is part of every change. Update `README.md` and the relevant `.agent/` document whenever a change affects:

- the technology stack or dependencies;
- setup commands or environment variables;
- routes, page ownership or project structure;
- API, database, storage or authentication design;
- deployment behavior;
- task status, blockers or team responsibilities.

A feature is not considered complete when its documentation is stale.

## Deployment transition

The build currently copies `static-site/` into `dist/static-site/`, and `vercel.json` continues routing visitors to that approved prototype. This protects the client demo while React pages are under construction.

Only switch Vercel to the React SPA after:

- every public route has a reviewed React equivalent;
- no migration placeholder remains on a public route;
- responsive navigation, modal forms and footer behavior are verified;
- `npm run build` passes;
- the client-facing content is rechecked.

## Project documentation

- [React migration plan](docs/REACT-MIGRATION-PLAN.md)
- [AI and teammate workspace](.agent/README.md)
- [Project context](.agent/PROJECT_CONTEXT.md)
- [Task board](.agent/TASKS.md)
- [Collaboration workflow](.agent/WORKFLOW.md)
- [Handoff log](.agent/HANDOFF.md)
