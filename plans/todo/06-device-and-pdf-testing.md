# Device and PDF testing

## Why

Everything so far ran on the emulator with one book. The real tablet and other kinds of PDFs are the cheapest way to find what still breaks.

## Checklist

- [ ] Run the app on the real tablet at milestones (gestures, performance). A release build on the emulator gives a first look at speed without dev-mode overhead (`pnpm android:release`).
- [ ] Test with at least two more PDFs: one scanned book and one with fat margins.
- [x] Decide on orientation. `app.json` locks the app to portrait, but the emulator runs the app in landscape anyway (renderer card notes). The rotation offset gap belongs here too: a change of screen width relays out the pages but keeps the old offsets.
  - 2026-11-17: Decided to follow the device. `app.json` orientation is `default`, because the owner reads in both orientations. On a width change, `PageList` restores the last settled reading location, so whatever sat at the top of the screen stays at the top (the owner chose the top over the screen center). The last preset zoom (Fit or Margins) is re-applied and re-centered. A pinch clears the preset. The location is only re-read after a user move, so rotating back and forth does not drift. Checked on the emulator: three round trips at page 70 with Margins kept the same location, and a round trip clamped at the end of the book came back exactly. The owner dropped the pinched-zoom check. Not checked: the keyboard leaving the page alone.
