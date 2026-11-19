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

## Next up

The queue is empty. On 2026-11-13 the owner closed the card and moved every open item to its own card in `todo/`.

## Checklist

### Setup
- [x] Owner places the test PDF in the repo: `Inspired - Marty Cagan-2.pdf` (9.9 MB) at the repo root.
- [x] Decide where the test PDF lives in the app (Q5: bundled asset).
- [x] Install a JDK and the Android SDK on the Mac.
- [x] Create a tablet emulator.
- [x] Get a development build running on the emulator (`pnpm android`).
- [x] Bundle the test PDF as an app asset.
- [ ] Moved to `todo/06-device-and-pdf-testing.md`: run the development build on the real tablet.
- [ ] Moved to `todo/06-device-and-pdf-testing.md`: decide on orientation. `app.json` locks the app to portrait, but the emulator runs the app in landscape anyway (see notes).

### Native module
- [x] Scaffold a local Expo module: `modules/pdf-pages`, native name `PdfPages`.
- [x] Kotlin: `getPageCount(path)`. Returns 298 for the test book, which matches macOS Spotlight metadata.
- [x] Kotlin: `getPageSizes(path)`. Returns every page size in PDF points in one pass, used for layout before rendering. Replaced the earlier per-page `getPageSize`.
- [x] Kotlin: `renderPage(path, page, widthPx)`. Returns a cached PNG file URI.
- [x] Close each `PdfRenderer.Page` and the `PdfRenderer` after use. Android allows only one open page per renderer at a time.
- [x] Measure `renderPage` time per page. Logged under the `PdfPages` logcat tag.
- [x] Kotlin: `getContentBounds(path, page)`. Returns the box around all ink on a page, as page fractions, or null for a blank page.
- [x] Clear the page cache (N3). Least recently used trim above 200 MB, down to 150 MB (R12).
- [x] Cancel queued renders for rows that scrolled away (N2). A JS render queue (R11). A fast fling queues every page passed over, and the queue runs one render at a time.

### Viewport
- [x] Show one page, fit to screen width.
- [x] Scroll through all pages (vertical list, render pages near the screen only).
- [x] Pinch zoom.
- [x] Re-render the visible page at higher resolution once a zoom gesture ends, so text stays sharp.
- [x] Axis-lock: a four-way toggle (Free, Auto, Horizontal, Vertical) in a placeholder toolbar. Auto is the default.
- [x] Zoom range 0.25–8. Pages narrower than the viewport sit centered.
- [x] Go to page: a number box in the placeholder toolbar. The box placeholder shows the current page.
- [ ] Moved to `todo/10-tiled-rendering.md`: tiled rendering of only the visible part of a page. Needed for sharp text above about 1.6× zoom in landscape, because page renders are capped at 4096 px wide.
- [ ] Moved to `todo/07-reader-toolbar.md`: auto-hide the toolbar. A single tap on the page toggles the toolbar between shown and hidden. The open page must not shift when the toolbar shows or hides. Likely approach: the toolbar floats over the viewport instead of sitting above it, so the viewport height never changes. A tap must also not fire at the start of a pan or pinch.
- [ ] Moved to `todo/07-reader-toolbar.md`: design the real reader toolbar. `src/reader/ReaderToolbar.tsx` is a placeholder that collects controls until then.
- [x] Glitch-free zoom: own viewport (R9). Pages lay out once, and zoom plus pan are one UI-thread transform. Retires the zoom-commit flash item.
- [x] Zoom presets in the placeholder toolbar: Fit (zoom 1) and Margins (text block fills the screen width), plus a zoom % readout. Checked on the emulator, by script and by the owner.
- [ ] Moved to `todo/08-margins-by-default.md`: margins on by default when a book opens (idea I1). Needs a decision on whether the zoom follows the text as pages change.

### Dark mode
- [x] Invert colors, then rotate hue 180°. A `filter` style on the viewport (R10).
- [x] Toggle between light and dark while reading: a Dark button in the placeholder toolbar.
- [ ] Moved to `todo/07-reader-toolbar.md`: dark toolbar and app chrome. Only the pages go dark for now.
- [ ] Moved to `todo/09-text-edge-fringes.md`: look into the colored fringes on text edges (blue and orange). The fringes show in light mode too, so the cause sits in rendering, possibly sub-pixel text from PdfRenderer.

### Reading location
- [x] Track the reading location in memory (N4, R13).
- [x] Propose the reading location format (PROJECT.md Q3). Owner picked `{ page, pageY, zoom, centerX }` (D9).
- [x] Save the reading location to disk and restore the reading location when the book opens. Done on the library card (L4).

### Generalize
- [ ] Moved to `todo/06-device-and-pdf-testing.md`: test with at least two more PDFs.

## Open questions

- ~~Q6. Where does dark mode run?~~ Resolved by R10. Option A: React Native `filter` style on the page image. Option B: a Kotlin `ColorMatrix` applied while drawing the Bitmap. Option A toggles instantly. Option B needs a re-render but works on every Android version. Leaning A for now. Revisit when the dark mode work starts.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| R1 | 2026-11-12 | Native module returns PNG files instead of drawing in a native view. | JavaScript keeps full control of gestures. PNG files are simple to debug. A native view stays an option if PNG files prove too slow. |
| R2 | 2026-11-12 | Q5 resolved: bundle the test PDF as an app asset for now. | Simplest path for the spike. Opening from device storage comes with the local library card. |
| R3 | 2026-11-12 | Iterate on a tablet emulator. Check on the real tablet at milestones. | The tablet is hard to reach. Local builds need the Android SDK anyway, so the emulator costs little extra. |
| R4 | 2026-11-12 | Page list uses React Native's `FlatList` with `getItemLayout`. | No new dependency. All row heights are known from `getPageSizes`, so the list never measures rows. Switch to `@shopify/flash-list` if scrolling stutters. |
| R5 | 2026-11-12 | Kotlin renders one page at a time (a lock around `renderPage`). | A 2560 px page bitmap is about 30 MB. Parallel renders while scrolling would risk running out of memory. |
| R6 | 2026-11-12 | Axis lock is a visible toggle, Auto by default. Modes: Free, Auto, Horizontal, Vertical. | A behavior the reader cannot see or change feels broken. The placeholder toolbar also reminds us to design the real controls. |
| R12 | 2026-11-12 | The page cache is capped. After each new render, Kotlin deletes the least recently used files once the cache passes 200 MB, until the cache is under 150 MB. A cache hit updates the file's modified time, which serves as the "last used" time. Page images use expo-image `cachePolicy="memory"`. | Every zoom step adds PNG files, and one day of testing left 379 files (73.5 MB). Android may clear the cache folder under storage pressure, but only when storage runs low. expo-image's disk cache also stored a second copy of every page (72 MB). |
| R11 | 2026-11-12 | Page renders go through a JS queue (`src/reader/renderQueue.ts`) that sends Kotlin one request at a time. An unmounted row takes its request back. The queue serves the request closest to the page at the top of the screen first. | Kotlin renders one page at a time anyway (R5), so the queue costs no speed. Cancelling in JS needs no native code. A render already running in Kotlin still finishes, because PdfRenderer cannot stop mid-render. |
| R10 | 2026-11-12 | Q6 resolved: dark mode is a React Native `filter` (`invert(1)`, then `hue-rotate(180deg)`) on the viewport view. | Android draws a filtered view into an offscreen buffer the size of that view. The viewport is screen-sized. The content view is the whole book, about 570,000 dp tall. A filter on each page would apply before the zoom transform and soften zoomed text. The filter toggles instantly with no re-render. It needs Android 12 (API 31) or newer. |
| R9 | 2026-11-12 | Own viewport: pages lay out once at zoom 1 in one absolutely positioned column. Zoom and pan are one transform (`offset + zoom × point`) held in Reanimated shared values. Our own pan, pinch and fling gestures write the transform. Replaces the scroll views of R4 and the pan workaround of R7. | The old design changed the layout at the end of each zoom and handed a UI-thread transform over to JS-thread scroll positions. Each handoff could land a frame late, and scroll views clamp positions past their old content size. With one transform there is no handoff. |
| R8 | 2026-11-12 | The Margins preset scans the current page plus the next 3 pages and zooms to the union of their content boxes, with 2% padding per side. | Books shift the text block left and right on facing pages. One page alone would fit one side and clip the next page. |
| R7 | 2026-11-12 | Free pan uses our own pan gesture plus Reanimated `scrollTo`, instead of a 2D scroll view. | Android has no scroll view that pans diagonally. Driving the two existing scroll views keeps `FlatList` virtualization working. |
| R13 | 2026-11-12 | The reader tracks the reading location (D9) in memory. `PageList` reports the location through `onLocationChange` once the pages stop moving: after a pan or fling, a pinch glide, a preset, or a page jump. The screen keeps the latest location in a ref. | One report per stop keeps the per-frame path free of JS work. A ref holds the location without re-rendering the screen, because nothing on screen shows the location yet. Update: the ref is gone. The reader now saves each report to disk (library card, L4). |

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
- 2026-11-12: Added `getPageSize` and `renderPage`. The screen shows page 1 fitted to the screen width.
  - `renderPage` fills the bitmap white before drawing, because `PdfRenderer` leaves unpainted areas transparent.
  - Cache layout: `cache/pdf-pages/<hash of PDF uri>/page-<index>-w<width>.png`. The PNG is written to a `.partial` file first, then renamed.
  - The screen renders at physical pixels (`screen width × PixelRatio`). The emulator is 2560×1600 at 320 dpi, so page 1 rendered 2560 px wide.
  - Page 1 of the test book is landscape (2560×1872 when rendered). The cover image sits inside white margins on the PDF page itself. Good test case for margin crop.
  - The app runs in landscape although `app.json` sets portrait. Likely cause: Android 16 ignores orientation locks on large screens for apps targeting SDK 36. Not verified against docs yet.
- 2026-11-12: Page list in `src/reader/PageList.tsx`. `FlatList` with `windowSize={3}`, so about one screen above and below stays mounted. Each row renders its page on mount and shows a white placeholder until the PNG arrives.
  - Timing on the emulator at 2560 px, pages 1–21: `PdfRenderer` drawing takes 24–99 ms. PNG encoding takes 91–228 ms. PNG encoding costs 2–4× the drawing.
  - In landscape one page spans more than one screen, so a page finishes long before the reader reaches the next one. A fast fling can still outrun the renders.
  - If renders fall behind, the first fix is a cheaper encoding than PNG (decision R1).
- 2026-11-12: Pinch zoom written and tested by the owner on the emulator (⌘-drag).
  - Layout math moved to `src/reader/pageLayout.ts`: row layout, plus a `ListAnchor` (row index + fraction down the row) that keeps a spot fixed across a zoom change.
  - `PageList` zooms in two phases. While pinching, a Reanimated transform scales the whole list around the pinch start point. On release, the zoom is committed: pages lay out at `width × zoom`, both scroll positions jump so the pinch point stays put, and the transform resets.
  - A horizontal `ScrollView` wraps the vertical `FlatList` for left-right panning. Both come from Gesture Handler, so they cooperate with the pinch.
  - Zoom range 1–4. Page renders are capped at 4096 px wide (~85 MB bitmap). Beyond the cap, pages show stretched. Tiled rendering of the visible part only would lift the cap.
  - Root layout now wraps the app in `GestureHandlerRootView`.
  - React Compiler lint rejects `sharedValue.value = x`. Reanimated's `.get()` / `.set()` pass the lint.
  - Scripted pinch through `adb shell sendevent` fails: the Play Store system image has no root, so `/dev/input` is not writable. Pinch tests need a human, or a `google_apis` (non-Play) image that allows `adb root`.
  - First try failed: the pinch never activated, and swipes only scrolled. Cause: Gesture Handler runs one gesture at a time by default, and a scroll view activated first. Fix: `simultaneousWith={pinch}` on both scroll views.
- 2026-11-12: Axis lock. `AxisMode` is `auto | horizontal | vertical`. `horizontal` turns off the vertical `FlatList` scrolling. `vertical` turns off the horizontal `ScrollView`. `auto` leaves both on, and Android hands each swipe to one direction. Pinch zoom works in every mode. The toggle sits in `ReaderToolbar`, above the pages. Checked on the emulator with taps and swipes.
- 2026-11-12: Owner feedback round: zoom out below 1, a "no lock" pan mode, a bigger max zoom, go to page, and two ideas for the bin (`plans/ideas.md`).
  - Zoom range is now 0.25–8. The pinch commit measures x from the page's left edge, because a narrow page sits centered.
  - Centering a narrow page: `contentContainerStyle` with `minWidth` or `flexGrow` did not center the list inside the horizontal `ScrollView`. A wrapper `View` with `width: max(viewport, page)` and `alignItems: center` works.
  - `free` pan mode: Android scroll views move along one axis each, so diagonal panning needs our own gesture. Both scroll views turn off. A one-finger pan gesture writes a target position into shared values. A `useAnimatedReaction` calls Reanimated `scrollTo` on both scroll views on every change. On release, `withDecay` gives fling momentum within the scroll bounds. A pinch cancels a running fling. Pinch and pan are combined with `useSimultaneousGestures`.
  - Both scroll view refs are now `useAnimatedRef`, usable from the JS side (`.current`) and from the UI thread (`scrollTo`).
  - Go to page: `PageList` exposes a `goToPage` handle (React 19 `ref` prop plus `useImperativeHandle`) and reports the top page through `onPageChange`.
  - Checked on the emulator: go to page 150 lands on page 150. A diagonal swipe in Free mode scrolls the list. Narrow pages sit centered. Not checked: diagonal panning while zoomed in, which needs a human pinch.
  - Pushback recorded in the idea bin: auto zoom to margins likely needs no ML. A bounding box scan of the rendered bitmap is a classic first version.
- 2026-11-12: Zoom presets, Fit and Margins.
  - Margin crop and idea I1 now share one mechanism. Kotlin draws the page 300 px wide, counts ink pixels per row and column, and returns the first and last rows and columns with at least 2 ink pixels. A pixel is ink when any color channel is below 200 out of 255.
  - `PageList` gained a `zoomToFit(left, right)` handle. The pinch commit and the presets share one function, `zoomKeeping`, so the scroll math lives in one place.
  - Fixed a latent bug while moving the code: a commit at the same zoom (a pinch held at max zoom) left a pending scroll that never applied, because React skips the re-render. The same-zoom path now scrolls directly.
  - The emulator crashed in the middle of the test.
  - Owner found a bug: after a pinch or a Margins tap, the view landed left of the target. Cause: a scroll view clamps `scrollTo()` to its current content size, and the scroll ran in `useLayoutEffect`, before the new, wider content size reached the native view. A temporary log showed Margins asking for x = 87 and landing at x = 0. Fix: a scroll position past the old content size waits in `pendingX` or `pendingY` until the scroll view's `onContentSizeChange` fires. Checked on the emulator: Margins on the cover now centers the content box. Pinch needs an owner check.
- 2026-11-12: Owner asked for zooming with no glitches. Rewrote `PageList` as an own viewport (R9).
  - A worklet works out the on-screen rows from the transform with a binary search (`rowAt` in `pageLayout.ts`). Only those rows plus one page each side stay mounted.
  - Pinch keeps the content point under the starting focal point under the fingers, so a pinch also pans when the fingers move. On release, the offsets glide back into bounds in 200 ms.
  - Auto axis mode now picks one axis per swipe from the swipe's first movement.
  - Presets animate over 200 ms.
  - Pages re-render when a zoom settles, at a resolution snapped up to a √2 ladder, so small zoom changes reuse cached bitmaps.
  - expo-image shrinks bitmaps to the layout size by default. `allowDownscaling={false}` keeps the full bitmap, because the transform scales the view up.
  - The render cap is now 16 megapixels instead of 4096 px wide. Android refuses to draw a bitmap over 100 MB, and a 4096 px wide page of this book is just over 100 MB.
  - Checked on the emulator: vertical swipe in Auto mode, go to page 40, Margins on page 40 (113%, text fills the width), diagonal swipe in Free mode. No errors in logcat. Not checked: pinch and fling feel, which need a human.
  - Known gap: a change of screen width (rotation) relays out the pages but keeps the old offsets.
- 2026-11-12: Owner found a sideways jump to the right right after releasing a pinch. Cause: Gesture Handler on Android ends a pinch only on `ACTION_UP`, when the last finger lifts. After the first finger lifts, `ScaleGestureDetector` puts the focal point on the remaining finger. The pinch follows the focal point, so the page jumped by half the finger distance. Fix: pinch updates with `numberOfPointers < 2` are ignored. Gesture Handler reports `pointerCount - 1` on the `ACTION_POINTER_UP` event itself, so the lift event is ignored too. Source: `PinchGestureHandler.kt` line 91 and `GestureHandler.kt` line 400 in react-native-gesture-handler 3.3.0. Owner confirmed: pinch release no longer jumps.
- 2026-11-12: Dark mode (N1). A `filter` on the viewport, toggled by a Dark button. Checked on the emulator: the page turns to white text on black, the page gap turns dark gray, and panning works while dark. No errors in logcat. Spotted colored fringes on text edges in both modes, and logged them as a checklist item.
- 2026-11-12: N2, cancel queued renders. Measured with a script: jump to a page at zoom 1, fling down 3 times, count the renders in the `PdfPages` log.
  - Before: landed on index 137 after rendering 131 to 138. Six renders went to pages flown past.
  - After, with newest-first: 5 renders. Only the render already running in Kotlin was wasted. But the landing page rendered 4th, because all mounted rows ask at once and newest-first picks the bottom row.
  - After, with closest-to-focus-page first: runs from pages 70, 160 and 180 wasted at most 1 render, the one already running. The landing page rendered right after that render.
  - One run (from page 50) rendered every page passed. That run started 3 seconds after the code change, so Metro was likely still reloading. The three runs after it were clean.
- 2026-11-12: N3, page cache trim.
  - Found during measuring: expo-image's own disk cache (`image_manager_disk_cache`) held 72 MB of copies of our PNGs. `cachePolicy="memory"` stops new copies. The existing 72 MB stays until expo-image evicts it, or until the app's cache is cleared.
  - Test build with temporary limits of 60 MB and 40 MB: the first new render deleted 170 files in 29 ms and left 39.9 MB. The next render did not trim. Opening the oldest cached page (index 38) moved its modified time from 14:28 to 14:58. Real limits restored and rebuilt.
  - After the rebuild, 3 new renders left expo-image's disk cache unchanged at 72,136 KB.
- 2026-11-12: Owner found a bounce during presets: switching between Margins and Fit now and then bobbed the page up and down before it settled. Seen most at a page boundary deep in the book.
  - Measured with a script: 10 Margins/Fit round trips per screen recording on page 228, tracking the gray page gap in one pixel column per frame. Glitch frames had the gap swing about 500 px away from its resting row, then come back.
  - Ruled out: separate JS-to-UI hops (moving the preset into one `scheduleOnUI` call reduced the glitch but did not cure it), and React row mounting (pausing visible-row updates during a preset still glitched).
  - Cause: a preset ran three `withTiming` animations, one each for zoom, offsetX and offsetY. An animation started outside a frame reads the clock at the moment of its own `.set()` (comment in Reanimated 4.7.1 `src/animation/timing.ts`, line 107). The three start times could differ by about 1 ms. offsetY equals zoom × the distance down the book, about 430,000 px at page 228, so 1 ms of drift is a 500 px swing. The clock reads sometimes landed on the same tick, which made the glitch occasional.
  - Fix: one shared value, `glide`, runs from 0 to 1. A `useAnimatedReaction` sets zoom and both offsets from `glide` on every frame, so the three cannot drift apart. `stopMotion()` cancels `glide` too. The pinch release glide keeps two separate offset animations, because the zoom does not change during that glide.
  - Typecheck and lint passed. The scripted 30-round-trip check was stopped before a result at the owner's request. Owner checked by hand: no bounce so far.
- 2026-11-12: N4, reading location in memory. Owner picked the page-relative format (D9) over page-only and over raw pixel offsets.
  - `locationFromTransform` in `src/reader/readingLocation.ts` converts the transform into a location. `pageY` is measured against the row height, gap included.
  - Checked on the emulator with a temporary log: a jump to page 228 reported page 227, pageY 0, zoom 1, centerX 0.5. A swipe, a fling, Margins and Fit each reported once, with pageY kept across both presets.
  - Bug found during the check: the preset report showed zoom 1.0002 after Fit. The `glide` callback runs before the reaction applies the last frame, so the report read the frame before. Fix: the callback applies the final values before reporting. Fit now reports zoom 1 exactly.
  - Typecheck and lint passed. The temporary log is removed.
