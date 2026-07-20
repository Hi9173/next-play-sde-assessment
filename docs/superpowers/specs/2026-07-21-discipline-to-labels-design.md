# Discipline-to-Labels Design

## Goal

Remove Discipline as a separate task concept and preserve every existing discipline assignment as a user-owned label.

## Database Migration

The schema change runs as one atomic migration:

1. For each user and distinct task discipline, create the matching label only when that user does not already have a case-insensitive same-name label.
2. Use the existing label when a same-name label already exists, preserving the user's chosen color.
3. Give newly created labels the former discipline colors: Art `violet`, Audio `blue`, Design `amber`, Engineering `cyan`, and QA `green`.
4. Insert the matching `(task_id, label_id)` association into `task_labels`, ignoring an association that already exists.
5. Remove the discipline check constraint and the `tasks.discipline` column only after the label backfill succeeds.

Because PostgreSQL migrations are transactional, a failure leaves the original discipline data and schema intact.

## Application Model

- Remove `TaskDiscipline`.
- Remove `discipline` from `Task`, `TaskDraft`, Supabase database types, repository mapping, and repository writes.
- Remove Discipline from task search.
- Update fixtures and test factories to omit Discipline.
- Label IDs remain optional on `Task` only where existing preview and test compatibility requires it.

## Task Editor

- Remove the Discipline selector and its draft default.
- Rename `Custom labels` to `Labels`.
- Creating a task does not assign a default label.
- Existing label selection and multi-label assignment remain unchanged.

## Task Cards

- Remove the separate discipline badge.
- Remove discipline-derived card classes and CSS.
- Use the first assigned label's color for the card's left accent.
- Use the existing neutral grey accent when a task has no labels.
- Continue showing up to three label chips followed by the existing overflow count.

The first label is the first label returned for the task. This accent is decorative only and does not imply ordering or a primary-label data model.

## Ownership and Security

Migrated labels remain owned by the same `user_id` as their source tasks. Existing RLS policies on `labels` and `task_labels` continue to scope access to that owner. The migration must verify that each backfilled task-label pair joins records with the same owner.

## Error Handling

- The database migration is atomic and must not drop the source column before both label creation and task-label backfill complete.
- Existing case-insensitive label uniqueness prevents duplicate labels.
- Application repository errors continue to use the existing task and label error messages.

## Verification

- Verify every pre-migration task receives a label matching its former discipline.
- Verify existing same-name labels are reused and not duplicated.
- Verify migrated labels and task-label associations retain matching user ownership.
- Verify the discipline column and constraint no longer exist.
- Update or add automated tests for task mapping, task creation and editing, filtering/search behavior, task-dialog behavior, and task-card rendering.
- Run the complete automated test suite, typecheck, lint, production build, migration/advisor checks, and persistent-server availability check.
