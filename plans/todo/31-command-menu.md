# 31. Command menu on the web

On the web, Ctrl+K (⌘K on a Mac) opens a command menu anywhere in the app. The command menu lists every action by name, so a reader can type an action instead of looking for its button. The owner asked for this feature on 2026-12-04, after trying the command palette variant in the toolbar lab (card 07).

## Checklist

- [ ] K1. Ctrl+K or ⌘K opens the command menu on every screen, and Escape closes it.
- [ ] K2. Typing filters the actions by name. Enter runs the first match.
- [ ] K3. App actions are always listed: go to the library, add books, open settings, change the library look.
- [ ] K4. With a book open, the book's actions come first: fit width, fit margins, center, zoom, dark pages, full screen, save spot, other devices, scroll step.
- [ ] K5. A typed number offers "Go to page N" while a book is open.
- [ ] K6. Once cards 25 and 29 land, search and chapters join the list, and a chapter name jumps to the chapter.
- [ ] K7. The toolbar shows the shortcut, so the command menu can be found without knowing the key.
- [ ] K8. Built from Base UI Dialog, with each action named once and shared with the toolbar.

## Notes

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
