# DYO Swat agent instructions

These instructions apply to the entire repository.

Before changing code, read these files in order:

1. `README.md`
2. `.agent/PROJECT_CONTEXT.md`
3. `.agent/TASKS.md`
4. `.agent/HANDOFF.md`
5. `.agent/WORKFLOW.md`
6. `docs/REACT-MIGRATION-PLAN.md`

## Required behavior

- Treat `static-site/` as the approved visual and content reference until the React migration is accepted.
- Do not delete, redesign or overwrite approved prototype content unless the user explicitly requests it.
- Work only on a claimed task and avoid unrelated files.
- Do not edit shared routing, global styles, `SiteHeader` or `SiteFooter` without coordinating through `.agent/HANDOFF.md`.
- Use React Router links, Lucide React icons and the existing shared components.
- Use TypeScript for all React application code and future API handlers. Do not add new `.js` or `.jsx` application files.
- Define or reuse domain interfaces instead of using `any`. Validate untrusted API data at runtime during backend integration.
- Keep secrets server-side. Never expose Supabase service-role or ImageKit private keys through `VITE_` variables.
- Run `npm run typecheck` and `npm run build` before marking work complete.
- Update `.agent/TASKS.md` and `.agent/HANDOFF.md` before handing work to another person or agent.
- Update `README.md` and agent documentation when setup, structure, architecture, environment, deployment or ownership changes.
- Never switch the Vercel rewrite away from the static prototype until the completion checklist is satisfied and the integration owner approves it.

When instructions conflict, follow the user request first, then this file, then the detailed `.agent/` documentation.
