# 30. Set a book's height and thickness

The library draws every spine at one height, and works out each spine's thickness from the book's page count. A reader may want a book to stand taller or shorter, or to look thicker or thinner, than the automatic size. The owner asked for this feature on 2026-12-04, for later.

## Checklist

- [ ] B1. A book can have its own height, set in the edit book screen on the web and on Android.
- [ ] B2. A book can have its own thickness, which replaces the thickness worked out from the page count.
- [ ] B3. "Automatic" puts each value back to the size the library works out.
- [ ] B4. Both values are stored on the server, so every device draws the book at the same size.
- [ ] B5. The spine packing on both apps uses the book's own size.

## Notes

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
