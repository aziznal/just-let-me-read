# Idea bin

Ideas worth keeping that are not planned work yet. An idea becomes a card in `todo/` once we decide to build it.

| Id | Idea | Notes |
|----|------|-------|
| I1 | **Auto zoom to margins**, on by default. Opening a page zooms so the text block fills the screen width. | Probably needs no ML. A first version scans the rendered bitmap for the bounding box of non-background pixels, the way scanner apps crop. ML might help later with page numbers, headers, or scan noise that widen the box. A manual Margins preset is now on the renderer card (`getContentBounds`). What is left of this idea: margins on by default, now the card `todo/08-margins-by-default.md`. |
| I2 | **Upscale low-quality pages.** Scanned books with low resolution get sharpened. | Needs a super-resolution model, either on-device or on the server. Upscaled pages could be cached per book. |
| I3 | **Notes attached to pages or locations**, synced. | Also tracked as `todo/04-notes.md`. |
| I4 | **Closed-book view of progress.** A toolbar button shows the book as a closed hardcover in an isometric view, with a bookmark sticking out of the top at the current spot. The owner does this with paper books to see how far along a book is. | The bookmark sits at the current page divided by the page count, along the page block. The page block's thickness can follow the page count, so a long book looks thick. The cover can be the PDF's first page, which `PdfPages.renderPage` already renders. A fixed isometric angle may need no 3D library: three faces drawn with 2D skew transforms. Later, the other devices' spots (I9 on card 03) could show as more bookmarks, one colour per device. |
| I5 | **Export the whole library** as one download: the PDFs plus reading data, sessions and notes as plain JSON. Tell readers up front that the library is exportable. | P11 from the owner's review of upload pain points (2026-11-18). Late in the project. A bring-your-own S3 bucket could follow. |
