# Web app

TanStack Start web app using pdf.js. Planned as the next card after the release build on the owner's phone (owner, 2026-11-19). The web app becomes the place to test in a browser and to design the look before carrying the look to mobile. Starting this card changes PROJECT.md D6, which says the web comes last. Record the new decision in PROJECT.md when the card moves to `doing/`.

## Uploads

Drag and drop a PDF from the computer into the web app, from the first version (P10, owner, 2026-11-18). Uploads go through the same `library.startUpload` flow as the Expo app.

## Styling approach (S5, owner, 2026-11-19)

The web and the Expo app each keep a styling system native to their platform. The agent translates each design change from one system to the other. Duplicated components and styles cost little when an agent writes both, so the two apps share only what must never drift.

| Id | Layer | Shared or duplicated | How |
|----|-------|----------------------|-----|
| S5.1 | Token values: colors, type scale, spacing, radii, durations | Shared | One TypeScript file in `shared/` holds the values. A small script generates the web's Tailwind v4 `@theme` CSS from that file. The Expo app imports the file directly. |
| S5.2 | Components and styles | Duplicated | Web: `Jlmr*` components in Tailwind, modelled on udao. Expo app: matching components with `StyleSheet`, under CONVENTIONS.md T1–T7. |
| S5.3 | Behaviour and logic | Shared | Schemas, the API types and plain logic files live in `shared/`. |

Rejected alternatives, with the reason for each:

1. Tailwind on both sides through Uniwind or NativeWind (S1). A young dependency in the mobile styling path, and web habits forced onto React Native. NativeWind v5 was still a release candidate in November 2026.
2. Tamagui (S3). The web app would be built with Tamagui instead of plain web tools.
3. React Strict DOM with StyleX (S4). Experimental, with mobile support incomplete.

The Expo app stays on plain `StyleSheet`. Unistyles 3 is the upgrade if app themes or phone-versus-tablet layouts start to hurt. The token file stays the same either way.

For each screen polished on the web, the report shows the browser and emulator screenshots side by side, so the owner can review both versions in one look.

## Design system

The web app gets a design system modeled on the udao one: a UI kit of `Jlmr*` components, semantic color tokens, a text scale, the hit-area utilities, and the icon size rule from udao's `lib/css/`. The Expo app's tokens in `lib/design-tokens/` (CONVENTIONS.md T1–T7) are the starting point, and they move into the shared token file (S5.1). No effort goes into the web design system before this card starts.

udao's `table-creation` skill (TanStack Table over the UI kit) gets ported with the design system, if the web app shows tables.

## Checklist

Feature parity with the Expo app, in this order. Each item is one reviewable step. The web app lives in `server/` (D10) and follows CONVENTIONS.md and the skills like the rest of the repo.

### Foundation

- [x] W1. PROJECT.md: record the new decision that replaces D6 (web after the phone release build, owner 2026-11-19).
- [x] W3. Tailwind v4 in `server/` through `@tailwindcss/vite`, with a script that generates the `@theme` CSS from the shared tokens.
- [x] W4. UI kit basics in `server/src/lib/ui/`: `JlmrButton`, `JlmrTextField`, `JlmrNotice`, the text scale, the icon size rule.
- [x] W5. TanStack Query and the oRPC client for the browser in `server/src/integrations/`, with `clientFn_x` options (CONVENTIONS.md).

### Account

- [x] W6. Sign in and sign up pages through the better-auth React client. Signed-out visitors go to sign in.
- [x] W7. The web browser registers as a device: a device id kept in the browser, and a default name such as "Chrome on macOS".

### Library

- [x] W8. Library page: every book on the server, with title and page count. The web keeps no local copies, so every book counts as on the server.
- [x] W9. Add books: drag and drop plus a file picker. The browser hashes the PDF (SHA-256), uploads through `library.startUpload` and a presigned PUT, and confirms with `library.finishUpload`. MinIO needs CORS for the browser PUT. Upload progress on the row.
- [x] W10. Duplicate check: a PDF already on the server says "already in your library" (U8).
- [x] W11. "Continue reading" row from `library.getLastRead`.
- [x] W12. "Sync" button that refreshes the library and sends unsent reading sessions.

### Reader

- [x] W13. Reader page with pdf.js: pages in one vertical scroll, rendered only near the screen.
- [x] W14. Zoom: ctrl+wheel and pinch on a trackpad, plus the zoom presets (fit width, margins).
- [x] W15. Dark mode: the same invert-and-rotate filter as D5.
- [x] W16. Reading location in the D9 format, saved in the browser.
- [x] W17. Move the plain logic the web needs into `shared/`: session tracker, jump guard, opening spot, last read. The Expo app imports the moved files.
- [x] W18. Reading sessions: track and send them like the Expo app (sessions saved in the browser until sent).
- [x] W19. Open at the newest spot with the "Continued from" note (I6), and jump protection (I7).
- [x] W20. Devices panel in the reader (I9).

### Finish

- [x] W21. Server README and root scripts updated, so the web app's setup stays runnable.
- [x] W22. Final code review over the web app.

### Owner feedback (2026-11-23)

- [x] W23. Drag the pages with the mouse, following the Pan mode.
- [x] W24. Fit and Margins fill the screen width. The 900 px column stays only as the opening size (changes WD3).
- [x] W25. Smooth zoom: the zoom glides to its target, and pages just off screen stay drawn.
- [x] W26. "Save this spot" button on the "Jumped from" note, on the web and on Android. The button commits the pending jump at once.
- [x] W27. Scroll step per book, in px, web only. Mouse wheel notches and the arrow keys use the step. The trackpad keeps native scrolling (owner pick 39.1). A switch turns smooth scrolling of a step off.
- [x] W28. Review picks (owner, "picks are fine"): a CONVENTIONS line allowing hooks that mirror the Expo app's files, `AxisModes`, `timeAgo` and the reader settings schema moved to `shared/`, `theme.css` ignored in git, ESLint in `server/`.

### Owner feedback (2026-11-23, second round)

- [x] W32. A Center zoom on the web. Center glides to zoom 1, the 900 px page column centered in the window, for readers who do not want the page as wide as the window.
- [x] W33. A Force switch next to Step, on the web. With Force on, every wheel event moves one step, with no check for a trackpad. The owner's Logitech MX Master 2 failed the notch check, so the step never applied to the owner's wheel.
- [x] W34. The page theme picks Light, Dark or System, on the web and on Android. System follows the device's light or dark setting and updates while the book is open.
- [x] W36. Ctrl+scroll zoom no longer flickers, and Cmd+scroll zooms too, on the web.
- [x] W38. A thrown mouse drag keeps scrolling and eases to a stop, on the web (Ariya Hidayat's kinetic scrolling). Smooth off turns the throw off.

### Later rounds

- [x] W31. A settings modal behind a cog button in the toolbar, on the web and on Android (owner, 2026-11-23). Pan and Theme move into the modal on both. Smooth scrolling and Force scroll step move in too on the web. Step stays in the web toolbar, because Step is saved per book.
- [x] W40. "Save spot" button in both toolbars: keeps a pending big jump, records the current spot as a session, and sends the unsent sessions at once without the 30-second send interval. The label shows Saving…, Saved or Not saved.

## Notes

- 2026-11-19: Card moved to `doing/`. Checklist W1–W22 written by the agent from the Expo app's features. The owner asked the agent to work through the list alone and report back when done, or on a serious issue that needs the owner's decision.
- 2026-11-19: W1 and W3–W21 built. Typecheck passes in `server/`, `shared/` and the Expo app, and the Expo app's lint passes. The server package has no lint script.
- 2026-11-19: The Chrome extension was not connected, so the agent tested in a headless Chrome driven through the DevTools protocol, with made-up PDFs. The checks that passed:
  - sign up, sign in, a wrong password, sign out, and the redirect to `/sign-in`;
  - upload of two PDFs with progress, the browser PUT to MinIO, and the "already in your library" notice;
  - "Continue reading" from this browser and from another device;
  - the reader: scrolling, the page field, ctrl+wheel zoom at the pointer, Fit, Margins, dark mode, the Auto and Vertical pan modes, the "Jumped from" note with Back, the "Continued from" note with "Back to p. 1", and the devices panel;
  - the spot saved in localStorage and restored on reopening, and sessions sent when the reader closes;
  - a reader link for a book the user does not have.
- 2026-11-19: Not tested: a real trackpad pinch (the test sent ctrl+wheel events, which is what Chrome turns a pinch into), Safari, Firefox, and a phone-width browser.
- 2026-11-19: Fixed during testing: the page field landed one page early, because the browser rounds `scrollTop` down below a fractional page offset. ctrl+wheel zoom was about 7 times too fast.
- 2026-11-19: Skipped on purpose: the hit-area utilities and the icon set, because no web screen needs an icon yet. The mobile-data banner and the background downloader do not apply to the web, because the web keeps no local copies.
- 2026-11-20: W22 final review done. The review fixed 17 small issues and flagged 5 questions for the owner: where the one-caller hooks live, the ref written during render in `PageList`, moving `AxisModes`, `timeAgo` and the reader settings schema to `shared/`, committing or ignoring the generated `theme.css`, and a lint script for `server/`. Every headless Chrome check from 2026-11-19 passed again on the reviewed code.
- 2026-11-23: W23–W28 built. Typecheck passes in all three packages, and lint passes in `server/` and the Expo app. Headless Chrome checks passed: a mouse drag in the Free and Vertical modes, Fit filling the 1425 px box, Margins filling the box with the text band, the zoom gliding over about 12 frames, "Save this spot" saving at once and surviving a reopen, a 300 px step for one notch, three quick notches, and the arrow key, trackpad-sized events scrolling natively, Smooth off moving at once, and the step saved per book. On the Android emulator, "Save this spot" showed on the note, and the library then said p. 12 for The Lighthouse Keeper.
- 2026-11-23: Not tested: how the drag and the zoom glide feel on a real mouse and trackpad. The owner judges those.
- 2026-11-23: Fixed during testing: a smooth step could stick 1 px short at device pixel ratio 1, because the browser rounds scroll moves to whole pixels. The stuck step pulled against trackpad scrolling.
- 2026-11-23: W32–W34 built. Typecheck passes in all three packages, and lint passes in `server/` and the Expo app. Headless Chrome checks passed: Center gave a 900 px page 263 px from the left of a 1425 px box, Force on turned three 4.5 px wheel events into 600 px with a 200 px step, and System inverted the pages only while the emulated device was dark. Not run on the Android emulator.
- 2026-11-23: The web toolbar is now wider than a 1440 px window and scrolls sideways. W29 and W31 move controls out of the toolbar.
- 2026-11-23: The stored `darkMode` value is not carried over. A reader who had Dark on opens on System once.
- 2026-11-23: W36 cause: the page list picks which pages to mount from the scroll position. A zoom frame changed the zoom first and the scroll position one render later, so the pages on screen unmounted for one render and came back as blank canvases. The zoom now sets the new scroll position in the same render. Typecheck and lint pass. Not checked in a browser, because headless Chrome was stopped for low memory.
- 2026-11-23: W38 built. Typecheck and lint pass in `server/`. Not checked in a browser, because headless Chrome is off after the low-memory stop.
- 2026-11-23: W31 built. Typecheck passes in all three packages, and lint passes in `server/` and the Expo app. Not checked in a browser or on the emulator. The Android dev build needs one rebuild with `pnpm android`, because `react-native-svg` is native code.
- 2026-11-23: The app README phone steps now use `pnpm android:install` and `pnpm android:open`. `pnpm android` cannot skip Metro, because its fixed port clashes with `--no-bundler`, and Expo opened the installed app on the Mac's network address instead of `localhost`.
- 2026-11-24: W40 built and checked on the web (headless Chrome) and the tablet emulator. Web: the click showed Saving… then Saved, and the server's newest session matched the click time. Offline, the label showed Not saved. Emulator: the tap showed Saved, and the server got page 11 within a second. The emulator needed a fresh native install first, because the old emulator build lacked `react-native-svg` for the Lucide icons.
- 2026-11-24: Card closed. The open items moved to cards of their own, so each card holds one thing (owner, 2026-11-24): W2 to `todo/21-shared-tokens-on-android.md`, W29 to `doing/17-toolbar-auto-hide-and-fullscreen.md`, W30 to `doing/16-bookmark-mark.md`, W35 to `todo/19-two-pages-side-by-side.md`, W37 to `todo/20-selectable-text-ocr.md`, and W39 with its notes and decisions WD20 and WD21 to `todo/18-blocked-areas.md`.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| WD1 | 2026-11-19 | Styling follows S5: shared token values, duplicated components. | See "Styling approach" above. |
| WD2 | 2026-11-19 | The token file starts in `shared/` with new values, and the Expo app keeps its own styles for now. | The Expo app has no `lib/design-tokens/` folder. Its styles use raw colors and sizes. Pointing every mobile style at the tokens is a mobile restyle, best done when a screen polished on the web carries over (S5). |
| WD3 | 2026-11-19 | Zoom 1 on the web fits a page to a column at most 900 px wide, and `centerX` is measured against that column. | A page fitted to a wide monitor is too large to read. The column keeps zoom values close to the tablet's, so a spot from the tablet opens at a similar size. |
| WD4 | 2026-11-19 | The session tracker, jump guard, opening spot and last-read logic moved to `shared/`. `lastRead_pick` became generic over the book type. | The web and the Expo app must pick the same spot. The web's books carry a `contentHash` and no local id. |
| WD5 | 2026-11-19 | The web's tracking module copies the Expo app's file and function names, with localStorage keys per user in place of the app's JSON files. | One name per thing across both apps makes a change easy to carry over. Keys per user keep two accounts in one browser apart. |
| WD6 | 2026-11-19 | The `_app` layout checks the session once in `beforeLoad` and renders with `ssr: false`. Queries do not wait on their own session hooks. | Every page under the layout needs a session and localStorage. One check before rendering means no query fires signed out. |
| WD7 | 2026-11-19 | `withTimeout` has one copy in the Expo app and one in `server/`. | `shared/` compiles against ES2022 with no DOM types, so `setTimeout` and `AbortController` do not exist there. |
| WD8 | 2026-11-19 | The web reader scrolls a native scroll box and draws only the pages near the screen. Pages redraw sharper once a zoom rests for 200 ms. | Native scrolling keeps the wheel, scrollbars and keyboard working as on any page. Redrawing every frame during a pinch is too slow. |
| WD9 | 2026-11-23 | A web hook that copies an Expo app hook keeps the Expo app's file name and folder, as an exception in CONVENTIONS.md. | A change carries over between the apps by file name (owner pick 40.2). |
| WD10 | 2026-11-23 | Fit and Margins fill the whole box. The 900 px column of WD3 stays as the size a book opens at and the basis of the zoom number. | The owner expected Margins to bring the text to the screen's edges (W24). |
| WD11 | 2026-11-23 | A wheel event counts as a mouse notch when it scrolls by lines or pages, or by a whole number of pixels of at least 50. Only notches and the arrow keys use the scroll step. | A trackpad sends many small events, and a fixed step per event makes a trackpad jump (owner pick 39.1). Some unusual mice may be misjudged. |
| WD12 | 2026-11-23 | The scroll step is saved per book and per browser in localStorage. Smooth scrolling is one setting for every book. | The step is a browser-only feature, and a good step depends on the book's layout. |
| WD13 | 2026-11-23 | The server's ESLint runs the recommended JavaScript and TypeScript rules plus the two React hooks rules the Expo app gets from eslint-config-expo. | Both apps check React code by the same rules (owner pick 40.5). |
| WD14 | 2026-11-23 | `theme.css` is ignored in git. | `pnpm dev` and `pnpm build` regenerate the file from the token file, which stays the one source (owner pick 40.4). |
| WD15 | 2026-11-23 | The Pan modes, the shared reader settings schema and `jlmrDate_timeAgo` live in `shared/`. The web adds its smooth scroll setting on top of the shared schema. | One copy keeps the two apps from drifting (owner pick 40.3). |
| WD16 | 2026-11-23 | Force is one setting for every book in the browser, off by default. | Whether the notch check works depends on the mouse, and the mouse belongs to the browser rather than the book. |
| WD17 | 2026-11-23 | The page theme defaults to System. | A new reader gets pages that match the rest of the device. |
| WD18 | 2026-11-23 | Icons come from Lucide in both apps: `lucide-react` on the web, `lucide-react-native` with `react-native-svg` on Android. Icon sizes come from a new `iconSize` token scale. | Both apps show the same glyphs. The cost is one native rebuild of the Android app (owner pick). |
| WD19 | 2026-11-23 | The web settings modal is a native `<dialog>` opened with `showModal()`. | The browser keeps focus inside, closes on Escape and blocks the page, with no extra code or dependency. |
