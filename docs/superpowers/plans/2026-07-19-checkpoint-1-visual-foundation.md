# Checkpoint 1 Visual Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a locally runnable, responsive game-studio production board using representative fixture tasks so the visual direction can be manually approved before Supabase integration.

**Architecture:** A Vite React and TypeScript single-page application renders a fixture-backed board through small domain selectors and focused presentational components. Vitest and Testing Library verify model calculations and accessible board structure; Playwright verifies desktop and mobile rendering with no browser console errors.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, Phosphor Icons, Fontsource Space Grotesk and JetBrains Mono, CSS design tokens, Playwright for smoke verification.

## Global Constraints

- Use Supabase Free Tier for authentication and persistence in later checkpoints; Checkpoint 1 uses fixture data only.
- Use GitHub for version control and submission sharing.
- Host the final frontend on Netlify or Cloudflare Pages because a Vercel account is not currently available.
- Never expose or commit a Supabase service-role key.
- Keep the confidential assessment PDF local and out of the public repository.
- Name the final submission `justin_he_task_manager_assessment.pdf`.
- Use one dark command-center theme with electric cyan as the single interactive accent.
- Keep production files focused and avoid a custom backend.

---

### Task 1: Project Toolchain and Test Harness

**Files:**
- Create: `next-play-sde-assessment/package.json`
- Create: `next-play-sde-assessment/index.html`
- Create: `next-play-sde-assessment/tsconfig.json`
- Create: `next-play-sde-assessment/tsconfig.app.json`
- Create: `next-play-sde-assessment/tsconfig.node.json`
- Create: `next-play-sde-assessment/vite.config.ts`
- Create: `next-play-sde-assessment/eslint.config.js`
- Create: `next-play-sde-assessment/.gitignore`
- Create: `next-play-sde-assessment/src/test/setup.ts`
- Create: generated `next-play-sde-assessment/pnpm-lock.yaml`

**Interfaces:**
- Consumes: Node 24 and pnpm 11 from the bundled workspace runtime.
- Produces: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `pnpm dev` commands used by every later task.

- [ ] **Step 1: Add the package manifest and tool configuration**

Use this script contract in `package.json`:

```json
{
  "name": "next-play-production-board",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc -b --pretty false"
  },
  "dependencies": {
    "@fontsource-variable/jetbrains-mono": "latest",
    "@fontsource-variable/space-grotesk": "latest",
    "@phosphor-icons/react": "latest",
    "react": "latest",
    "react-dom": "latest"
  },
  "devDependencies": {
    "@eslint/js": "latest",
    "@testing-library/jest-dom": "latest",
    "@testing-library/react": "latest",
    "@testing-library/user-event": "latest",
    "@types/react": "latest",
    "@types/react-dom": "latest",
    "@vitejs/plugin-react": "latest",
    "eslint": "latest",
    "eslint-plugin-react-hooks": "latest",
    "eslint-plugin-react-refresh": "latest",
    "globals": "latest",
    "jsdom": "latest",
    "typescript": "latest",
    "typescript-eslint": "latest",
    "vite": "latest",
    "vitest": "latest"
  }
}
```

Configure Vite with the React plugin and `test.environment = 'jsdom'`, `test.setupFiles = './src/test/setup.ts'`, and `test.css = true`. Configure TypeScript for strict JSX compilation with no emit. Configure ESLint with the current TypeScript, hooks, and Vite refresh recommended rule sets. Ignore `dist`, `node_modules`, `.env*`, the confidential assessment PDF, Playwright screenshots, and coverage artifacts in `.gitignore`.

- [ ] **Step 2: Install dependencies**

Run:

```bash
PATH=/Users/justin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/justin/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:$PATH pnpm install
```

Expected: dependency installation exits 0 and creates `pnpm-lock.yaml`.

- [ ] **Step 3: Verify the empty harness**

Run:

```bash
PATH=/Users/justin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/justin/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:$PATH pnpm test
```

Expected: Vitest exits 1 with "No test files found". This confirms the harness is active before production modules exist.

- [ ] **Step 4: Commit the toolchain**

```bash
git add next-play-sde-assessment/package.json next-play-sde-assessment/index.html next-play-sde-assessment/tsconfig*.json next-play-sde-assessment/vite.config.ts next-play-sde-assessment/eslint.config.js next-play-sde-assessment/.gitignore next-play-sde-assessment/src/test/setup.ts next-play-sde-assessment/pnpm-lock.yaml
git commit -m "build: scaffold Next Play board frontend"
```

---

### Task 2: Board Domain Model

**Files:**
- Create: `next-play-sde-assessment/src/features/board/types.ts`
- Create: `next-play-sde-assessment/src/features/board/boardModel.test.ts`
- Create: `next-play-sde-assessment/src/features/board/boardModel.ts`
- Create: `next-play-sde-assessment/src/features/board/fixtureTasks.ts`

**Interfaces:**
- Consumes: no application modules.
- Produces: `Task`, `TaskStatus`, `TaskPriority`, `BoardColumnDefinition`, `BOARD_COLUMNS`, `groupTasksByStatus(tasks)`, `getDueState(task, today)`, `deriveBoardStats(tasks, today)`, and `fixtureTasks`.

- [ ] **Step 1: Define the task and column types**

```ts
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'
export type TaskPriority = 'low' | 'normal' | 'high'

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  discipline: 'Art' | 'Audio' | 'Design' | 'Engineering' | 'QA'
}

export interface BoardColumnDefinition {
  id: TaskStatus
  title: string
  code: string
  description: string
}

export type DueState = 'none' | 'overdue' | 'soon' | 'scheduled' | 'complete'

export interface BoardStats {
  total: number
  completed: number
  atRisk: number
  completionPercent: number
}
```

- [ ] **Step 2: Write the failing board-model tests**

```ts
import { describe, expect, it } from 'vitest'
import type { Task } from './types'
import { deriveBoardStats, getDueState, groupTasksByStatus } from './boardModel'

const tasks: Task[] = [
  { id: '1', title: 'Late', description: '', status: 'todo', priority: 'high', dueDate: '2026-07-18', discipline: 'QA' },
  { id: '2', title: 'Soon', description: '', status: 'in_progress', priority: 'normal', dueDate: '2026-07-20', discipline: 'Design' },
  { id: '3', title: 'Done', description: '', status: 'done', priority: 'low', dueDate: '2026-07-10', discipline: 'Audio' },
]

describe('board model', () => {
  it('groups every task into its workflow status', () => {
    const grouped = groupTasksByStatus(tasks)
    expect(grouped.todo.map((task) => task.id)).toEqual(['1'])
    expect(grouped.in_progress.map((task) => task.id)).toEqual(['2'])
    expect(grouped.in_review).toEqual([])
    expect(grouped.done.map((task) => task.id)).toEqual(['3'])
  })

  it('treats completed work as complete even when its due date passed', () => {
    expect(getDueState(tasks[2], new Date('2026-07-19T12:00:00'))).toBe('complete')
  })

  it('derives completion and risk statistics', () => {
    expect(deriveBoardStats(tasks, new Date('2026-07-19T12:00:00'))).toEqual({
      total: 3,
      completed: 1,
      atRisk: 2,
      completionPercent: 33,
    })
  })
})
```

- [ ] **Step 3: Run the model test and verify RED**

Run: `pnpm test src/features/board/boardModel.test.ts`

Expected: FAIL because `./boardModel` does not exist.

- [ ] **Step 4: Implement the minimal model**

Define `BOARD_COLUMNS` in workflow order. `groupTasksByStatus` returns all four keys even when empty. `getDueState` returns `complete` for done tasks, `none` for no date, `overdue` before today, `soon` within two calendar days, and `scheduled` otherwise. `deriveBoardStats` counts overdue and soon tasks as at risk and rounds the completion percentage to an integer.

- [ ] **Step 5: Add eight representative fixture tasks**

Use game-production work such as controller tuning, combat telemetry, VFX review, environment audio, and regression verification. Generate due dates relative to today so overdue and due-soon states remain visible whenever the checkpoint is reviewed. Include at least one empty column only in the dedicated component test, not in the main fixture board.

- [ ] **Step 6: Run the model test and verify GREEN**

Run: `pnpm test src/features/board/boardModel.test.ts`

Expected: 3 tests pass.

- [ ] **Step 7: Commit the model**

```bash
git add next-play-sde-assessment/src/features/board
git commit -m "feat: add fixture-backed board model"
```

---

### Task 3: Accessible Board Shell and Game-Studio Visual System

**Files:**
- Create: `next-play-sde-assessment/src/app/App.test.tsx`
- Create: `next-play-sde-assessment/src/app/App.tsx`
- Create: `next-play-sde-assessment/src/features/board/Board.test.tsx`
- Create: `next-play-sde-assessment/src/features/board/Board.tsx`
- Create: `next-play-sde-assessment/src/features/board/BoardHeader.tsx`
- Create: `next-play-sde-assessment/src/features/board/BoardColumn.tsx`
- Create: `next-play-sde-assessment/src/features/tasks/TaskCard.tsx`
- Create: `next-play-sde-assessment/src/main.tsx`
- Create: `next-play-sde-assessment/src/styles/global.css`

**Interfaces:**
- Consumes: `Task`, `BoardColumnDefinition`, `BOARD_COLUMNS`, `groupTasksByStatus`, `getDueState`, `deriveBoardStats`, and `fixtureTasks` from Task 2.
- Produces: `App`, `Board({ tasks, today? })`, `BoardHeader({ stats })`, `BoardColumn({ column, tasks, today })`, and `TaskCard({ task, today })`.

- [ ] **Step 1: Write the failing application tests**

```tsx
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('presents the production board and all four workflow columns', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /launch readiness/i })).toBeInTheDocument()
    const board = screen.getByLabelText(/launch readiness task board/i)
    expect(within(board).getByRole('region', { name: /to do/i })).toBeInTheDocument()
    expect(within(board).getByRole('region', { name: /in progress/i })).toBeInTheDocument()
    expect(within(board).getByRole('region', { name: /in review/i })).toBeInTheDocument()
    expect(within(board).getByRole('region', { name: /done/i })).toBeInTheDocument()
  })

  it('shows a clear empty state for a column without tasks', () => {
    render(<Board tasks={[]} today={new Date('2026-07-19T12:00:00')} />)
    expect(screen.getAllByText(/clear lane/i)).toHaveLength(4)
  })
})
```

Import `Board` from `../features/board/Board` in the test.

- [ ] **Step 2: Run the application test and verify RED**

Run: `pnpm test src/app/App.test.tsx`

Expected: FAIL because the application components do not exist.

- [ ] **Step 3: Implement the semantic component tree**

`App` renders `Board` with `fixtureTasks`. `Board` derives grouped tasks and stats, then renders a top utility bar, project header, four column regions, and a compact footer hint. `BoardHeader` renders the product identity `NEXT PLAY / STAGEBOARD`, project title `Launch Readiness`, sprint context, total tickets, at-risk count, completed count, percentage, a search-shaped visual control marked as unavailable in this checkpoint, and a `New task` button marked as unavailable in this checkpoint. `BoardColumn` renders its count, description, task list, and a `Clear lane` empty state. `TaskCard` renders discipline, priority, title, short description, due state, and a drag handle with a clear accessible label.

- [ ] **Step 4: Implement the visual tokens and responsive layout**

Use these root tokens in `global.css`:

```css
:root {
  font-family: 'Space Grotesk Variable', system-ui, sans-serif;
  color: #f4f7fb;
  background: #080b0f;
  --bg: #080b0f;
  --surface: #0d1218;
  --surface-raised: #131a22;
  --line: rgba(156, 178, 198, 0.15);
  --line-strong: rgba(156, 178, 198, 0.28);
  --text: #f4f7fb;
  --muted: #8b99a8;
  --accent: #43e7ff;
  --accent-soft: rgba(67, 231, 255, 0.12);
  --warning: #ffbd59;
  --danger: #ff6b6b;
  --success: #66e39a;
  --radius: 12px;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
}
```

Apply a subtle two-layer grid texture to the page background, a 72px utility bar, a compact project header, and a four-column CSS grid using `repeat(4, minmax(260px, 1fr))`. Keep controls and cards on one radius system. Use cyan only for interactive focus and key action emphasis. Use semantic warning, danger, and success colors only for status data. Clamp task descriptions to two lines. Add hover lift and entrance transitions, and disable them under `prefers-reduced-motion: reduce`.

At widths below 920px, make the board an overflow-x row with columns between 285px and 86vw, collapse the statistics labels, and stack the project title above actions. At widths below 560px, reduce outer padding to 16px, hide nonessential sprint metadata, and keep a minimum 44px target size for buttons.

- [ ] **Step 5: Run component tests and verify GREEN**

Run: `pnpm test src/app/App.test.tsx src/features/board/boardModel.test.ts`

Expected: 5 tests pass with no accessibility-query failures.

- [ ] **Step 6: Run static verification**

Run:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

Expected: all three commands exit 0.

- [ ] **Step 7: Commit the visual shell**

```bash
git add next-play-sde-assessment/src next-play-sde-assessment/index.html
git commit -m "feat: build game-studio board foundation"
```

---

### Task 4: Browser and Responsive Checkpoint Verification

**Files:**
- Create temporarily: `/tmp/next-play-checkpoint-1-smoke.py`
- Create temporarily: `/tmp/next-play-checkpoint-1-desktop.png`
- Create temporarily: `/tmp/next-play-checkpoint-1-mobile.png`
- Modify only if verification finds a defect: the relevant file from Task 3.

**Interfaces:**
- Consumes: `pnpm dev --host 127.0.0.1` and the rendered application from Task 3.
- Produces: desktop and mobile visual evidence, console-error evidence, and the local review URL.

- [ ] **Step 1: Inspect the web testing helper contract**

Run:

```bash
python /Users/justin/.codex/skills/webapp-testing/scripts/with_server.py --help
```

Expected: usage describes `--server`, `--port`, and the child automation command.

- [ ] **Step 2: Write the smoke script**

The Playwright script must open `http://127.0.0.1:5173`, wait for `networkidle`, record console messages of type `error`, assert the `Launch Readiness` heading and four labeled regions, capture a 1440 by 1000 screenshot, resize to 390 by 844, reload, assert no horizontal page-level overflow, capture the mobile screenshot, and fail if any console errors were recorded.

- [ ] **Step 3: Run the browser smoke test**

Run the helper with the bundled Node path and server command:

```bash
python /Users/justin/.codex/skills/webapp-testing/scripts/with_server.py --server "PATH=/Users/justin/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/justin/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin:$PATH pnpm dev --host 127.0.0.1" --port 5173 -- python /tmp/next-play-checkpoint-1-smoke.py
```

Expected: the script exits 0, reports four regions, reports zero console errors, and produces both screenshots.

- [ ] **Step 4: Inspect screenshots and fix any visual defects**

Review both screenshots for clipped text, overlap, weak contrast, broken column widths, uncontrolled page overflow, inconsistent radii, and mobile action wrapping. If a defect is found, write the smallest failing component assertion where practical, run it RED, make the CSS or component fix, and rerun Task 3 Step 5 plus the smoke test.

- [ ] **Step 5: Run the complete checkpoint verification**

Run:

```bash
pnpm test
pnpm typecheck
pnpm lint
pnpm build
git diff --check
```

Expected: all tests pass, all static checks exit 0, the production build succeeds, and `git diff --check` prints nothing.

- [ ] **Step 6: Start the manual-review server**

Run `pnpm dev --host 127.0.0.1` in a persistent terminal session and leave it available at `http://127.0.0.1:5173/` while waiting for the user to approve Checkpoint 1.

