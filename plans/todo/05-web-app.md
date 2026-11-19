# Web app

TanStack Start web app using pdf.js. Starts only after everything else is finished (PROJECT.md D6).

## Uploads

Drag and drop a PDF from the computer into the web app, from the first version (P10, owner, 2026-11-18). Uploads go through the same `library.startUpload` flow as the Expo app.

## Design system

The web app gets a design system modeled on the udao one: a UI kit of `Jlmr*` components, semantic color tokens, a text scale, the hit-area utilities, and the icon size rule from udao's `lib/css/`. The Expo app's tokens in `lib/design-tokens/` (CONVENTIONS.md T1–T7) are the starting point. No effort goes into the web design system before this card starts.

udao's `table-creation` skill (TanStack Table over the UI kit) gets ported with the design system, if the web app shows tables.
