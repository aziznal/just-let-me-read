# Local library

## Why

Testing the renderer on a new PDF meant bundling the PDF and rebuilding the app. A library on the device lets any PDF in under a minute, so testing more books gets cheap. The library is also the base for upload and sync later.

## Goal

Pick PDFs from the device, list them, open one in the renderer, and save the last reading location on the device. No server yet.

## Checklist

- [x] Add `expo-document-picker` (owner approved the dependency).
- [x] Library store: picked PDFs move into the app's document folder, and `library.json` lists the books (`src/library/library.ts`).
- [x] Library screen as the first screen, with a + button that opens Android's file picker, filtered to PDFs (`src/app/index.tsx`).
- [x] Reader on its own route, loading the book by id (`src/app/reader/[bookId].tsx`).
- [x] Stop bundling the test book. README explains `adb push` for test PDFs.
- [x] Save the reading location (D9) per book, and open each book at its saved location.
- [x] Remember the pan mode and dark mode across books and restarts (`src/reader/readerSettings.ts`, L5).
- [ ] Moved to `todo/11-library-management.md`: remove a book from the library.
- [ ] Moved to `todo/12-polish-and-motion.md`: opening a book looks nice: for example, the book zooms in from its row in the list. Later, owner's request.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| L1 | 2026-11-12 | Picked PDFs live in the app's document folder (`files/books/<id>.pdf`). The picker's cache copy is moved there, not copied. | Android may clear the cache folder under storage pressure. A move keeps one copy of each PDF on the device. |
| L2 | 2026-11-12 | The book list is a JSON file (`files/library.json`). Each entry holds id, title, page count and the time added. File paths come from the id. | A handful of books needs no database. Paths built from the id survive a change of the app's storage folder. |
| L4 | 2026-11-12 | Each book's reading location is its own file, `files/locations/<id>.json`. The reader saves on every location report (once per stop). Saves run one after another. `PageList` applies the saved location on its first layout. | One small file per book means a save never reads or rewrites the book list. Two writes in flight could finish out of order and keep the older location. The first layout is the first moment the viewport height is known, and the scroll bounds need the height. |
| L5 | 2026-11-13 | The pan mode and dark mode are app-wide reader settings in `files/reader-settings.json`, not per-book. The reader loads the settings before showing the pages. | A reader who wants dark mode or Vertical panning likely wants it in every book. Loading first means the pages never flash in the default settings. Per-book settings stay a small change if the owner asks. |
| L3 | 2026-11-12 | The library is the first screen (`/`), and the reader lives at `/reader/[bookId]`. | The library is where a reader starts. A route per book lets other screens open a book by id. |

## Notes

- 2026-11-12: First version of the library.
  - Checked on the emulator: `adb push` put the test PDF in Downloads, the + button opened the picker, the book showed with 298 pages, and tapping the book opened the reader with the title in the header. The PDF sits once in `files/books/`, and the picker's cache folder is empty. The library survived a force-stop and restart.
  - A pushed file does not show in the picker's Recent list until Android indexes the file. Downloads in the picker's side menu shows the file right away. A media scan broadcast also works: `adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/<name>.pdf`.
  - Page PNGs cached under the old bundled path stay until the cache trim (R12) deletes them, because the cache key is the PDF's path.
  - `app.json` still lists the `expo-asset` plugin. Nothing bundles a PDF now, but other assets may use the plugin, so the plugin stays.
- 2026-11-12: Reading location saved per book (L4).
  - New: `transformFromLocation` in `src/reader/readingLocation.ts`, the reverse of `locationFromTransform`. `PageList` takes `initialLocation`, and `src/library/library.ts` gained `loadLocation` and `saveLocation`.
  - Checked on the emulator: went to page 228, tapped Margins, swiped down a fifth of the page. The saved file held page 227 (zero-based), pageY 0.20, zoom 1.13. Back to the library and reopening showed the same screen. A force-stop and restart showed the same screen too.
  - The pan mode (Free, Auto, Horizontal, Vertical) and dark mode are not part of the location, so both reset when a book opens.
  - Typecheck and lint passed.
- 2026-11-13: Owner asked for the pan mode and dark mode to be remembered (L5). Checked on the emulator: set Vertical and Dark, force-stopped, reopened the book. Both came back, and the page showed dark from the first frame. The saved file held `{"axisMode":"vertical","darkMode":true}`. Typecheck and lint passed.
