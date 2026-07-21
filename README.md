# Next Play Stageboard

A production-style task board built for the Next Play software engineering assessment. Stageboard combines a game-studio-inspired interface with anonymous Supabase sessions, owner-scoped persistence, optimistic interactions, and accessible drag-and-drop.

## Highlights

- Create, edit, delete, reorder, and move tasks across four workflow stages.
- Pointer, touch, and keyboard drag-and-drop with a viewport-level drag preview.
- Anonymous guest sessions that persist separately for each browser profile.
- User-owned labels as the single categorization system, with reusable colors and many-to-many task assignment.
- Optimistic mutations with exact rollback when persistence fails.
- Row Level Security policies that restrict every task to its owning user.
- Responsive desktop and mobile layouts with loading, empty, and error states.
- Accessible dialogs, focus management, live-region feedback, and reduced-motion support.
- Focused success feedback that dismisses automatically while errors remain actionable.

## Tech stack

- React 19 and TypeScript
- Vite 8
- Supabase Auth and Postgres
- dnd-kit
- Vitest and Testing Library
- Plain CSS with a custom responsive design system

## Architecture

```mermaid
flowchart LR
  Browser["Browser profile"] --> Auth["Supabase anonymous auth"]
  Auth --> Session["Authenticated guest session"]
  Session --> Board["React task board"]
  Board --> Controller["Optimistic board controller"]
  Controller --> Repository["Owner-scoped task repository"]
  Repository --> RLS["Tasks + labels + Row Level Security"]
  RLS --> Repository
  Repository --> Controller
```

The browser creates one anonymous Supabase user on its first visit and stores that session locally. A different browser profile or cleared site storage creates a different guest identity. The frontend always supplies the current user ID, while database policies independently enforce `auth.uid() = user_id` for reads and writes.

Labels are the board's single task-categorization system and follow the same ownership model. Each anonymous user owns a private set of reusable label definitions in `public.labels`; `public.task_labels` connects those definitions to tasks only when both records belong to the active user. Renaming or recoloring a label updates it everywhere, the first assigned label supplies the card accent, and deleting a label cascades only its assignments while leaving every task intact.

## Local setup

### Prerequisites

- Node.js 20.19 or newer
- pnpm 11.9.0 (declared through Corepack in `package.json`)
- A Supabase project

### 1. Install dependencies

```bash
corepack enable
pnpm install --frozen-lockfile
```

### 2. Configure Supabase

In the Supabase dashboard:

1. Open **Authentication** settings and enable **Allow anonymous sign-ins**.
2. Apply the SQL files in [`supabase/migrations`](supabase/migrations) in timestamp order.
3. Copy the project URL and publishable key from the project's API settings.

If the Supabase CLI is already configured, the migrations can instead be applied to a linked project:

```bash
supabase link --project-ref <project-ref>
supabase db push --dry-run
supabase db push
```

### 3. Add local environment values

```bash
cp .env.example .env.local
```

Update `.env.local`:

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_public_key
```

Only use a Supabase publishable key in the browser. Secret and service-role keys are rejected by the client and must never be committed.

### 4. Start the app

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

## Preview states

The following local URLs make non-data states easy to review:

- Loading: `http://localhost:5173/?state=loading`
- Empty board: `http://localhost:5173/?state=empty`

## Available commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm test` | Run the Vitest suite |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm typecheck` | Run TypeScript project checks |
| `pnpm lint` | Run ESLint |
| `pnpm build` | Create the production build in `dist/` |

## Security model

The database migrations:

- enable RLS on `public.tasks`;
- enable RLS on `public.labels` and `public.task_labels`;
- grant CRUD operations only to the `authenticated` role;
- scope select, insert, update, and delete policies to `(select auth.uid()) = user_id`;
- require both `USING` and `WITH CHECK` ownership predicates for updates;
- revoke task-table access from the unauthenticated `anon` role;
- require ownership of both a task and label before creating an assignment;
- keep the timestamp trigger as `security invoker` and revoke public execution.

The frontend uses a publishable browser key. Authorization does not depend on hidden client credentials.

## Interaction model

Task mutations update the local board immediately. The repository then writes to Supabase:

- successful writes reconcile the optimistic state with the stored row;
- failed edits and deletes restore the previous task snapshot;
- failed moves restore the exact previous lane and position;
- successful movement feedback fades after one second;
- errors remain visible until dismissed.

The drag layer is rendered outside the scrollable lanes, so the active card remains attached to the pointer across columns and outside the board. Keyboard users can focus a task's move handle, press <kbd>Space</kbd>, move with the arrow keys, and press <kbd>Space</kbd> again to drop.

## Project structure

```text
src/
  app/                 startup, loading, and error orchestration
  features/auth/       anonymous-session bootstrap
  features/board/      board model, controller, columns, and drag behavior
  features/labels/     label types, persistence, management, picker, and chips
  features/tasks/      task cards, dialogs, validation, and repository
  lib/supabase/        browser client and generated database types
  styles/              visual system and responsive states
supabase/migrations/   schema, privileges, indexes, and RLS policies
```

## Deployment

Cloudflare Workers Builds can deploy the Vite output directly from the repository root.

- Build command: `pnpm build`
- Deploy command: `pnpm exec wrangler deploy`
- Static asset directory: `dist`
- Production branch: `main`
- Required environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

For a public production deployment, add bot protection for anonymous sign-ups and a scheduled cleanup policy for abandoned anonymous users.

## Verification

The repository currently includes 85 automated tests covering startup, auth bootstrap, browser-key safety, validation, CRUD persistence, optimistic rollback, label assignment and recovery, board movement and ranking, multi-label filtering, dialogs, notices, label management, and accessible drag behavior.

Run the complete local gate with:

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

## Author

Justin He
