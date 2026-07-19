# Next Play Kanban Task Board Design

## Objective

Build a polished, responsive Kanban task board for the Next Play software development assessment. The product should feel like an internal game-studio production tool while remaining professional, readable, and fast to evaluate.

Success means a reviewer can open the live app, receive an anonymous guest session automatically, create and manage tasks, drag them between four workflow columns, refresh without losing data, and see a deliberately designed interface with clear loading, empty, and error states.

## Constraints

- Use Supabase Free Tier for authentication and persistence.
- Use GitHub for version control and submission sharing.
- Host the final frontend on Netlify or Cloudflare Pages because a Vercel account is not currently available.
- Keep the build within the assessment's 3 to 12 hour guidance.
- Never expose or commit a Supabase service-role key.
- Keep the confidential assessment PDF local and out of the public repository.
- Name the final submission `justin_he_task_manager_assessment.pdf`.

## Approaches Considered

### 1. Vite React frontend calling Supabase directly - selected

This is the smallest architecture that meets every required criterion. React and TypeScript support the interaction-heavy board, Supabase provides authentication and row-level authorization, and a static frontend deploys easily to Netlify or Cloudflare Pages. It also leaves the most time for design quality.

### 2. Next.js application with server routes

This would provide a server layer and a larger application framework, but the assessment does not require server rendering. It increases deployment and anonymous-session complexity without improving the core evaluation areas.

### 3. React frontend with a Go API

This would demonstrate backend breadth, but it duplicates capabilities already provided by Supabase and creates a second deployment target. It is not justified within the time limit.

## Architecture

The selected application is a single Vite React and TypeScript frontend. It uses the browser Supabase client with the public project URL and publishable key. Supabase Auth creates or restores an anonymous session. PostgreSQL stores tasks, and RLS enforces ownership with `user_id = auth.uid()`.

The frontend is divided into focused areas:

- `app`: application shell, providers, startup states, and routing boundary.
- `features/auth`: anonymous-session bootstrap and session status.
- `features/board`: board state, four workflow columns, filtering, and summary statistics.
- `features/tasks`: task card, create/edit detail surface, validation, and persistence actions.
- `lib/supabase`: configured browser client and generated database types.
- `styles`: global design tokens, typography, responsive rules, and motion preferences.

No custom backend is planned. Database operations live behind a small task repository interface so UI components do not depend directly on Supabase query details.

## Visual Direction

The interface should resemble a production dashboard used by a game-development team, not a game screen or novelty-themed todo list.

- Theme: dark command-center workspace with cool charcoal surfaces.
- Accent: one high-energy electric cyan used for selection, focus, and key actions.
- Status colors: restrained semantic accents for each workflow stage.
- Typography: a distinctive display face for major labels paired with a highly readable sans-serif for dense task content.
- Texture: subtle grid or noise treatment in the background, with no visual interference behind text.
- Cards: compact production tickets with priority, due date, and task metadata; consistent medium corner radius.
- Motion: purposeful hover, drag-lift, drop, modal, and loading transitions with reduced-motion support.
- Responsive behavior: four columns on wide screens and horizontal board scrolling on narrow screens, with task creation always reachable.

The header presents the project identity, search, filters, compact board statistics, and a single prominent task-creation action. The main board shows To Do, In Progress, In Review, and Done with strong hierarchy and useful empty states.

## Data Model

The initial `tasks` table contains:

- `id uuid primary key default gen_random_uuid()`
- `title text not null`
- `description text`
- `status text not null` constrained to `todo`, `in_progress`, `in_review`, or `done`
- `priority text not null default 'normal'` constrained to `low`, `normal`, or `high`
- `due_date date`
- `position integer not null default 0`
- `user_id uuid not null references auth.users(id)`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

Indexes cover `user_id`, `status`, and the common ordered-board query. RLS policies permit authenticated users to select, insert, update, and delete only rows whose `user_id` equals `auth.uid()`. Inserts also require the new row to belong to the active user.

Advanced activity data will be considered only after the core board is complete. It must not complicate the first schema checkpoint.

## User Flows

### Startup

1. Load the app and inspect the existing Supabase session.
2. If none exists, create an anonymous user.
3. Fetch only that user's tasks.
4. Render the board, or show a recoverable error state with retry.

### Create or edit a task

1. Open the task detail surface from the primary action or an existing card.
2. Enter a required title and optional description, priority, and due date.
3. Validate locally, submit to Supabase, and update the board.
4. Keep the form open with actionable feedback if persistence fails.

### Move a task

1. Lift a task with pointer, touch, or keyboard controls.
2. Show its target column and position visually.
3. Update local state immediately on drop.
4. Persist `status` and `position`.
5. Restore the prior state and notify the user if persistence fails.

### Filter the board

Search matches task titles. Priority and due-state filters combine with search. Summary counts reflect the full task set rather than the filtered view so the dashboard remains stable.

## Error and Edge-State Design

- Authentication loading uses a branded full-shell skeleton rather than a blank page.
- Empty boards explain the workflow and provide a create-task action.
- Empty columns have compact, status-specific prompts without competing with task cards.
- Network failures use a persistent inline notice with retry where recovery is possible.
- Failed optimistic moves roll back to the exact prior column and position.
- Long titles clamp visually but remain available in the detail surface.
- Invalid or past due dates receive clear semantic treatment without preventing valid task creation.
- Clearing browser storage creates a new anonymous identity, so prior anonymous tasks are not recoverable. This limitation is documented in the final submission.

## Testing Strategy

- Unit-test board selectors, filtering, summary counts, due-state calculation, and task validation.
- Component-test loading, empty, populated, and error states.
- Interaction-test task creation and movement using real board state with the persistence boundary substituted in tests.
- Verify the RLS schema manually with two separate anonymous sessions: each session can manage its own rows and cannot read or mutate the other's rows.
- Run type-checking, tests, linting, and the production build at every functional checkpoint.
- Use Playwright for desktop and mobile smoke tests, console-error checks, and checkpoint screenshots.

## Implementation Checkpoints

### Checkpoint 1 - Visual foundation

Scaffold the application, establish design tokens and typography, and build the responsive board shell with representative local fixture data. Verify the visual hierarchy, game-studio character, loading state, empty-column state, and mobile layout before connecting Supabase.

### Checkpoint 2 - Secure persistence

Add the SQL schema, anonymous authentication bootstrap, RLS policies, typed task repository, and live task loading. Verify isolation using two guest sessions.

### Checkpoint 3 - Core interactions

Add create, edit, delete, and drag-and-drop behavior with optimistic updates and rollback. Verify pointer, touch-sized controls, keyboard accessibility, and failure states.

### Checkpoint 4 - Differentiators

Add due-date indicators, search, priority filtering, and board statistics. Add an activity timeline only if the prior checkpoints are polished and stable.

### Checkpoint 5 - Submission

Run final responsive and security checks, deploy the live app, publish the GitHub repository without secrets or the confidential assessment, and create `justin_he_task_manager_assessment.pdf` with links, schema, setup instructions, features, tradeoffs, and screenshots.

## Acceptance Criteria

- A guest session is created automatically and persists across ordinary refreshes.
- Every user can access only their own tasks through enforced RLS.
- Tasks can be created, edited, deleted, reordered, and moved across all four columns.
- Required changes persist after refresh.
- Loading, empty, success, and error states are visible and intentional.
- The interface works on desktop and mobile-sized viewports.
- No secret key or confidential assessment file appears in the public repository.
- The live deployment, repository, SQL schema, and setup steps appear in the final PDF.
