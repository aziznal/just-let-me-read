# Reliable transfers and device storage

## Why

A stable app in 2026 does not lose a half-done upload, and does not fill the device with PDFs nobody is reading. From the owner's review of upload pain points (card 03, 2026-11-18).

## Checklist

- [ ] P3. Resumable uploads and downloads. A dropped connection continues where it stopped instead of starting over. S3 multipart upload for uploads, ranged GETs for downloads.
- [ ] P4. Transfers keep going when the app is in the background, through an Android background task.
- [ ] P5. Offload. A PDF that is safely on the server can lose its local copy, and downloads again when opened. Automatic by default: offload the books read longest ago first, and keep every book read in the last 60 days. The reader can change the number of days, and can offload or keep a book by hand.
- [ ] Uploads ask before using mobile data, like downloads do (card 03 LS32). Today the uploader sends on any network. Found in U7 testing, 2026-11-18.
