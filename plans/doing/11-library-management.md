# Library management

## Why

The library only grows. Testing many PDFs fills the device and the list. The owner also finds the current book list hard to read: device names, page counts and statuses compete in every row (owner, 2026-12-02).

## Checklist

- [x] LM1. Server: `library.deleteBook` removes the book's reading sessions and its row in one transaction, then the PDF in MinIO.
- [x] LM2. `library.listBooks` returns each book's furthest page and last-read time, across devices.
- [ ] LM3. Web lab page `/lab/library` with four list designs, each modelled on a live app, 28 sample books and a working "Delete from all devices". The owner picks one design.
- [x] LM10. Server: shelves, each book's shelf, the reader's own title and cover hue per book, and the library look, with their RPCs. One migration.
- [ ] LM8. Readers change the library's look: cover style, title position, typeface, palette, corners, book size, spine thickness and text direction, and the reading ribbon. A look screen shows the controls beside a live preview at the reader's screen size.
- [ ] LM9. Readers set their own title and cover color per book. Cover colors default to a hue taken from the file's title, so the color stays when the reader renames the book.
- [ ] LM4. Web: the chosen design replaces the library page. Delete the lab page.
- [ ] LM5. Android: the chosen design, with "Remove from this device" and "Delete from all devices".
- [ ] LM6. Android: "Remove from this device" deletes the PDF, the saved spot, cached pages and per-book settings, and keeps the book listed as "On other devices" with a download button. A local mark stops the downloader from fetching the book again.
- [ ] LM7. Android: a book that has an upload row for the user but is missing from `listBooks` was deleted elsewhere, so the sync removes the local copy.

## Notes

- 2026-12-02: LM1 and LM2 built. Typecheck and lint pass. LM1 was not run against a database yet. The lab page answers 200, but the Chrome extension was not connected, so no variant was checked by eye.
- 2026-12-02: First lab round rejected by the owner: too plain, too few books, and a hand-rolled menu that the screen edge cut off. Second round rebuilt on Base UI (`Menu`, `ContextMenu`, `AlertDialog`, `Select`, `ToggleGroup`, `Progress`), with designs modelled on Apple Books, Kindle and Play Books with Kobo filters, Readwise Reader, and Libby. The lab uses its own accent and canvas colors, which move into the shared tokens once a design is chosen.
- 2026-12-02: Third lab round, from the owner's notes: nine designs. New: a real bookshelf (5) whose spines morph into a cover grid through the View Transition API, a look studio (6), desk stacks (7), a launcher (8) and cover flow (9). Lists drop "N d ago" next to page counts and show one icon line instead: progress and pages left, page count, or Finished. Horizontal lists scroll by mouse drag. Every book has "Edit title and color". Not checked by eye: the Chrome extension was not connected.
- 2026-12-02: LM10 done. Typecheck and lint pass in the server, typecheck passes in shared and the Expo app. A rolled-back SQL run on the local database checked shelf positions (0, 1), moving a book onto a shelf, the key rejecting another user's shelf, and the key blocking a shelf delete until its books move to Unsorted. The RPCs have not been called from a client yet.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| LMD1 | 2026-12-02 | "Delete from all devices" removes the book's reading history on the server too. | Owner's choice (Q2). |
| LMD2 | 2026-12-02 | The server removes the book row outright, with no deleted mark and no migration. | Other devices learn of the deletion when the book leaves `listBooks` while the device holds an uploaded copy (LM7). |
| LMD3 | 2026-12-02 | A book removed from one device stays listed there as "On other devices". | Owner's choice (Q1). |
| LMD4 | 2026-12-02 | The web offers only "Delete from all devices". | The browser keeps no copy of the PDF. |
| LMD5 | 2026-12-02 | Readers can change as much of the library's look as is practical, through a screen with a live preview. | Owner's request. |
| LMD6 | 2026-12-02 | Web menus, dialogs, popovers, selects, sliders and switches come from Base UI. | A hand-built menu got cut off at the screen edge. Base UI keeps popups on screen. |
| LMD7 | 2026-12-02 | The library keeps three views: the bookshelf (lab 5), covers in sections (lab 1) and three panes (lab 3). The other lab designs are dropped. | Owner's choice after three lab rounds. |
| LMD8 | 2026-12-02 | Shelves are the library's grouping. All three views show the same shelves: "New books" and "Recently read" filled by the app, plus any number of shelves the reader names. | Owner's request. |
| LMD9 | 2026-12-02 | A book sits on at most one of the reader's shelves. A book on none sits on "Unsorted". | Owner's choice. Shelf view shows every book once. |
| LMD10 | 2026-12-02 | A book on "Recently read" or "New books" leaves the reader's own shelf while there, and goes back afterwards. | Owner's choice. Every book appears once in every view. |
| LMD11 | 2026-12-02 | "New books" holds books never opened on any device. | Owner's choice. |
| LMD12 | 2026-12-02 | Shelves, book titles and colors, and look settings are stored on the server per account. | Owner's choice. Web and phone show the same library. |
| LMD13 | 2026-12-02 | The Shelf-to-Covers animation uses the Web Animations API on `transform` and `opacity`, for books on screen only, and reverses mid-flight. The View Transition API is dropped. | The View Transition API lagged with 30 books and skipped the way back. The owner asked for good performance throughout. |
