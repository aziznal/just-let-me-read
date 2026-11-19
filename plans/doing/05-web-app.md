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

- [ ] W1. PROJECT.md: record the new decision that replaces D6 (web after the phone release build, owner 2026-11-19).
- [ ] W2. Shared tokens (S5.1): move the token values from `just-let-me-read/src/lib/design-tokens/` into `shared/`, and point the Expo app at them. No visible change on mobile.
- [ ] W3. Tailwind v4 in `server/` through `@tailwindcss/vite`, with a script that generates the `@theme` CSS from the shared tokens.
- [ ] W4. UI kit basics in `server/src/lib/ui/`: `JlmrButton`, `JlmrTextField`, `JlmrNotice`, the text scale, the icon size rule.
- [ ] W5. TanStack Query and the oRPC client for the browser in `server/src/integrations/`, with `clientFn_x` options (CONVENTIONS.md).

### Account

- [ ] W6. Sign in and sign up pages through the better-auth React client. Signed-out visitors go to sign in.
- [ ] W7. The web browser registers as a device: a device id kept in the browser, and a default name such as "Chrome on macOS".

### Library

- [ ] W8. Library page: every book on the server, with title and page count. The web keeps no local copies, so every book counts as on the server.
- [ ] W9. Add books: drag and drop plus a file picker. The browser hashes the PDF (SHA-256), uploads through `library.startUpload` and a presigned PUT, and confirms with `library.finishUpload`. MinIO needs CORS for the browser PUT. Upload progress on the row.
- [ ] W10. Duplicate check: a PDF already on the server says "already in your library" (U8).
- [ ] W11. "Continue reading" row from `library.getLastRead`.
- [ ] W12. "Sync" button that refreshes the library and sends unsent reading sessions.

### Reader

- [ ] W13. Reader page with pdf.js: pages in one vertical scroll, rendered only near the screen.
- [ ] W14. Zoom: ctrl+wheel and pinch on a trackpad, plus the zoom presets (fit width, margins).
- [ ] W15. Dark mode: the same invert-and-rotate filter as D5.
- [ ] W16. Reading location in the D9 format, saved in the browser.
- [ ] W17. Move the plain logic the web needs into `shared/`: session tracker, jump guard, opening spot, last read. The Expo app imports the moved files.
- [ ] W18. Reading sessions: track and send them like the Expo app (sessions saved in the browser until sent).
- [ ] W19. Open at the newest spot with the "Continued from" note (I6), and jump protection (I7).
- [ ] W20. Devices panel in the reader (I9).

### Finish

- [ ] W21. Server README and root scripts updated, so the web app's setup stays runnable.
- [ ] W22. Final code review over the web app.

## Notes

- 2026-11-19: Card moved to `doing/`. Checklist W1–W22 written by the agent from the Expo app's features. The owner asked the agent to work through the list alone and report back when done, or on a serious issue that needs the owner's decision.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| WD1 | 2026-11-19 | Styling follows S5: shared token values, duplicated components. | See "Styling approach" above. |
