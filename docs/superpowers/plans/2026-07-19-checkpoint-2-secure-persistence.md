# Checkpoint 2 Secure Persistence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace fixture startup with a persistent, anonymously authenticated Supabase task board whose rows are isolated per guest by database-enforced RLS.

**Architecture:** The browser creates or restores one anonymous Supabase session, then a typed repository loads that identity's ordered tasks. React owns only the startup state machine; authentication and persistence remain framework-independent functions with narrow interfaces so they can be unit-tested and reused by the CRUD checkpoint.

**Tech Stack:** React 19, TypeScript 5.9, Vite, Vitest, Testing Library, `@supabase/supabase-js` v2, PostgreSQL, Supabase Auth, Supabase RLS

## Global Constraints

- Use Supabase Free Tier for authentication and persistence.
- Use only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the browser.
- Never expose or commit a Supabase service-role or secret key.
- Keep the confidential assessment PDF local and out of the public repository.
- Preserve `?state=loading` and `?state=empty` as deterministic checkpoint previews.
- Keep create, edit, delete, and drag controls disabled until Checkpoint 3.
- Work inline in the current checkout because Justin already approved this checkpoint workflow.

---

### Task 1: Supabase configuration and anonymous session bootstrap

**Files:**
- Create: `.env.example`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/client.test.ts`
- Create: `src/features/auth/ensureAnonymousSession.ts`
- Create: `src/features/auth/ensureAnonymousSession.test.ts`
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`

**Interfaces:**
- Produces: `readSupabaseConfig(env): SupabaseConfig | null`
- Produces: `getSupabaseClient(): SupabaseClient<Database>`
- Produces: `ensureAnonymousSession(client): Promise<{ userId: string }>`

- [x] **Step 1: Install the browser client**

Run: `pnpm add @supabase/supabase-js@^2`

Expected: `package.json` and `pnpm-lock.yaml` record the v2 client.

- [x] **Step 2: Write failing configuration tests**

```ts
it('returns a validated public configuration', () => {
  expect(readSupabaseConfig({
    VITE_SUPABASE_URL: 'https://example.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
  })).toEqual({
    url: 'https://example.supabase.co',
    publishableKey: 'sb_publishable_example',
  })
})

it('rejects missing browser configuration', () => {
  expect(readSupabaseConfig({})).toBeNull()
})
```

- [x] **Step 3: Run the configuration tests and verify RED**

Run: `pnpm test src/lib/supabase/client.test.ts`

Expected: FAIL because `readSupabaseConfig` does not exist.

- [x] **Step 4: Implement lazy browser-client creation**

```ts
export function readSupabaseConfig(env: SupabaseEnvironment): SupabaseConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim()
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  return url && publishableKey ? { url, publishableKey } : null
}

export function getSupabaseClient(): SupabaseClient<Database> {
  const config = readSupabaseConfig(import.meta.env)
  if (!config) throw new SupabaseConfigurationError()
  return cachedClient ??= createClient<Database>(config.url, config.publishableKey)
}
```

- [x] **Step 5: Run the configuration tests and verify GREEN**

Run: `pnpm test src/lib/supabase/client.test.ts`

Expected: PASS.

- [x] **Step 6: Write failing session-bootstrap tests**

```ts
it('reuses an existing session without creating another guest', async () => {
  const client = authClientWithSession('guest-1')
  await expect(ensureAnonymousSession(client)).resolves.toEqual({ userId: 'guest-1' })
  expect(client.auth.signInAnonymously).not.toHaveBeenCalled()
})

it('creates a guest when no session exists', async () => {
  const client = authClientWithoutSession('guest-2')
  await expect(ensureAnonymousSession(client)).resolves.toEqual({ userId: 'guest-2' })
  expect(client.auth.signInAnonymously).toHaveBeenCalledOnce()
})
```

- [x] **Step 7: Run the session tests and verify RED**

Run: `pnpm test src/features/auth/ensureAnonymousSession.test.ts`

Expected: FAIL because `ensureAnonymousSession` does not exist.

- [x] **Step 8: Implement the session bootstrap**

```ts
export async function ensureAnonymousSession(client: AnonymousAuthClient) {
  const { data, error } = await client.auth.getSession()
  if (error) throw new AnonymousSessionError('restore', error)
  if (data.session) return { userId: data.session.user.id }

  const signInResult = await client.auth.signInAnonymously()
  if (signInResult.error || !signInResult.data.user) {
    throw new AnonymousSessionError('create', signInResult.error)
  }
  return { userId: signInResult.data.user.id }
}
```

- [x] **Step 9: Run both focused suites and commit**

Run: `pnpm test src/lib/supabase/client.test.ts src/features/auth/ensureAnonymousSession.test.ts`

Expected: PASS.

Commit: `feat: bootstrap anonymous Supabase sessions`

---

### Task 2: Task schema, RLS, and typed repository

**Files:**
- Create: `supabase/migrations/20260719000000_create_tasks.sql`
- Create: `src/lib/supabase/database.types.ts`
- Create: `src/features/tasks/taskRepository.ts`
- Create: `src/features/tasks/taskRepository.test.ts`
- Modify: `src/features/board/types.ts`
- Modify: `src/features/board/fixtureTasks.ts`

**Interfaces:**
- Consumes: `Database` and a configured Supabase client.
- Produces: `createTaskRepository(client): { list(): Promise<Task[]> }`
- Produces: ordered `Task` objects with camel-case UI fields mapped from snake-case database rows.

- [x] **Step 1: Write the SQL migration**

Create `public.tasks` with UUID identity, title, description, constrained status and priority, nullable due date, constrained game-production discipline, position, owner, and timestamps. Enable RLS and add four policies scoped `to authenticated` using `(select auth.uid()) = user_id`; update must include both `using` and `with check`. Add indexes on `user_id` and `(user_id, status, position)` plus an `updated_at` trigger.

- [x] **Step 2: Verify the SQL security contract**

Run:

```bash
rg -n "enable row level security|for select|for insert|for update|for delete|auth.uid\(\)|with check" supabase/migrations/20260719000000_create_tasks.sql
```

Expected: RLS, all four operations, owner checks, and update/insert `with check` clauses are present.

- [x] **Step 3: Write failing repository mapping tests**

```ts
it('loads rows in board order and maps database names', async () => {
  const client = clientReturning([taskRow])
  await expect(createTaskRepository(client).list()).resolves.toEqual([task])
  expect(client.from).toHaveBeenCalledWith('tasks')
  expect(order).toHaveBeenCalledWith('position', { ascending: true })
})

it('surfaces a useful task-loading error', async () => {
  const client = clientFailing('network unavailable')
  await expect(createTaskRepository(client).list()).rejects.toThrow(
    'Unable to load the production board',
  )
})
```

- [x] **Step 4: Run the repository tests and verify RED**

Run: `pnpm test src/features/tasks/taskRepository.test.ts`

Expected: FAIL because the repository does not exist.

- [x] **Step 5: Add database types and minimal repository implementation**

```ts
export function createTaskRepository(client: TaskQueryClient): TaskRepository {
  return {
    async list() {
      const { data, error } = await client
        .from('tasks')
        .select('*')
        .order('status', { ascending: true })
        .order('position', { ascending: true })
        .order('created_at', { ascending: true })

      if (error) throw new TaskRepositoryError('load', error)
      return (data ?? []).map(mapTaskRow)
    },
  }
}
```

- [x] **Step 6: Run repository and existing board tests and verify GREEN**

Run: `pnpm test src/features/tasks/taskRepository.test.ts src/features/board`

Expected: PASS.

- [x] **Step 7: Commit**

Commit: `feat: add RLS-protected task repository`

---

### Task 3: Live board startup and recovery states

**Files:**
- Create: `src/app/loadTaskBoard.ts`
- Create: `src/app/loadTaskBoard.test.ts`
- Create: `src/app/ErrorBoard.tsx`
- Modify: `src/app/App.tsx`
- Modify: `src/app/App.test.tsx`
- Modify: `src/features/board/Board.tsx`
- Modify: `src/styles/global.css`

**Interfaces:**
- Consumes: `getSupabaseClient`, `ensureAnonymousSession`, and `createTaskRepository`.
- Produces: `loadTaskBoard(): Promise<{ tasks: Task[]; userId: string }>`.
- Produces: React startup states `loading | ready | error` with retry.

- [ ] **Step 1: Write failing orchestration tests**

```ts
it('authenticates before loading tasks', async () => {
  const events: string[] = []
  const result = await loadTaskBoard({ ensureSession, listTasks })
  expect(events).toEqual(['session', 'tasks'])
  expect(result).toEqual({ userId: 'guest-1', tasks })
})
```

- [ ] **Step 2: Run orchestration tests and verify RED**

Run: `pnpm test src/app/loadTaskBoard.test.ts`

Expected: FAIL because `loadTaskBoard` does not exist.

- [ ] **Step 3: Implement a shared in-flight loader**

The loader must authenticate first, list tasks second, and reuse one in-flight promise so React Strict Mode cannot create duplicate anonymous identities during development.

- [ ] **Step 4: Run orchestration tests and verify GREEN**

Run: `pnpm test src/app/loadTaskBoard.test.ts`

Expected: PASS, including one-call coverage for concurrent invocations.

- [ ] **Step 5: Write failing app-state tests**

```ts
it('loads the authenticated guest board', async () => {
  render(<App loadBoard={() => Promise.resolve({ userId: 'guest-1', tasks: [] })} />)
  expect(screen.getByRole('status', { name: /synchronizing/i })).toBeInTheDocument()
  expect(await screen.findAllByText(/clear lane/i)).toHaveLength(4)
})

it('shows a recoverable startup error', async () => {
  render(<App loadBoard={() => Promise.reject(new Error('network unavailable'))} />)
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not sync/i)
  expect(screen.getByRole('button', { name: /retry/i })).toBeEnabled()
})
```

- [ ] **Step 6: Run app tests and verify RED**

Run: `pnpm test src/app/App.test.tsx`

Expected: FAIL because `App` does not accept a loader or render live startup states.

- [ ] **Step 7: Implement live startup, status copy, and retry**

Default startup renders `LoadingBoard`, then the Supabase-backed board. The utility bar changes from `LOCAL PREVIEW / FIXTURE DATA` to `GUEST SESSION / CLOUD SYNC`; failures render a branded inline recovery panel with the original error message and a Retry button. Preview query states remain deterministic and never call Supabase.

- [ ] **Step 8: Run the app suite and verify GREEN**

Run: `pnpm test src/app/App.test.tsx src/app/loadTaskBoard.test.ts`

Expected: PASS with no React act warnings.

- [ ] **Step 9: Commit**

Commit: `feat: load guest boards from Supabase`

---

### Task 4: Real-project connection and isolation verification

**Files:**
- Create locally, never commit: `.env.local`
- Modify if needed: `README.md`

**Interfaces:**
- Consumes: Justin's Supabase project URL and publishable/anon browser key.
- Produces: one working guest board per browser storage profile, isolated by RLS.

- [ ] **Step 1: Request the public project credentials**

Ask for exactly:

```text
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<public-value>
```

Accept the legacy `anon` browser key if the project does not offer a publishable key. Reject any `service_role`, `secret`, or `sb_secret_` key.

- [ ] **Step 2: Apply the migration and enable anonymous sign-ins**

Run the migration in the Supabase SQL editor, then enable **Authentication > Providers > Anonymous Sign-Ins** in the dashboard.

- [ ] **Step 3: Verify session persistence and empty state**

Load the app, capture the anonymous user ID, refresh, and confirm the same ID remains and the empty four-column board renders.

- [ ] **Step 4: Verify RLS with two guest sessions**

Use two isolated browser contexts. Insert one temporary row through each context's authenticated client, confirm each context selects only its own row, confirm cross-user update/delete attempts affect zero rows, then delete each context's own temporary row.

- [ ] **Step 5: Run full checkpoint verification**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`

Expected: all commands pass.

Run desktop and mobile browser smoke tests for default, `?state=loading`, and `?state=empty`; expected: no console errors, no page-level horizontal overflow, and all four accessible workflow regions.

- [ ] **Step 6: Stop for Justin's manual checkpoint review**

Provide the local review URL, summarize the configured Supabase steps, and do not begin Checkpoint 3 until approval.
