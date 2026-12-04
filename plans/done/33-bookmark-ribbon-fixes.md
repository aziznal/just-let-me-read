# 33. Bookmark ribbon fixes

The bookmark ribbon from card 16 marks where the reader last stopped. The owner found two faults on 2026-12-04 and asked for the fixes later.

## Checklist

- [x] R1. "Save this spot" in the jump note moves the ribbon to the new spot.
- [x] R2. A spot near the top of a page still draws a ribbon long enough to read as a ribbon.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| B1 | 2026-12-04 | A spot near the page top draws a ribbon of at least three ribbon widths, starting higher over the gap above the page. The tail still ends at the saved line. | The owner asked for the fix without a decision round. The tail marks the spot, so the top moves instead. |
