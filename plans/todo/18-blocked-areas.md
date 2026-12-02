# Blocked areas

## Why

A reader who holds a phone or tablet at the edges touches the page by accident, and the page moves. Blocked areas are rectangles the reader draws where touches and clicks do nothing. Moved from card 05 item W39.

Parked by the owner on 2026-11-24 until the owner opens it again.

## Checklist

- [x] B1. Android: stored areas, the presets "Four edges" and "Left and right", and the blocking layer.
- [x] B2. Android: the Blocked areas row in Settings, with the selected choice and a small picture of the areas.
- [x] B3. Android: the editor behind "Edit areas", with a draggable menu button, eight handles per area, and mirroring.
- [ ] B4. Owner test of the editor feedback round on the phone.
- [ ] B5. Pick the look for "Show blocked areas". The owner liked none of the three trial looks (Tint, Outline, Tint + flash) but kept the choice for now. The winner becomes a plain on/off switch, off by default.
- [ ] B6. Web version.

## Notes

- 2026-11-23: W39 step A built on Android: the stored areas, the two presets, the blocking layer, and a Blocked areas row in the settings modal with an on/off switch and the presets. Step B, the edit view with drag handles, comes next. Typecheck and lint pass. Not tried on the phone yet.
- 2026-11-23: Owner feedback on W39 step A: the presets showed no selected state, and the blocked areas were invisible. The Blocked areas row is now one choice (Off, Four edges, Left and right) with a small picture of the areas. A trial "Show blocked areas" choice offers three looks over the pages (Tint, Outline, Tint + flash), so the owner can compare them on the phone. The winner becomes a plain on/off switch, off by default.
- 2026-11-23: W39 step B built on Android: "Edit areas" in Settings hides the modal and opens an editor over the pages. An area moves by dragging its body and resizes by dragging a corner handle. The editor bar holds Add area, Delete, Revert and Done. Done saves the areas, turns blocking on and reopens Settings. Edited areas show as Custom. Typecheck and lint pass. The owner tests on the phone.
- 2026-11-23: Editor feedback round. A draggable round menu button replaces the button card. A tap opens the menu, and a drag moves the button aside. The right area is selected when the editor opens. Each selected area has eight handles: four corners and the middle of each side. Two menu switches, "Mirror left and right" and "Mirror top and bottom", default on. With mirroring on, an area's mirror image follows the drag, and an area that is its own mirror image stays centred. Side strips in both presets grew from 6% to 12% of the width. Fixed a selection bug: the editor background cleared the selection whenever a finger lifted, so a plain tap on an area selected the area and cleared it at once. The background now holds a tap gesture on a view behind the areas.
- 2026-11-24: Card created from card 05 item W39 and parked (owner).

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| BD1 | 2026-11-23 | Blocked areas are free rectangles, plus presets for four edges and for left and right (owner pick). | A reader may hold a device anywhere, including by the screen. |
| BD2 | 2026-11-23 | A blocked area is a view over the pages with an almost invisible background. Areas cover the page area only, so the toolbar always works. Area sizes are fractions of the page area, stored in the shared reader settings per device. | The gesture handler gives a touch to the topmost view under each finger, and a view with no gestures counts only with a background. The source is `GestureHandlerOrchestrator.kt`. |
