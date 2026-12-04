# Reader toolbar

## Why

A reader spends hours on one screen, so the toolbar should get out of the way and look finished. The web toolbar is V45 from the toolbar lab: Material 3 Expressive connected button groups on an ink bar.

## Checklist

- [ ] Do a pass on the actions the reader supports, and add the missing ones first.
- [x] Design the web toolbar in the lab and move the pick into `ReaderToolbar` (2026-12-04).
- [x] Bring the same style to the library bar, menus, dialogs, buttons, switches, sliders and fields (2026-12-04).
- [ ] Regroup the settings dialog and the book settings to match the toolbar groups.
- [x] Android toolbar in the same style: two ink bars, connected fit buttons (2026-12-04).
- [ ] Dark toolbar and app chrome. Only the pages go dark for now.

## Notes

`/lab/toolbar` keeps V47, V19 and V15 for card 32. `/lab/wheel` shows a browser's raw wheel events.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| T1 | 2026-12-04 | V45, Material 3 Expressive on the ink bar, is the default style for the whole web app. | The owner ranked V45 with V47 and V19 and picked V45. |
| T2 | 2026-12-04 | The style moves into the app in steps: the reader toolbar first, then the library bar, menus and dialogs. | Each step stays small enough to review. |
| T3 | 2026-12-04 | V45 keeps its current shape: 20 px round ends, 8 px inner corners, content moved 3 px inward on the first and last button. | The owner liked V45 after the corner and centering fixes. |
| T4 | 2026-12-04 | The app's toolbar leaves out Chapters, Search and the command menu until their cards (29, 25, 31) ship. Each card adds its own button. | The owner wants only working tools on the real toolbar. |
| T5 | 2026-12-04 | The scroll step moves from the toolbar into Settings, under "This book". | The owner asked in round two for the step to stay off the toolbar. |
| T6 | 2026-12-04 | Outside the toolbar, the style means pill buttons, 28 px dialog corners, 16 px menus with 12 px items, a Material 3 switch and slider, and circular icon buttons. | Material 3 Expressive draws these shapes, and the owner asked for one style across the app. |
