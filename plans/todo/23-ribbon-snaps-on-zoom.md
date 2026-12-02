# Bookmark ribbon snaps sides on zoom

## Why

On the web, zooming in makes the bookmark ribbon jump from the left margin to the right margin (owner, 2026-12-02). A mark that jumps while the reader zooms looks broken.

## Cause

The ribbon's width is 7% of the page width, held between 28 and 64 px (card 16 BMD7). The page grows with zoom, but the ribbon stops growing at 64 px, so the ribbon fits a margin at some zooms and not at others. `ribbonCenter` then switches between the right margin, the left margin and the right page edge.

## Checklist

- [ ] R1. Keep the ribbon on one side at every zoom. A likely fix drops the left-margin fallback and always hangs the ribbon in the right margin, inside the page edge, since BMD7 already lets the ribbon cover text.
- [ ] R2. Apply the same fix on Android.

## Notes

- 2026-12-02: Card created from the owner's report.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
