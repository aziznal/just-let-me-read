# Bookmark mark

## Why

The reader saves a spot on every settle, and "Save spot" saves one by hand. Nothing on the page shows where the saved spot is. A mark on the page lets the reader find the spot again and see when they last stopped there. Moved from card 05 item W30.

## Checklist

- [x] B1. Agree the look and the behaviour with the owner.
- [x] B2. Web: draw the mark and show the last-stopped time on a click.
- [x] B3. Android: draw the mark and show the last-stopped time on a tap.

## Notes

- 2026-11-24: Card created from card 05 item W30 and moved to `doing/` (owner).
- 2026-11-24: Look agreed from a preview: a burgundy cloth ribbon with a woven texture, stitched edges and a V notch cut from the tail. The ribbon hangs from the page top in the wider empty margin beside the text, and the tail ends at the saved line (owner). A click opens a card with the time, the device and the page, plus "Hide this mark".
- 2026-11-24: B2 built on the web. Headless Chrome checks passed: the ribbon sat in the right margin of The Long Road with its tail at the saved line, the card showed "2 h ago · this browser · Page 23", "Save spot" moved the ribbon to page 25 with "Just now", and a hidden ribbon stayed hidden after reopening the book. Typecheck and lint pass in all packages.
- 2026-11-24: Owner review found four problems: the ribbon was hidden when the book opened, the card opened at the ribbon's tail instead of at the click, the card was hand-built, and the ribbon hung in the left margin. The owner also asked for a hover effect.
- 2026-11-24: Fixed all four, and added the hover effect (the ribbon dips 4 px and its shadow deepens). Headless Chrome checks passed: the ribbon showed below the toolbar on open, the card opened beside the ribbon at the click height, Escape closed the card, and reopening the book twice kept the same spot. Android got the reading-line change in code but was not run on the emulator yet.
- 2026-11-25: The web card now stays inside the box of pages, so the card no longer slides under the toolbar (owner approved). Headless Chrome check: a click 8 px below the toolbar opened the card 10 px below the toolbar.
- 2026-11-25: B3 built on Android. Emulator checks with The Lighthouse Keeper passed: the ribbon sat in the right margin with its tail on the reading line, a tap opened the card below the toolbar, "Hide this mark" hid the ribbon and showed the "Show again" note, "Show again" brought the ribbon back, and "Save spot" moved the ribbon to page 2. Both apps now show the "Show again" note for 6 seconds after hiding. Typecheck and lint pass in all packages.
- 2026-11-25: Open gap: once the "Show again" note is gone, neither app offers a way to bring a hidden ribbon back.

- 2026-11-27: Ribbon widened to 7% of the page width, 28 to 64 px. A ribbon wider than both margins now sits inside the right page edge, over the text (BMD7). The owner moved on to card 17. A permanent way to unhide the ribbon, after the Show again note is gone, stays open.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| BMD1 | 2026-11-24 | The first version shows one ribbon: the spot the book opened at, from whichever device won. "Save spot" moves the ribbon to where the reader is now. Automatic saves while reading leave the ribbon alone. | The owner had not picked between one ribbon per device, the newest spot only, or manual saves only. One ribbon that marks where the session started is the simplest version that stays useful while reading. |
| BMD2 | 2026-11-24 | Hiding the ribbon is a per-book setting kept in the browser. | A ribbon that covers text in one book may fit fine in another. |
| BMD3 | 2026-11-24 | The ribbon hangs in the right margin. The left margin is the fallback when the right one is too narrow. | The owner expects the ribbon on the right, as in a printed book. The first version picked the wider margin and put the ribbon on the left in the owner's book. |
| BMD7 | 2026-11-27 | The ribbon is 7% of the page width, between 28 and 64 px. A ribbon wider than both margins sits inside the right page edge, over the text. | The owner found the first ribbon too thin. The first fallback hung the ribbon half off the page, and the owner prefers the ribbon over the text. |
| BMD4 | 2026-11-24 | The web ribbon card is a Base UI Popover (`@base-ui/react`, owner approved), anchored to the ribbon at the height of the click. | A library handles focus, Escape, outside clicks and placement. The owner asked for a library instead of a hand-built card. |
| BMD5 | 2026-11-24 | Saved spots mark the point under a reading line a fifth of the way down the screen, on web and Android. PROJECT.md D9 is updated. | A spot measured at the screen top reopened under the toolbar, which hid the saved line and the ribbon. Shifting the scroll only on open would make every reopen save a slightly higher spot. |
| BMD6 | 2026-11-25 | The Android ribbon is drawn in SVG, in a layer that pans and zooms with the pages but sits outside the dark mode filter. The card is a see-through React Native Modal placed at the tap. | React Native has no clip-path to cut the notch. Inside the filter, the burgundy turns pale pink. React Native has no Base UI, and a Modal handles the back button and taps outside the card. |
