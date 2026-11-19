# Library management

## Why

The library only grows. Testing many PDFs fills the device and the list.

## Checklist

- [ ] Remove a book from the library. Delete the PDF, the saved reading location (`files/locations/<id>.json`), and the book's cached page images.
- [ ] Delete a book from the server too: the `book` row, its sessions, and the PDF in MinIO (card 03 step 6.5). Out of scope for 6.5 (owner, 2026-11-18, Q4).
- [ ] Removing a book from this device only must stop U5's downloader from fetching the book again, for example by keeping a "removed here" mark per user and book. Today the downloader fetches every server book the device lacks (card 03 LS32).
