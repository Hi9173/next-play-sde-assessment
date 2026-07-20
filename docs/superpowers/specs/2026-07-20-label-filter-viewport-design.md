# Label Filter Viewport Design

## Goal

Refine the task-filter toolbar so labels read as a compact, neutral filtering control while still accommodating a growing user-owned label collection.

## Approved behavior

- Center the `Labels` management heading over the label-filter viewport.
- Use the same heading typography family and treatment as `Priority`.
- Display `Labels` as text only, without the tag icon.
- Increase only the `Priority` heading size; keep the All, High, Normal, and Low buttons at their current dimensions.
- Keep unselected label buttons neutral, matching the unselected priority controls.
- Reveal each label's assigned color only while that label is selected.
- Remove the decorative dot from every label button at the markup level.
- Match label-button text to All, High, Normal, and Low: `11px` with `font-weight: 650`.
- Center each label name horizontally and vertically within its fixed-width button.
- Give every label button a dotted neutral border; selected labels retain the dotted style while changing the border to their assigned color.
- Display labels in one horizontal row within a fixed viewport sized to expose five full labels and half of the sixth.
- Preserve every label in the DOM and allow subtle horizontal scrolling to reach labels beyond the visible 5.5-button window.
- Keep the existing multi-label filtering behavior, management action, responsive toolbar structure, and empty-label state unchanged.

## Implementation direction

Remove the decorative dot element from each label button in `src/features/board/BoardHeader.tsx`, then refine its presentation in `src/styles/global.css`. The existing label color modifier classes and `aria-pressed` state keep selected styling semantic without adding JavaScript truncation or pagination. The label row will use non-wrapping flex content, horizontal overflow, fixed button sizing, centered text, dotted borders, and a restrained scrollbar. Mobile rules will retain the same behavior while allowing the viewport to fit its available column width.

## Verification

Per the user's instruction, do not rerun automated tests for this visual-only adjustment. Verify the stylesheet diff for syntax and confirm the running development server remains available for manual review.
