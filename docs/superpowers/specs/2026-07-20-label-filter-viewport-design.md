# Label Filter Viewport Design

## Goal

Refine the task-filter toolbar so labels read as a compact, neutral filtering control while still accommodating a growing user-owned label collection.

## Approved behavior

- Center the `Labels` management heading over the label-filter viewport.
- Use the same heading typography family and treatment as `Priority`.
- Align the `Labels` and `Priority` headings on the same horizontal line on the desktop toolbar.
- Use a `12px` vertical gap between the `Labels` heading and its scrollable button row.
- Use the same `12px` heading-to-row gap for Priority so both button rows share one horizontal line.
- Shift the Priority group `12px` to the right on the desktop toolbar and remove that inset in the single-column mobile layout.
- Display `Labels` as text only, without the tag icon.
- Display an always-visible outlined `MANAGE` text badge beside `LABELS` so the heading reads as an action distinct from non-clickable `PRIORITY`.
- Give the complete heading button the accessible name `Manage labels` and a tooltip explaining that it creates, renames, recolors, and deletes labels.
- Brighten the `MANAGE` badge and heading text on hover or keyboard focus while preserving the existing centered alignment.
- Increase only the `Priority` heading size; keep the All, High, Normal, and Low buttons at their current dimensions.
- Keep unselected label buttons neutral, matching the unselected priority controls.
- Reveal each label's assigned color only while that label is selected.
- Remove the decorative dot from every label button at the markup level.
- Keep label-button text at `11px` with `font-weight: 650`.
- Increase only All, High, Normal, and Low to `12px`; retain label buttons at `11px`.
- Center each label name horizontally and vertically within its fixed-width button.
- Give every label button a dotted neutral border; selected labels retain the dotted style while changing the border to their assigned color.
- Display labels in one horizontal row within a fixed viewport sized to expose four full labels and half of the fifth.
- Preserve every label in the DOM and allow subtle horizontal scrolling to reach labels beyond the visible 4.5-button window.
- Keep the existing multi-label filtering behavior, management action, responsive toolbar structure, and empty-label state unchanged.

## Implementation direction

Add a semantic `MANAGE` text badge inside the existing Labels management button and remove the decorative dot element from each label button in `src/features/board/BoardHeader.tsx`, then refine their presentation in `src/styles/global.css`. The existing label color modifier classes and `aria-pressed` state keep selected styling semantic without adding JavaScript truncation or pagination. The label row will use non-wrapping flex content, horizontal overflow, fixed button sizing, centered text, dotted borders, and a restrained scrollbar. Mobile rules will retain the same behavior while allowing the viewport to fit its available column width.

## Verification

Per the user's instruction, do not rerun automated tests for this visual-only adjustment. Verify the stylesheet diff for syntax and confirm the running development server remains available for manual review.
