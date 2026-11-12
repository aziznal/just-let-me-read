# Idea bin

Ideas worth keeping that are not planned work yet. An idea becomes a card in `todo/` once we decide to build it.

| Id | Idea | Notes |
|----|------|-------|
| I1 | **Auto zoom to margins**, on by default. Opening a page zooms so the text block fills the screen width. | Probably needs no ML. A first version scans the rendered bitmap for the bounding box of non-background pixels, the way scanner apps crop. ML might help later with page numbers, headers, or scan noise that widen the box. A manual Margins preset is now on the renderer card (`getContentBounds`). What is left of this idea: margins on by default. |
| I2 | **Upscale low-quality pages.** Scanned books with low resolution get sharpened. | Needs a super-resolution model, either on-device or on the server. Upscaled pages could be cached per book. |
| I3 | **Notes attached to pages or locations**, synced. | Also tracked as `todo/04-notes.md`. |
