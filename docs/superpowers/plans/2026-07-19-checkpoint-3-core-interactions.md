# Checkpoint 3 Core Interactions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the secured read-only board into a persistent task manager with create, edit, delete, pointer/touch drag-and-drop, keyboard movement, optimistic feedback, and exact local rollback on failure.

**Architecture:** Extend the existing typed task repository with owner-filtered mutations, then keep UI state in one `useTaskBoard` controller that snapshots before every optimistic change. Pure task validation and placement helpers remain independent of React; one accessible task dialog owns create/edit/delete flows, while `dnd-kit` supplies mouse, touch, and keyboard sensors for movement across the four existing lanes.

**Tech Stack:** React 19, TypeScript 5.9.3, Vite 8, Vitest, Testing Library, Supabase JS 2.110.7, `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0

## Global Constraints

- Use Supabase Free Tier and the existing anonymous session; do not add another backend.
- Keep every mutation owner-scoped with both RLS and an explicit `user_id` filter where the Data API permits it.
- Never expose or commit a Supabase service-role or secret key.
- Preserve `?state=loading` and `?state=empty` as deterministic, non-mutating previews.
- Keep search and priority filtering disabled until Checkpoint 4.
- Preserve the current game-studio visual direction, responsive horizontal lane rail, and reduced-motion support.
- Work inline in the current checkout and never stage Justin's separate design-spec edit.
- Stop after the complete Checkpoint 3 verification gate for Justin's manual review.

---

### Task 1: Typed task drafts, validation, and placement model

**Files:**
- Modify: `src/features/board/types.ts`
- Modify: `src/features/board/boardModel.ts`
- Modify: `src/features/board/boardModel.test.ts`
- Create: `src/features/tasks/taskValidation.ts`
- Create: `src/features/tasks/taskValidation.test.ts`

**Interfaces:**
- Produces: `TaskDraft`, `TaskPlacement`, and `TaskDraftErrors`.
- Produces: `validateTaskDraft(draft): TaskDraftErrors`.
- Produces: `moveTask(tasks, taskId, targetStatus, targetIndex): Task[]`.
- Produces: `changedPlacements(before, after): TaskPlacement[]`.

- [x] **Step 1: Write failing validation tests**

```ts
it('requires a trimmed title', () => {
  expect(validateTaskDraft(validDraft({ title: '   ' }))).toEqual({
    title: 'Enter a task title.',
  })
})

it('accepts optional description and a past due date', () => {
  expect(validateTaskDraft(validDraft({
    description: '',
    dueDate: '2026-07-01',
  }))).toEqual({})
})
```

- [x] **Step 2: Run validation tests and verify RED**

Run: `pnpm test src/features/tasks/taskValidation.test.ts`

Expected: FAIL because `taskValidation.ts` does not exist.

- [x] **Step 3: Add the draft contract and minimal validation**

```ts
export type TaskDraft = Omit<Task, 'id' | 'position'>
export type TaskDraftErrors = Partial<Record<'title' | 'description' | 'dueDate', string>>

export function validateTaskDraft(draft: TaskDraft): TaskDraftErrors {
  const errors: TaskDraftErrors = {}
  if (!draft.title.trim()) errors.title = 'Enter a task title.'
  if (draft.title.trim().length > 120) errors.title = 'Keep the title under 120 characters.'
  if (draft.description.trim().length > 500) {
    errors.description = 'Keep the description under 500 characters.'
  }
  return errors
}
```

- [x] **Step 4: Write failing move and changed-placement tests**

```ts
it('moves a task across lanes and normalizes both lanes', () => {
  const moved = moveTask(tasks, 'task-a', 'in_review', 1)
  expect(moved.find(({ id }) => id === 'task-a')).toMatchObject({
    status: 'in_review',
    position: 1,
  })
  expect(groupTasksByStatus(moved).todo.map(({ position }) => position)).toEqual([0])
  expect(groupTasksByStatus(moved).in_review.map(({ position }) => position)).toEqual([0, 1])
})

it('returns only rows whose persisted placement changed', () => {
  expect(changedPlacements(tasks, moveTask(tasks, 'task-a', 'done', 0)))
    .toEqual(expect.arrayContaining([
      { id: 'task-a', status: 'done', position: 0 },
    ]))
})
```

- [x] **Step 5: Run the board-model tests and verify RED**

Run: `pnpm test src/features/board/boardModel.test.ts`

Expected: FAIL because the placement helpers do not exist.

- [x] **Step 6: Implement deterministic movement**

Remove the active task, insert it at the clamped target index, normalize the source and destination lane positions to zero-based integers, and preserve the canonical lane ordering when flattening the result. Compare `id`, `status`, and `position` to produce the minimal persistence list.

- [x] **Step 7: Run focused tests and commit**

Run: `pnpm test src/features/tasks/taskValidation.test.ts src/features/board/boardModel.test.ts`

Expected: PASS.

Commit: `feat: model validated task interactions`

---

### Task 2: Owner-scoped Supabase mutations

**Files:**
- Modify: `src/features/tasks/taskRepository.ts`
- Modify: `src/features/tasks/taskRepository.test.ts`

**Interfaces:**
- Consumes: `TaskDraft`, `TaskPlacement`, and the existing `Database` type.
- Produces: `create(userId, draft, position): Promise<Task>`.
- Produces: `update(userId, taskId, draft): Promise<Task>`.
- Produces: `remove(userId, taskId): Promise<void>`.
- Produces: `persistPlacements(userId, placements): Promise<void>`.

- [ ] **Step 1: Write failing repository mutation tests**

Cover these exact query contracts:

```ts
expect(insert).toHaveBeenCalledWith(expect.objectContaining({
  title: 'Combat tutorial polish',
  user_id: 'guest-1',
}))

expect(update).toHaveBeenCalledWith(expect.not.objectContaining({ user_id: expect.anything() }))
expect(eq).toHaveBeenCalledWith('id', taskRow.id)
expect(eq).toHaveBeenCalledWith('user_id', 'guest-1')

expect(remove).toHaveBeenCalled()
expect(placementUpdate).toHaveBeenCalledWith({ status: 'done', position: 0 })
```

Also require operation-specific messages for create, update, delete, and move failures.

- [ ] **Step 2: Run repository tests and verify RED**

Run: `pnpm test src/features/tasks/taskRepository.test.ts`

Expected: FAIL because `TaskRepository` only exposes `list`.

- [ ] **Step 3: Implement create, update, delete, and placement writes**

Use `.insert(...).select('*').single()` for creation, `.update(...).eq('id', taskId).eq('user_id', userId).select('*').single()` for edits, and `.delete().eq('id', taskId).eq('user_id', userId).select('id').single()` for deletion. Persist only changed `{ status, position }` fields and never mutate `user_id` after creation.

- [ ] **Step 4: Run repository and auth suites and commit**

Run: `pnpm test src/features/tasks/taskRepository.test.ts src/features/auth src/lib/supabase`

Expected: PASS.

Commit: `feat: persist owner-scoped task mutations`

---

### Task 3: Optimistic board controller with rollback

**Files:**
- Create: `src/features/board/useTaskBoard.ts`
- Create: `src/features/board/useTaskBoard.test.tsx`

**Interfaces:**
- Consumes: initial `Task[]`, `userId`, and `TaskRepository`.
- Produces: `tasks`, `notice`, `isMutating`, `createTask`, `updateTask`, `deleteTask`, `moveTask`.
- Throws create/edit/delete errors back to the dialog while keeping board notices for move failures.

- [ ] **Step 1: Write failing optimistic create and edit tests**

```ts
it('shows an optimistic card and replaces it with the stored row', async () => {
  const promise = deferred<Task>()
  const { result } = renderHook(() => useTaskBoard(initial, 'guest-1', repository({ create: () => promise.promise })))
  act(() => void result.current.createTask(draft))
  expect(result.current.tasks.some(({ id }) => id.startsWith('optimistic-'))).toBe(true)
  await act(() => promise.resolve(storedTask))
  expect(result.current.tasks).toContainEqual(storedTask)
})

it('restores the prior task when an edit fails', async () => {
  await expect(result.current.updateTask('task-a', changedDraft)).rejects.toThrow()
  expect(result.current.tasks).toEqual(initial)
})
```

- [ ] **Step 2: Run controller tests and verify RED**

Run: `pnpm test src/features/board/useTaskBoard.test.tsx`

Expected: FAIL because the hook does not exist.

- [ ] **Step 3: Implement create/edit/delete snapshots and rollback**

Each mutation captures the current task array, applies the optimistic state synchronously, awaits the repository, and either reconciles the stored row or restores the snapshot before rethrowing. Reject overlapping operations while `isMutating` is true.

- [ ] **Step 4: Write failing move rollback test**

```ts
it('restores the exact board and reports a failed move', async () => {
  await act(async () => result.current.moveTask('task-a', 'done', 0))
  expect(result.current.tasks).toEqual(initial)
  expect(result.current.notice).toMatchObject({ tone: 'error' })
})
```

- [ ] **Step 5: Implement optimistic move persistence and verify GREEN**

Use the pure movement helper, persist `changedPlacements(before, after)`, retain the moved state on success, and restore the exact snapshot with an actionable notice on failure.

Run: `pnpm test src/features/board/useTaskBoard.test.tsx src/features/board/boardModel.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

Commit: `feat: add optimistic board interactions`

---

### Task 4: Accessible task dialog and CRUD UI

**Files:**
- Create: `src/features/tasks/TaskDialog.tsx`
- Create: `src/features/tasks/TaskDialog.test.tsx`
- Create: `src/features/board/OperationNotice.tsx`
- Modify: `src/features/tasks/TaskCard.tsx`
- Modify: `src/features/board/BoardHeader.tsx`
- Modify: `src/features/board/BoardColumn.tsx`
- Modify: `src/features/board/Board.tsx`
- Modify: `src/features/board/Board.test.tsx`
- Modify: `src/app/App.tsx`
- Modify: `src/app/App.test.tsx`
- Modify: `src/styles/global.css`

**Interfaces:**
- Consumes: `TaskDraft`, optional editing `Task`, and async submit/delete callbacks.
- Produces: a focus-managed `role="dialog"` with labelled fields and inline errors.
- Produces: active header/column create controls, card edit controls, inline delete confirmation, and board-level mutation notices.

- [ ] **Step 1: Write failing dialog validation and failure-state tests**

```ts
it('keeps the dialog open and focuses the title error', async () => {
  render(<TaskDialog mode="create" onSubmit={onSubmit} onClose={onClose} />)
  await user.click(screen.getByRole('button', { name: /create task/i }))
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(screen.getByLabelText(/title/i)).toHaveFocus()
  expect(onSubmit).not.toHaveBeenCalled()
})

it('keeps form values when persistence fails', async () => {
  onSubmit.mockRejectedValue(new Error('Create failed'))
  await user.type(screen.getByLabelText(/title/i), 'Boss arena telemetry')
  await user.click(screen.getByRole('button', { name: /create task/i }))
  expect(screen.getByRole('alert')).toHaveTextContent(/create failed/i)
  expect(screen.getByLabelText(/title/i)).toHaveValue('Boss arena telemetry')
})
```

- [ ] **Step 2: Run dialog tests and verify RED**

Run: `pnpm test src/features/tasks/TaskDialog.test.tsx`

Expected: FAIL because the dialog does not exist.

- [ ] **Step 3: Build the focus-managed task dialog**

Render title, description, status, priority, discipline, and due-date inputs. Focus title on open, close on Escape only while idle, cycle Tab focus within the modal, return actionable submission errors inline, and use an explicit two-step delete confirmation in edit mode.

- [ ] **Step 4: Write failing board CRUD integration tests**

Test the primary `New task`, each lane's `Add task`, card edit, saved row reconciliation, delete confirmation, summary-count updates, and disabled interaction controls while a mutation is pending. Preview routes must remain non-mutating.

- [ ] **Step 5: Connect the controller and dialog, then verify GREEN**

Run: `pnpm test src/features/tasks/TaskDialog.test.tsx src/features/board/Board.test.tsx src/app/App.test.tsx`

Expected: PASS with no React act warnings.

- [ ] **Step 6: Commit**

Commit: `feat: add accessible task CRUD flows`

---

### Task 5: Pointer, touch, and keyboard drag-and-drop

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `src/features/board/Board.tsx`
- Modify: `src/features/board/BoardColumn.tsx`
- Modify: `src/features/tasks/TaskCard.tsx`
- Modify: `src/features/board/Board.test.tsx`
- Modify: `src/styles/global.css`

**Interfaces:**
- Consumes: `useTaskBoard.moveTask(taskId, targetStatus, targetIndex)`.
- Produces: sortable task cards and droppable lanes inside one `DndContext`.
- Produces: mouse activation after 8px, touch activation after 200ms with 6px tolerance, and `sortableKeyboardCoordinates` for Space/Enter plus arrow-key movement.

- [ ] **Step 1: Install pinned drag dependencies**

Run: `pnpm add @dnd-kit/core@6.3.1 @dnd-kit/sortable@10.0.0`

Expected: exact versions recorded in `package.json` and `pnpm-lock.yaml`.

- [ ] **Step 2: Write failing drag semantics tests**

Require every interactive task to expose a focusable `Move <title>` handle with the `aria-pressed`/drag attributes supplied by `useSortable`, and require all four columns to remain drop targets when empty.

- [ ] **Step 3: Run board tests and verify RED**

Run: `pnpm test src/features/board/Board.test.tsx`

Expected: FAIL because the cards and lanes are not sortable/droppable.

- [ ] **Step 4: Implement sensors, sortable cards, and droppable lanes**

Use `DndContext`, `SortableContext`, `useSortable`, and `useDroppable`. Resolve a drop over either a task or an empty lane into a target status/index, call the optimistic controller, render a lifted card state, customize screen-reader instructions/announcements, and disable new drags during persistence.

- [ ] **Step 5: Add motion and touch-safe styling**

Give drag handles at least a 44px hit area on coarse pointers, show lift and valid-target states without changing layout, prevent accidental text selection during an active drag, and remove nonessential transitions under `prefers-reduced-motion: reduce`.

- [ ] **Step 6: Run component tests and commit**

Run: `pnpm test src/features/board src/features/tasks src/app`

Expected: PASS with no console warnings.

Commit: `feat: add accessible task drag and drop`

---

### Task 6: Live Supabase and checkpoint verification

**Files:**
- Modify: `docs/superpowers/plans/2026-07-19-checkpoint-3-core-interactions.md`

**Interfaces:**
- Consumes: the real anonymous project and publishable key already stored in ignored `.env.local`.
- Produces: a verified clean guest board after temporary probe cleanup.

- [ ] **Step 1: Run the full local gate**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build`

Expected: every command exits zero with no warnings.

- [ ] **Step 2: Verify live CRUD persistence**

In a fresh browser context, create a task with every field, refresh and confirm it remains, edit it and refresh, then delete it and confirm it stays deleted. Capture zero browser console/page errors.

- [ ] **Step 3: Verify live movement and rollback**

Create at least three temporary tasks, reorder within one lane, move across all four lanes using pointer input, verify persisted order after refresh, and exercise the keyboard drag handle. In a substituted failure run, confirm the card returns to the exact prior lane/index and the error notice is announced.

- [ ] **Step 4: Verify responsive interaction states**

At 1440x1000 and 390x844, confirm no page-level horizontal overflow, 44px touch targets, reachable create/edit/delete controls, visible modal errors, internal lane scrolling, and reduced-motion compatibility. Capture desktop and mobile screenshots.

- [ ] **Step 5: Re-run Supabase advisors and clean probes**

Confirm the existing RLS policies and grants are unchanged, document only intentional anonymous-auth advisories, delete all temporary verification rows/users created by this checkpoint, and verify probe counts return to zero.

- [ ] **Step 6: Close the checkpoint and stop**

Mark this plan complete, provide the live local review URL plus evaluation checklist, and do not begin Checkpoint 4 without Justin's approval.
