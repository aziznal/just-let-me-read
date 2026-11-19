# Getting books in

## Why

Today a PDF enters the library only through the file picker, one pick at a time, named after its filename. Every other route a reader expects is missing. From the owner's review of upload pain points (card 03, 2026-11-18).

## Checklist

- [ ] P2. "Share to jlmr" and "Open with jlmr" from the browser, email or Files. Needs an Android intent filter in `app.json`, which is native config.
- [ ] P7. Titles from the PDF's own title metadata by default, with the filename as the fallback. A setting, or a checkbox while adding, keeps the filename instead. Titles stay editable.
- [ ] P8. "Replace file": attach a new edition or an annotated copy to an existing book, and carry the reading spot over when the page counts line up. Today LS12 makes any new file a new book.
- [ ] P9. Folder import and a watched folder, such as `Download/Books`, that imports new PDFs by itself. Rules decide what counts as a book, for example a minimum page count or a filename pattern.
- [ ] P13. Import from where libraries already live: Calibre, Zotero, a Google Drive folder. Regular readers want this too, not only power users.
