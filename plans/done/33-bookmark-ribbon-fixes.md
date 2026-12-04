# 33. Bookmark ribbon fixes

The bookmark ribbon from card 16 marks where the reader last stopped. The owner found two faults on 2026-12-04 and asked for the fixes later.

## Checklist

- [x] R1. "Save this spot" in the jump note moves the ribbon to the new spot.
- [ ] R2. A spot near the top of a page still draws a ribbon long enough to read as a ribbon.

## Notes

R2: the ribbon's tail ends at the saved line, and the ribbon has a minimum length (`RIBBON_MIN_LENGTH_FRACTION` in `BookmarkRibbon.tsx`). A saved line near the page top draws the minimum, which reads as a stub. A longer minimum moves the tail below the saved line, so the fix needs the owner's call.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
