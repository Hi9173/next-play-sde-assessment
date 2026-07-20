# Checkpoint 3 Notice Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make successful task-position feedback fade away within one second and move notices out of the board's central content flow.

**Architecture:** Keep persistence and notice ownership in `useTaskBoard`. Give `OperationNotice` the success-only dismissal lifecycle, with timer cleanup, and render the existing notice as a compact fixed lower-right toast. Failed operations remain persistent and manually dismissible.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, CSS.

## Global Constraints

- Successful notices dismiss after exactly 1,000ms.
- Error notices do not auto-dismiss.
- The toast must not alter board layout.
- Reduced-motion users must not receive a fade animation.
- Preserve the user's unrelated assessment-spec edit.

---

### Task 1: Notice lifecycle and placement

**Files:**
- Create: `src/features/board/OperationNotice.test.tsx`
- Modify: `src/features/board/OperationNotice.tsx`
- Modify: `src/features/board/useTaskBoard.ts`
- Modify: `src/styles/global.css`

**Interfaces:**
- Consumes: `BoardNotice` and `onDismiss(): void`.
- Produces: success-only timed dismissal and a fixed lower-right notice surface.

- [x] **Step 1: Write the failing lifecycle test**

Render a success notice with a callback, advance fake timers to 999ms and then 1,000ms, and require dismissal only at the final millisecond. Add a separate assertion that an error remains after 1,000ms.

- [x] **Step 2: Run the focused test and verify RED**

Run: `npm test -- --run src/features/board/OperationNotice.test.tsx`

Expected: FAIL because `OperationNotice` never calls `onDismiss` automatically.

- [x] **Step 3: Implement the minimal lifecycle**

Use an effect that starts a 1,000ms timeout only for success notices and clears it during cleanup. Stabilize the hook's dismiss callback so unrelated renders cannot restart the timer.

- [x] **Step 4: Implement peripheral styling**

Make the notice fixed at the lower-right, compact, and independent of workspace layout. Fade successful notices during the final 300ms, keep error emphasis, constrain the mobile width, and disable the fade under reduced motion.

- [x] **Step 5: Verify GREEN and the full gate**

Run the focused test, full test suite, typecheck, lint, and production build with the bundled Node runtime. Verify the live toast visually at desktop and mobile widths.

- [x] **Step 6: Commit and stop**

Commit only the plan, test, component, hook, and CSS changes. Do not include the unrelated assessment-spec edit or begin Checkpoint 4.
