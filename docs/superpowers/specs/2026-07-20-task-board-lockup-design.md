# Task Board Lockup Design

## Goal

Rename the product text in the application top bar from `STAGEBOARD` to `TASK BOARD` while preserving the Next Play brand and current visual treatment.

## Approved behavior

- Display `NEXT PLAY / TASK BOARD` in the top-bar brand lockup.
- Apply the same lockup text to the live board, loading state, and startup error state.
- Change each lockup's accessible name from `Stageboard home` to `Task Board home`.
- Preserve the game-controller brand mark, link targets, typography, spacing, responsive behavior, page title, metadata, headings, and README wording.
- Do not run automated tests for this copy-only adjustment, following the user's standing instruction for these UI refinements.

## Implementation direction

Update only the existing brand-lockup strings in `src/features/board/Board.tsx`, `src/features/board/LoadingBoard.tsx`, and `src/app/ErrorBoard.tsx`. No styling, routing, state, or data behavior changes are required.

## Verification

Scan the three components to confirm each uses `TASK BOARD` and `Task Board home`, run `git diff --check`, and confirm the development server remains available for manual review.
