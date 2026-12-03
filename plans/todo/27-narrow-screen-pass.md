# 27. Narrow-screen pass

Bring the screens built before rules S1 to S7 in CONVENTIONS.md up to those rules. The owner saw the reader's bottom note cut off on a phone.

## Checklist

- [x] N1. Reader note: `ReaderNote.tsx` centers the note with `left-1/2` and a translate. The browser then limits the note to half the screen width, so the note is cut off on a phone. Use `inset-x-4 mx-auto w-fit` (rule S6).
- [x] N2. Library bar: at 320 px the bar holds the title, search, the view switch, the order, Sync, Add books and "⋯". The search box shrinks to nothing. Move Sync and the order into "⋯" below the `sm` breakpoint (rule S7).
- [ ] N3. Library views and the look screen: check Shelf, Covers, Details and `/look` at 320 px, 768 px and 1920 px, with a 200-character title and a 60-character word (rules S1 to S4).
- [ ] N4. Reader toolbar and sign-in page on the web at 320 px.
- [ ] N5. Android reader and library at the largest system font size (rule S5).

## Notes

- 2026-12-03: N1 and N2 done. The reader note now centers with `inset-x-4 mx-auto w-fit`, caps at `max-w-md`, and wraps its text with the buttons below. Below `sm` (640 px) the library bar hides the "Library" title, the order and Sync. The "⋯" menu then shows the order as a radio list and Sync above "Sign out". Typecheck and lint pass, and the dev server compiles both files. Not checked by eye: the Chrome extension was not connected.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
