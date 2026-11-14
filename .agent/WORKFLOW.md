# Collaboration workflow

## Starting work

1. Run `git fetch origin` and confirm the working tree is clean.
2. Pull the latest `main`.
3. Read the root README, project context, task board and latest handoff.
4. Mark the selected task `in progress` with your name.
5. Create the task's feature branch from the latest `main`.
6. Record the branch and intended files in `HANDOFF.md` if shared files may be affected.

Do not place unrelated tasks in the same branch.

## Coding boundaries

- Page components belong in `src/pages/` and use `.tsx`.
- Shared visual components belong in `src/components/`.
- Repeated prototype data and its interfaces belong in `src/data/` until backend integration.
- Route definitions belong in `src/routes/` and are coordinated by the integration owner.
- Public images belong in `public/assets/`.
- `static-site/` is reference material, not a place for new React implementation.
- Do not add a dependency when an existing package or a small local component solves the requirement.
- Use Lucide React for interface icons.
- Use strict TypeScript for React and future API code. Do not introduce `.js` or `.jsx` application files.
- Avoid `any`; model domain data with shared interfaces and narrow unknown external data safely.
- Preserve keyboard navigation, labels, focus states and reduced-motion preferences.

## Avoiding conflicts

The integration owner controls these shared files unless coordination is recorded first:

- `src/App.tsx`
- `src/routes/routeDefinitions.ts`
- `src/components/layout/SiteHeader.tsx`
- `src/components/layout/SiteFooter.tsx`
- `src/styles/index.css`
- `package.json`
- `vercel.json`

If a task needs a shared-file change, describe the change in `HANDOFF.md` or send it to the integration owner as a small separate commit.

## Verification

Before review:

```bash
npm install
npm run typecheck
npm run build
git diff --check
git status --short
```

Also verify the affected pages at mobile and desktop widths. Test keyboard navigation for menus, dropdowns, modals and forms.

## Handoff protocol

Before stopping work or passing it to another person/agent:

1. Update the task status.
2. Add a dated entry at the top of `HANDOFF.md`.
3. List completed work, changed files, verification, remaining work and blockers.
4. Commit the branch with a focused message.
5. Push the branch and share the exact branch/commit.

Never write credentials, applicant information or private client information in a handoff.

## Pull request expectations

- Explain what changed and which task ID it completes.
- Add screenshots for meaningful visual changes.
- Report the build result and manual checks.
- Report the TypeScript check result.
- Mention any intentional difference from the approved static prototype.
- Update README/agent documentation when project facts changed.
- Do not merge your own work unless the team explicitly assigns that responsibility.
