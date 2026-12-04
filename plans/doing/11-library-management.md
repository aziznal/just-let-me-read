# Library management

## Why

The library only grows. Testing many PDFs fills the device and the list. The owner also finds the current book list hard to read: device names, page counts and statuses compete in every row (owner, 2026-12-02).

## Checklist

- [x] LM1. Server: `library.deleteBook` removes the book's reading sessions and its row in one transaction, then the PDF in MinIO.
- [x] LM2. `library.listBooks` returns each book's furthest page and last-read time, across devices.
- [x] LM3. Web lab page `/lab/library` with four list designs, each modelled on a live app, 28 sample books and a working "Delete from all devices". The owner picks one design.
- [x] LM10. Server: shelves, each book's shelf, the reader's own title and cover hue per book, and the library look, with their RPCs. One migration.
- [x] LM8. Readers change the library's look: cover style, title position, typeface, palette, corners, book size, spine thickness and text direction, and the reading ribbon. A look screen shows the controls beside a live preview at the reader's screen size.
- [x] LM9. Readers set their own title and cover color per book. Cover colors default to a hue taken from the file's title, so the color stays when the reader renames the book.
- [x] LM12. Web, step 3: create, rename, reorder and delete shelves. Move a book by dragging or with "Move to shelf".
- [x] LM11. Web, step 2a: the library page shows Shelf, Covers and Details views on real data, grouped by shelves, with edit and delete. The lab page is deleted.
- [x] LM4. Retired: LM11 replaced the library page and deleted the lab page.
- [x] LM5. Android: the chosen design, with "Remove from this device" and "Delete from all devices".
- [x] LM6. Android: "Remove from this device" deletes the PDF, the saved spot, cached pages and per-book settings, and keeps the book listed as "On other devices" with a download button. A local mark stops the downloader from fetching the book again.
- [x] LM7. Android: a book that has an upload row for the user but is missing from `listBooks` was deleted elsewhere, so the sync removes the local copy.

## Notes

- 2026-12-02: LM1 and LM2 built. Typecheck and lint pass. LM1 was not run against a database yet. The lab page answers 200, but the Chrome extension was not connected, so no variant was checked by eye.
- 2026-12-02: First lab round rejected by the owner: too plain, too few books, and a hand-rolled menu that the screen edge cut off. Second round rebuilt on Base UI (`Menu`, `ContextMenu`, `AlertDialog`, `Select`, `ToggleGroup`, `Progress`), with designs modelled on Apple Books, Kindle and Play Books with Kobo filters, Readwise Reader, and Libby. The lab uses its own accent and canvas colors, which move into the shared tokens once a design is chosen.
- 2026-12-02: Third lab round, from the owner's notes: nine designs. New: a real bookshelf (5) whose spines morph into a cover grid through the View Transition API, a look studio (6), desk stacks (7), a launcher (8) and cover flow (9). Lists drop "N d ago" next to page counts and show one icon line instead: progress and pages left, page count, or Finished. Horizontal lists scroll by mouse drag. Every book has "Edit title and color". Not checked by eye: the Chrome extension was not connected.
- 2026-12-02: LM10 done. Typecheck and lint pass in the server, typecheck passes in shared and the Expo app. A rolled-back SQL run on the local database checked shelf positions (0, 1), moving a book onto a shelf, the key rejecting another user's shelf, and the key blocking a shelf delete until its books move to Unsorted. The RPCs have not been called from a client yet.
- 2026-12-03: LM11 done. The library page replaces its list with three views: Shelf, Covers and Details. All three group books the same way: "Recently read", "New books", the reader's shelves, then "Unsorted" (named "Your books" while the reader has no shelves). The view and the order live in the address. The lab colors became tokens: accent, accent-soft, wood, wood-dark, shelf-back and ribbon. The old "Continue reading" row, with its device name, is gone. "Recently read" replaces the row, and the reader still opens a book at the latest spot. Typecheck and lint pass, and the dev server compiles every new file. Not checked by eye: the Chrome extension was not connected. Not built yet: creating and editing shelves (step 3), and the look screen (step 4).
- 2026-12-03: Dialogs got contrast. The theme turns off Tailwind's default colors, so `bg-black/40` drew nothing and dialogs had no backdrop. New tokens `scrim`, `raised` and `wood-light` give dialogs and menus a dimmed, blurred backdrop, a raised surface and a border. The settings dialog, the edit dialog's color picker, switches, segments and sliders now come from Base UI.
- 2026-12-03: LM12 done on the web. "Edit shelves" opens a dialog to add, rename, reorder and delete shelves. Deleting a shelf says how many books move to "Unsorted". A book moves by dragging onto a shelf, or with "Move to shelf" in the book menu, which can also create a new shelf. Moves show at once and roll back on failure.
- 2026-12-03: LM8 done on the web. "Library look" in the "⋯" menu opens `/look`: the controls in three groups beside a live preview of the reader's own books, in the Shelf or Covers view. Save is off until something changes.
- 2026-12-03: LM5–LM7 and LM9 done on Android. The book and shelf logic moved from the server package into `shared`, so both apps group and color books the same way. The Android library shows Shelf, Covers and Details views, a long press opens the book's actions, and the "⋯" menu holds the order, Sync and Sign out. Creating and editing shelves stays web-only for now. A new local table, `book_removal`, holds the removal marks, so the app needs a rebuild or reload to run the migration. Typecheck and lint pass in all three packages. Nothing was checked by eye on a phone or in a browser.
- 2026-12-03: Moving a book by hand now takes the book off "Recently read" and "New books". The server stores the time of the move, and the book comes back to "Recently read" only when the reader opens the book again. One new column, `book.shelved_at`, needs the server migration.
- 2026-12-03: Android caught up with the web round: search, shelf editing, "New shelf…" in the move sheet, "Edit shelves" on shelf titles and in the "⋯" menu, the look screen, and dragging a book onto a shelf. The "Continue reading" row is gone from Android too. Typecheck and lint pass in all three packages. Not checked by eye yet.
- 2026-12-04: Android icons added. The phone now draws the same lucide glyphs as the web in the view bar, search, add button, sheets, shelf editing, shelf titles and look screen. Android icons take a color token, so a plus draws white on the accent button and a trash draws red. A final review fixed 27 small issues and flagged 10 structural ones (raw text sizes and hit areas, drag on the JS thread, the default look rebuilt in 7 places, duplicated spine packing). Typecheck and lint pass. Nothing was checked by eye yet.
- 2026-12-04: The 10 flagged review findings are fixed. The phone takes text sizes from the shared text scale and touch areas from `constants_hitArea`. The phone's book drag now runs on the UI thread with Reanimated, and only tells the JS thread when a drag starts, when the shelf under the finger changes, and when the drag ends. The web and the phone share the default look (`constants_libraryLook.DEFAULT`), the spine packing (`libraryShelf_packBoards`), the look preview (`libraryShelves_preview`) and the listed book schema (`schema_listedBook`). The web view switcher uses `JlmrSegments`. Typecheck and lint pass in all three packages. Nothing was checked by eye yet.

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
| LMD14 | 2026-12-03 | Boards, cover grid items and list rows use `content-visibility: auto`. | The browser skips layout and paint for parts far off screen, so a library of hundreds of books stays fast with no virtual-list code. |
| LMD15 | 2026-12-03 | The book, shelf and look logic lives in `shared`, and both apps draw from it. | One grouping and one color rule, so the web and the phone show the same library. |
| LMD16 | 2026-12-03 | "Remove from this device" writes a local mark per user. The downloader skips a marked book until the reader taps it. | Without the mark, the next sync downloads the book again. |
| LMD17 | 2026-12-03 | A book missing from `listBooks` leaves the phone only when this device holds an upload row for it, and never when the server lists no books at all. | A server that lost its data answers with an empty list, and that answer must never empty the phone. |
| LMD18 | 2026-12-03 | Removing a book sends its unsent reading time first. Deleting a book from all devices drops the unsent reading time. | Removing keeps the reading history. A deleted book has nowhere on the server to keep the history. |
| LMD19 | 2026-12-03 | A move by hand takes a book off "Recently read" and "New books" until the reader opens the book again. This replaces the part of LMD10 that kept a recent book on "Recently read" after a move. | Owner's call: a reader who stops reading a book wants to put the book away. |
| LMD20 | 2026-12-03 | On Android, a long press picks a book up for dragging, and letting go without moving opens the book's actions. A drag reaches the shelves on screen. | The phone has no right-click, so the long press serves both. "Move to shelf" reaches shelves off screen. |
| LMD21 | 2026-12-03 | The Android look screen uses − and + buttons in place of sliders. | React Native has no slider of its own, and a slider library adds native code. |
