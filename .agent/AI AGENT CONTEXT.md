# AI Agent Context — DYO Swat Web Application

> Shared short-term working memory for AI agents. Keep only the current state, active/pending work, blockers, and the exact next action. Do not turn this into a completed-task history.


> Workflow rule: for every prompt that is a task or fix, update this file first and then start implementation. Every new task must be recorded in **Active Task** and the **Pending Tasks Queue**, with its latest user wording, scope, expected outcome, acceptance criteria, status, implementation progress, files changed, verification, and commit/push state. Keep the task state accurate during work and set it to `IN_REVIEW` after implementation. Never start implementation before recording the task. Do not mark a task `COMPLETE` automatically; only the user can confirm completion. When the user approves it, remove the task-specific details and queue entry, preserve important permanent knowledge, and update the Next Action.

---

## 1. Project Information

- **Project Name:** DYO Swat Web Application
- **Project Directory:** `E:\DYO-SWAT-PROJECT`
- **Canonical remote:** `origin` → `https://github.com/webbyadnan/DYO-SWAT-PROJECT.git`
- **Current branch:** `branch1`, aligned with `origin/branch1`
- **Local branch note:** the latest commit is `a033277` (`Fix stale image cache and first-paint content`); the working tree contains the uncommitted 2026-12-11 UI polish (home event cards, form stepper, YNDSEDP and shared modals, mentors spotlight) plus its `.agent/` notes.
- **Technology Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Lucide React, Supabase, ImageKit, Resend, Vercel serverless Express-style API
- **Development Stage:** Production-ready React build with final deployment/domain work pending owner confirmation
- **Last Updated:** 2026-12-11
- **Last Updated By:** Big Pickle (OpenCode)

## 2. Project Objective

Maintain the official DYO Swat public youth platform: opportunities, programs, events, news, galleries, youth pathways, leadership, services, Jawan Markaz, mentors, contact routes, public forms, protected admin content management, and review workflows. Preserve the approved visual/content direction from `static-site/` while the React application remains the served site.

## 3. Current Status

-   **Overall Status:** IN_PROGRESS
-   **Current Focus:** Awaiting the next user instruction
-   **Active Agent:** Big Pickle (OpenCode)
-   **Current Priority:** LOW

### Current Project State

The React migration and integration foundation are complete. Public routes, runtime-validated submission flows, protected admin Service Desk workflows, Supabase-authenticated APIs, private applicant documents, ImageKit media management, transactional email and hosted migrations are implemented and live-runtime verified. The remaining work is final production/deployment review and owner-controlled domain, environment and release decisions. The 2026-12-11 UI polish remains uncommitted in the working tree.

------------------------------------------------------------------------

## 4. Active Task

Only maintain the task or coordinated tasks currently being worked on.

**Task ID:** T-2026-12-11-04

**Title:** Remove coloured left-border accents from the YNDSEDP modal

-   **Status:** COMPLETE
-   **Priority:** LOW
-   **Assigned Agent:** Big Pickle (OpenCode)
-   **Started At:** 2026-12-11
-   **Branch:** `branch1`

### Requested Changes

“Now in the details modal on top where admission open is written in that card uses a colored left border same in that modal below the Application are open card also uses the colored left border remove it also if there is another colored left border on the website card or anywhere remove it also it should look simple.”

Clarified scope: YNDSEDP modal only; the rest of the site stays unchanged.

### Task Description

Remove the coloured left-border accents from the YNDSEDP detail/apply modal so the meta bar, open-applications panel and closed notice look flat and simple.

### Expected Outcome

-   The “Admissions open” meta bar has no blue left border.
-   The “Applications are open” panel has no blue left border.
-   The closed-notice panel has no orange left border.
-   No other modal or site card changes.

### Acceptance Criteria

-   [x] All coloured `border-left` accents are removed from `ProgramDetailApplyModal.css`
-   [x] Panels keep their background, radius, spacing and readability
-   [x] No changes outside the YNDSEDP modal
-   [x] Typecheck and build pass

### Implementation Details

Removed the three `border-left` declarations in `ProgramDetailApplyModal.css`: the blue accent on `.ynd-modal__meta` (status/meta bar), the blue accent on `.ynd-actions` (“Applications are open”), and the orange accent on `.ynd-closed` (closed notice). The existing `border: 0`, background, radius, padding and shadow remain, so the panels still read as distinct surfaces without the coloured stripe. No other modal or site card was touched.

### Files Changed

  -----------------------------------------------------------------------
  File Path                     Changes Made                                  Current State
  ----------------------------- --------------------------------------------- -------------
  `src/components/opportunities/ProgramDetailApplyModal.css`  Removed 3 coloured left borders   Modified
  -----------------------------------------------------------------------

### Verification

-   **Type Checking:** Passed — `npm run typecheck`
-   **Build:** Passed — `npm run build`
-   **Tests:** Not Run (CSS-only change)
-   **Additional Checks:** `rg "border-left" src/components/opportunities/ProgramDetailApplyModal.css` returns no matches

### Commit and Push Status

-   **Commit:** Not Created
-   **Push:** Not Pushed
-   **Commit Hash:** None

**Important:** Never commit or push unless the user explicitly requests
it.

------------------------------------------------------------------------

## 5. Pending Tasks Queue

Maintain all tasks that have not yet started.

  Task ID           Task Description                                     Priority   Status
  ----------------- ---------------------------------------------------- ---------- -------------
  T-2026-12-11-04   Remove coloured left-border accents from the YNDSEDP modal   LOW   COMPLETE

### Queue Rules

-   Add new tasks only when requested by the user.
-   Assign a unique Task ID to every task.
-   Keep tasks in their original order unless the user changes priority.
-   Move a task into Active Task when work begins.
-   Update the queue whenever task status changes.
-   Never delete unfinished or blocked tasks.

If there are no pending tasks, state `None`.

------------------------------------------------------------------------

## 6. Current Progress Notes

T-2026-12-11-04 (`COMPLETE`): the YNDSEDP detail/apply modal no longer uses coloured left-border stripes — removed from the meta/status bar, the open-applications panel and the closed notice. Backgrounds, radii and spacing are unchanged, and no other site card was touched. Approved by the user; uncommitted in `src/components/opportunities/ProgramDetailApplyModal.css`.

Only include information relevant to unfinished work.

Do not duplicate the entire task description or permanent project
documentation.

------------------------------------------------------------------------

## 7. Technical Context

Store technical information that is necessary to understand or continue
the current implementation.

### Project Architecture

The public React SPA uses `src/pages/`, `src/components/`, `src/routes/`, `src/data/` and typed API adapters in `src/lib/`. Protected admin functionality is under `src/admin/`, with shared browser/API/domain contracts in `shared/`. Backend handlers, validation and server-only integrations live in `api/`; Supabase migrations live in `supabase/`; the approved prototype remains in `static-site/`.

### Technology Stack

-   **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, React Router and Lucide React
-   **Backend:** Express-style TypeScript handlers in Vercel serverless functions
-   **Database:** Supabase PostgreSQL with migrations and RLS
-   **Authentication:** Supabase Auth with refresh/session restoration
-   **Authorization:** Active `admin_profiles` row plus server-verified bearer sessions
-   **Infrastructure / Hosting:** Vercel, Supabase, ImageKit and Resend
-   **Other:** Radix UI primitives, Zod/runtime contracts and Playwright browser tests

### Relevant Architecture Details

Public reads use runtime-validated typed contracts and reviewed official-source fallbacks. Public submissions use server validation, rate limits, normalized request IDs and private document handling where applicable. Protected `/api/internal/*` routes require a verified active administrator. Applicant documents and notifications remain protected; public youth profiles require consent and approval. ImageKit signing is server-side and only public delivery metadata reaches browser persistence.

### Coding Conventions

-   Follow the existing project structure and architecture.
-   Follow established naming conventions.
-   Use existing components, utilities, and services wherever possible.
-   Avoid unnecessary dependencies.
-   Maintain consistent code quality.
-   Use appropriate TypeScript types instead of unnecessary `any`.
-   Validate untrusted input at appropriate boundaries.
-   Follow established authentication and authorization practices.
-   Never expose secrets or sensitive credentials.
-   Avoid unnecessary changes outside the requested scope.
-   Prefer maintainable and readable implementations.
-   Add or update tests when appropriate.
-   Do not introduce breaking changes without explicit approval.

------------------------------------------------------------------------

## 8. Important Technical Decisions

Preserve decisions that affect current or future development.

  Decision                 Reason       Date
  ------------------------ ------------ ----------------
  Preserve `static-site/` as the approved visual/content source of truth | Prevents migration work from overwriting approved prototype structure or content | 2026-11-16
  Use React Router, TypeScript, Lucide and shared components | Establishes consistent routing, typing and UI behavior | 2026-11-16
  Keep private credentials and privileged operations server-side | Prevents service-role, Resend and ImageKit private credentials from entering browser bundles | 2026-11-16
  Require server-verified active-admin sessions for internal APIs | The non-obvious admin path is an affordance, not an authorization boundary | 2026-11-20
  Keep youth profiles private until consent and approval | Protects minors and unpublished applicant information | 2026-11-20
  Let the native `<details>` element own its `open` state in `SiteHeader` | React cannot reliably control `<details open>`; hover handlers set `element.open` via refs so native toggles cannot desync and freeze the dropdown | 2026-12-07
  Keep the mentors spotlight card near the 400×400 portrait size (`hero-carousel--mentors`, >1120 px) | The source mentor portraits are 400×400; stretching the card to the preview queue height upscales and blurs the featured photo | 2026-12-11
  Use flat surfaces, not coloured left-border stripes, in the YNDSEDP detail/apply modal | The user approved the simpler look; panels stay distinct through background, radius and shadow | 2026-12-11

### Decision Rules

-   Preserve important architectural and security decisions.
-   Record new decisions when they affect future development.
-   Remove decisions that are outdated or superseded.
-   Never silently change established architectural decisions.
-   Refer to permanent documentation for detailed specifications.

------------------------------------------------------------------------

## 9. Known Issues and Blockers

### Known Issues

-   The `/mentors` carousel preview-card solution is awaiting user confirmation; `npm run typecheck` and `npm run build` pass.
-   Production deployment/domain work remains owner-gated after local and hosted runtime verification.

### Blockers

-   Final Vercel deployment and canonical-domain confirmation require integration-owner approval.

### Important Warnings

-   Do not switch Vercel rewrites or published official content until the release checklist is complete and the integration owner approves.

### Rules

-   Record issues as soon as they are discovered.
-   Clearly distinguish between actual bugs and potential risks.
-   Remove resolved issues and blockers.
-   Never hide failed tests or incomplete verification.
-   Never work around security problems by weakening existing
    protections.

------------------------------------------------------------------------

## 10. Next Action

**The exact next action the next AI agent should perform:**

T-2026-12-11-04 has been approved by the user and marked COMPLETE. No task is active; wait for the next user instruction. The 2026-12-11 UI polish (home event cards, form stepper, YNDSEDP and shared modals, mentors spotlight) remains uncommitted. Do not commit or push unless the user explicitly requests it.

### Instructions for Continuing

1.  Read this entire `AI AGENT CONTEXT.md` file.
2.  Read the relevant permanent project documentation.
3.  Inspect the actual repository and working-tree state.
4.  Verify the current branch and existing implementation.
5.  Review the Active Task and Pending Tasks Queue.
6.  Continue from the last confirmed implementation point.
7.  Do not repeat completed implementation work.
8.  Preserve established architectural and technical decisions.
9.  Resolve existing blockers only when relevant to the current task.
10. Update this file after meaningful progress.
11. Update the Next Action whenever the next step changes.

------------------------------------------------------------------------

## 11. AI Agent Rules and Responsibilities

Every AI agent working on this project MUST follow these instructions.

### A. Before Starting Any New Task

1.  Read the entire `AI AGENT CONTEXT.md` file.
2.  Understand the project objective and current status.
3.  Inspect the actual project and Git state.
4.  Review relevant source code and permanent documentation.
5.  Check whether another task is already active; preserve its progress and never silently replace it.
6.  Generate a unique Task ID using `T-YYYY-MM-DD-NN`.
7.  In the Active Task section, set `Overall Status` to `IN_PROGRESS`, list the task ID, title, status, priority, assigned agent, start time, latest user wording, task description, expected outcome, acceptance criteria, implementation details, files changed, verification, and commit/push state.
8.  Add the same task to the Pending Tasks Queue with `IN_PROGRESS` status.
9.  Update the Last Updated information and Next Action.
10. Only then begin implementation.

**Never start implementation before registering the task in this file.**

**Requested Changes must always reflect the user's latest actual request.** Keep the user's own wording where possible, refresh the section whenever the user changes, corrects, or adds to the request, and never leave stale or superseded wording.

If an existing task is already active, do not silently replace or discard it. Continue it when appropriate or preserve its progress before handling another requested task.

### B. During Development

1.  Update task progress after meaningful milestones.
2.  Record actual implementation details and keep acceptance criteria accurate.
3.  Update the Files Changed table with every directly changed file and its current state.
4.  Record important technical discoveries and new decisions that affect future development.
5.  Update verification results only from commands or checks actually performed.
6.  Record blockers immediately and distinguish them from potential risks.
7.  Keep the Next Action accurate and self-contained for a future agent.
8.  Update the Last Updated timestamp and agent name after meaningful work or handoff.
9.  Never claim successful implementation without verification.
10. When the user refines or corrects the request mid-task, update the Requested Changes section immediately so it shows the current request, not the original or stale wording.

### C. After Implementation

Once implementation is finished:

1.  Verify the requested functionality with the smallest relevant checks.
2.  Run relevant type checks, builds, and tests; if skipped, state why or that they were not run.
3.  Record actual verification results and any failures in the task section.
4.  Update the Implementation Details and Files Changed sections.
5.  Update Commit and Push Status; never invent a commit or push.
6.  Set the task status to `IN_REVIEW` in both Active Task and Pending Tasks Queue.
7.  Set the overall project status to `IN_REVIEW`.
8.  Update the exact Next Action to describe the user-review step and no-commit/no-push constraint.
9.  Inform the user that implementation is ready for review.

**IMPORTANT:** Do not automatically mark tasks as `COMPLETE`. The user manually confirms completion.

### D. When the User Approves a Task

When the user manually confirms that a task is complete:

1.  Remove the completed task from Active Task.
2.  Remove its task-specific implementation details and completed acceptance checklist.
3.  Remove obsolete modified-file records that belong only to that completed task.
4.  Remove its entry from the Pending Tasks Queue.
5.  Remove resolved blockers and outdated progress notes.
6.  Preserve important technical decisions in the appropriate permanent documentation.
7.  Update the overall project status.
8.  Identify the next pending task or set the Empty State.
9.  Update the exact Next Action.

**Never move completed tasks into a permanent history section.**

### E. When Switching AI Agents

Before ending a session or handing work to another agent:

1.  Save the latest confirmed progress.
2.  Record incomplete implementation steps.
3.  Record unresolved issues and blockers.
4.  Update the Files Changed table.
5.  Update verification results.
6.  Update the active agent information.
7.  Write the exact next action.
8.  Update the Last Updated timestamp.

Another AI agent must be able to continue without requiring the previous conversation.

Another AI agent must be able to continue without requiring the previous
conversation.

------------------------------------------------------------------------

## 12. Context Cleanup and Maintenance Rules

This file is temporary working memory, not a permanent project database.

Follow these rules strictly:

1.  Keep the file concise and relevant.
2.  Never accumulate completed tasks.
3.  Never create a completed-task history.
4.  Never remove unfinished tasks.
5.  Never remove information needed to continue unfinished work.
6.  Remove outdated progress notes.
7.  Remove resolved blockers.
8.  Remove obsolete technical information.
9.  Preserve important architectural decisions.
10. Do not duplicate README, PLAN, ARCHITECTURE, or technical
    specifications.
11. Never store passwords, API keys, access tokens, or secrets.
12. Update the Last Updated timestamp after meaningful changes.
13. Keep the file ready for the next AI agent.
14. Do not invent project information or implementation status.
15. Prefer verified repository state over assumptions from previous
    conversations.

### Important Information Preservation Rule

Before removing any information, determine whether it is still necessary
for unfinished or future work.

If information is important permanent project knowledge, preserve it in
the appropriate permanent project documentation file rather than keeping
it in this temporary context file.

------------------------------------------------------------------------

## 13. Empty State

When there is no active or pending work, maintain this state:

-   **Overall Status:** IDLE
-   **Active Task:** None
-   **Pending Tasks:** None
-   **Current Focus:** Awaiting user instructions
-   **Blockers:** None
-   **Next Action:** Await the next user instruction.

Do not invent tasks, automatically start development, or create
unnecessary work.

------------------------------------------------------------------------

## 14. Final Operating Principles

Every AI agent must follow these principles:

-   **Context First:** Read and update this file before starting work.
-   **Inspect First:** Verify existing code before making changes.
-   **Task Tracking:** Register every new task before implementation.
-   **One Scope at a Time:** Work only on the requested task unless
    instructed otherwise.
-   **Security First:** Never compromise authentication, authorization,
    or data protection.
-   **Verify Everything:** Never claim success without actual
    verification.
-   **Preserve Decisions:** Do not silently change established
    architecture.
-   **Clean Context:** Remove completed task details after user
    approval.
-   **Handoff Ready:** Always leave clear instructions for the next AI
    agent.
-   **User Control:** The user decides when a task is officially
    complete.

------------------------------------------------------------------------

**END OF AI AGENT CONTEXT**
