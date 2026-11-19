# Reader toolbar

## Why

`src/reader/ReaderToolbar.tsx` is a placeholder that collects controls. A reader spends hours on one screen, so the toolbar should get out of the way and look finished.

## Checklist

- [ ] Do a pass on the actions the reader supports, and add the missing ones first. The design follows the list.
- [ ] Design the real toolbar.
- [ ] Auto-hide the toolbar. A single tap on the page toggles the toolbar between shown and hidden. The open page must not shift when the toolbar shows or hides. Likely approach: the toolbar floats over the viewport instead of sitting above it, so the viewport height never changes. A tap must not fire at the start of a pan or pinch.
- [ ] Dark toolbar and app chrome. Only the pages go dark for now.
