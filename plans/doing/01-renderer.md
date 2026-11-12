# Renderer

## Why

The renderer is the reason the app exists. A reader with bad zoom or bad dark mode makes every other feature pointless. This card proves the renderer on the owner's Android tablet before any server, auth, or library work starts.

## Goal

Open one PDF bundled with the app on the Android tablet. Read the PDF comfortably with zoom, axis-lock, and dark mode. The code must take any PDF path, so later test PDFs drop in without code changes.

## Approach

```
┌──────────────────────────── React Native (TypeScript) ───────────────────────────┐
│  Viewport: gestures (gesture-handler), zoom + axis-lock (reanimated), dark mode  │
│        ▲ page image (file URI)                    │ renderPage(path, page, width) │
└────────┼──────────────────────────────────────────┼──────────────────────────────┘
┌────────┴──────────────────────────────────────────▼──────────────────────────────┐
│  Local Expo module (Kotlin): opens the PDF with android.graphics.pdf.PdfRenderer, │
│  draws one page into a Bitmap, saves the Bitmap as a PNG in the cache folder      │
└──────────────────────────────────────────────────────────────────────────────────┘
```

1. `PdfRenderer` is an Android Java API. JavaScript cannot call `PdfRenderer` directly.
2. A **local Expo module** is a small Kotlin package inside the app repo. The Expo Modules API exposes Kotlin functions to JavaScript. Docs: https://docs.expo.dev/modules/get-started/
3. The local Expo module renders a page to a PNG file. JavaScript shows the PNG and owns every gesture.
4. Native code forces a **development build**. Expo Go cannot load our Kotlin module, so the app runs through `npx expo run:android` on the tablet.

## Checklist

### Setup
- [x] Owner places the test PDF in the repo: `Inspired - Marty Cagan-2.pdf` (9.9 MB) at the repo root.
- [x] Decide where the test PDF lives in the app (Q5: bundled asset).
- [x] Install a JDK and the Android SDK on the Mac.
- [x] Create a tablet emulator.
- [x] Get a development build running on the emulator (`pnpm android`).
- [x] Bundle the test PDF as an app asset.
- [ ] Run the development build on the real tablet at milestones (gestures, performance).
- [ ] Allow landscape orientation. `app.json` currently locks the app to portrait.

### Native module
- [x] Scaffold a local Expo module: `modules/pdf-pages`, native name `PdfPages`.
- [x] Kotlin: `getPageCount(path)`. Returns 298 for the test book, which matches macOS Spotlight metadata.
- [ ] Kotlin: `getPageSize(path, page)`. Returns the page size in PDF points, used for layout before rendering.
- [ ] Kotlin: `renderPage(path, page, widthPx)`. Returns a cached PNG file URI.
- [ ] Close each `PdfRenderer.Page` and the `PdfRenderer` after use. Android allows only one open page per renderer at a time.

### Viewport
- [ ] Show one page, fit to screen width.
- [ ] Scroll through all pages (vertical list, render pages near the screen only).
- [ ] Pinch zoom.
- [ ] Re-render the visible page at higher resolution once a zoom gesture ends, so text stays sharp.
- [ ] Axis-lock: a toggle that limits panning to the vertical axis while zoomed.
- [ ] Margin crop: zoom to a fixed horizontal band so fat margins sit off-screen.

### Dark mode
- [ ] Invert colors, then rotate hue 180° (see Q6 for where).
- [ ] Toggle between light and dark while reading.

### Reading location
- [ ] Track the current page and scroll offset in memory.
- [ ] Propose the reading location format (PROJECT.md Q3) based on what the viewport needs.

### Generalize
- [ ] Test with at least two more PDFs: one scanned book and one with fat margins.

## Open questions

- Q6. Where does dark mode run? Option A: React Native `filter` style on the page image. Option B: a Kotlin `ColorMatrix` applied while drawing the Bitmap. Option A toggles instantly. Option B needs a re-render but works on every Android version. Leaning A for now. Revisit when the dark mode work starts.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| R1 | 2026-11-12 | Native module returns PNG files instead of drawing in a native view. | JavaScript keeps full control of gestures. PNG files are simple to debug. A native view stays an option if PNG files prove too slow. |
| R2 | 2026-11-12 | Q5 resolved: bundle the test PDF as an app asset for now. | Simplest path for the spike. Opening from device storage comes with the local library card. |
| R3 | 2026-11-12 | Iterate on a tablet emulator. Check on the real tablet at milestones. | The tablet is hard to reach. Local builds need the Android SDK anyway, so the emulator costs little extra. |

## Notes

- 2026-11-12: Card created. Renderer chosen as the first work item (PROJECT.md D1).
- 2026-11-12: Git repo moved from `just-let-me-read/` to the repo root. History kept. The Mac has no JDK and no Android SDK yet. `adb` is installed through Homebrew.
- 2026-11-12: Toolchain installed, following the Expo SDK 58 setup page:
  - JDK: Azul Zulu 17 (`brew install --cask zulu@17`). `JAVA_HOME` in `~/.zshrc` now points at `/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home`. The old value pointed at a missing Homebrew `openjdk@17`.
  - Android Studio through Homebrew (`android-studio` cask). Not opened yet.
  - SDK at `~/Library/Android/sdk`: Platform 36 and its sources, Build-Tools 36.0.0, platform-tools, emulator, cmdline-tools, and the Android 36 Play Store arm64 system image. `ANDROID_HOME` and PATH lines added to `~/.zshrc`.
  - Emulator `jlmr_tablet`: Pixel Tablet profile, Android 16, 2560×1600. Start it with `emulator -avd jlmr_tablet`.
- 2026-11-12: Test PDF copied to `assets/books/test-book.pdf` (git-ignored). Added `expo-asset` and `expo-file-system` as direct dependencies, because pnpm blocks imports of packages that `package.json` does not list. `src/app/index.tsx` copies the PDF to the cache folder with `Asset.downloadAsync()` and shows the file path and size. `expo install` added the `expo-asset` config plugin to `app.json`, so this step needs a rebuild. `expo lint` set up ESLint on its first run (`eslint`, `eslint-config-expo`, `eslint.config.js`). Checked in the emulator: the screen shows the cache path and 9.4 MB.
- 2026-11-12: Scaffolded `modules/pdf-pages` with `create-expo-module` 58.0.4 (template 58.0.9), Android only, AsyncFunction example only.
  - `create-expo-module` 58.0.4 imports `@expo/env` without declaring the package, so the plain `pnpm create expo-module` crashes. Working command: `pnpm --package create-expo-module@58.0.4 --package @expo/env dlx create-expo-module <name> --local ...`.
  - With `--local`, the path argument is relative to `modules/`. Passing `modules/pdf-pages` created `modules/modules/pdf-pages`. Pass the bare name instead.
  - Deleted the template's `CHANGELOG.md` and `LICENSE` (Expo's own files). Kept `PdfPagesModule.web.ts` as an empty stub so a web bundle does not break.
  - `getPageCount(fileUri)` accepts a `file://` URI or a plain path. `PdfRenderer` takes ownership of the file descriptor and closes the descriptor on `close()`. If the constructor throws, our code closes the descriptor itself.
  - Added `/modules/*/android/build` and `/.gradle` to the app `.gitignore`.
