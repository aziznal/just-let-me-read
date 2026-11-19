# Colored fringes on text edges

## Why

Text edges show thin blue and orange fringes in both light and dark mode. The fringes make text look blurry up close.

## Checklist

- [ ] Find the cause. The fringes show in light mode too, so the cause sits in rendering, possibly sub-pixel text from PdfRenderer.
- [ ] Fix, or record why the fringes stay.
