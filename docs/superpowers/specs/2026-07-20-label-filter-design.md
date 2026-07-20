# Label Filter Design

## Goal

Restructure the board filter toolbar so Priority and Labels read as parallel filter groups. Users can select multiple labels, and a task remains visible when it contains at least one selected label.

## Layout

- The Priority group displays the `Priority` heading above the All, High, Normal, and Low controls.
- The Labels group sits in the center of the toolbar and displays the `Labels` heading above the user's custom label controls.
- The Labels heading remains the entry point to create, rename, recolor, or delete labels.
- The task-count summary and Clear filters control remain available without competing with the two filter groups.
- Label controls wrap or scroll gracefully when the user has more labels than fit on one line.

## Filtering Behavior

- Label selection is multi-select.
- Selected labels use OR matching: a task is visible when any task label matches any selected filter label.
- With no selected labels, label filtering is inactive and tasks are not excluded by label.
- Search, priority, and label filters combine with AND semantics. For example, a task must match the search query, the selected priority, and at least one selected label.
- Clear filters resets the search query, priority filter, and all selected labels.
- Deleting a selected label removes it from the active filter automatically.

## Interaction and Visual Treatment

- Each label filter uses its saved label color.
- Selected label filters receive a stronger active treatment while preserving the label's identity.
- Filter controls expose pressed state for assistive technology.
- If the user has no labels, the Labels group shows a quiet empty-state prompt that opens label management.
- The existing label-management dialog and task-label assignment behavior remain unchanged.

## Data and Component Changes

- `Board` owns a set of selected label IDs and clears stale IDs when labels are deleted.
- `filterTasks` accepts selected label IDs and applies OR matching against each task's `labelIds`.
- `BoardHeader` receives labels, selected IDs, a label-toggle callback, and the existing label-management callback.
- Existing Supabase schema and persistence are unchanged because filter selection is transient interface state.

## Error Handling

Filtering is local and synchronous, so it introduces no new network failure state. Label-management errors continue to use the existing dialog behavior.

## Verification

- Type checking, linting, and the production build must pass.
- Manually confirm multi-select OR behavior, combined priority/search behavior, Clear filters, empty labels, and deletion of an actively filtered label.
- The automated test suite is not run, following the user's existing instruction.
