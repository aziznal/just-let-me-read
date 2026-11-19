# Tiled rendering

## Why

Page renders are capped at 16 megapixels, because Android refuses to draw a bitmap over 100 MB. Above about 1.6× zoom in landscape, text gets soft. Rendering only the visible part of a page lifts the cap.

## Checklist

- [ ] Kotlin: render a part of a page (`PdfRenderer.Page.render` takes a transform matrix).
- [ ] Viewport: request and place tiles for the visible area once a zoom settles.
