# Just Let Me Read (jlmr)

## Why this app exists

Reading PDF books across devices is annoying. Each device keeps a separate copy and a separate reading position. Books with fat margins are hard to read on a tablet without constant zooming and panning.

jlmr stores your PDFs in one place, opens each book where you left off on any device, and makes fat-margin books comfortable to read.

## Scope

### Version 1

1. Upload and store any PDF.
2. Read with page tracking.
3. Sync the last reading location across devices through a logged-in account.
4. Dark mode.
5. Zoom and axis-lock. Axis-lock restricts panning to one direction, so a zoomed page scrolls straight down without drifting sideways.

### Later

6. Notes attached to pages or locations in a PDF, also synced.
7. Web app. The web app comes only after everything else is finished.

## Target platform

- **Primary device:** the owner's Android tablet.
- **Version 1 platform:** Android only.
- iOS and web stay possible but receive no work until Android is done.

## Repository layout

| Id | Path | Contents |
|----|------|----------|
| L0 | `/` (repo root) | The git repo. One monorepo for app, server, and web. |
| L1 | `just-let-me-read/` | Expo / React Native app (Expo SDK 58, Expo Router, `src/app/` routes). |
| L2 | `plans/` | Kanban board of work. See [plans/README.md](./plans/README.md). |
| L3 | (future) `server/` | Main logic, storage, and database. |
| L4 | (future) `web/` | TanStack Start web app. |

## Key decisions

| Id | Decision | Reason |
|----|----------|--------|
| D1 | Build the reading renderer first. | The renderer is the riskiest part and the reason the app exists. Auth, storage, and sync are solved problems. |
| D2 | Use an existing PDF engine instead of writing a parser. | Writing a PDF parser is years of work. Our value is in the viewport on top. |
| D3 | Android `PdfRenderer` draws the pages. | `PdfRenderer` ships with Android, so the app adds no PDF dependency. |
| D4 | Our own code owns the viewport: gestures, zoom, axis-lock, margin cropping. | Off-the-shelf PDF viewers do not offer axis-lock or margin handling. |
| D5 | Dark mode is a color filter: invert colors, then rotate hue 180°. | The hue rotation keeps images close to their real colors after the inversion. |
| D6 | Version 1 is Android only. Web comes last. | The owner reads mostly on an Android tablet. |
| D7 | The repo is a monorepo managed with plain pnpm workspaces. No Turborepo, Nx, or similar tools. | Two or three packages do not need a build orchestrator. A root `pnpm-workspace.yaml` gets added when the second package (server) arrives. |
| D8 | Test PDFs stay out of git (`*.pdf` in the root `.gitignore`). | Test books are large and copyrighted. |
| D9 | The reading location is `{ page, pageY, zoom, centerX }`, all relative to the page: the zero-based page at the top of the screen, how far down that page the screen top sits (0 to 1), the zoom (1 = page width fills the screen width), and the point of the page width at the screen's horizontal center (0 to 1). Type: `src/reader/readingLocation.ts`. Resolves Q3. | Sync moves the location between screens of different widths and orientations. Pixel offsets only mean the right spot on one screen width. A device that prefers its own zoom can ignore `zoom` and `centerX` when it restores. |

## Open questions

- ~~Q3. What is the reading location format?~~ Resolved by D9.
- Q4. Which login method comes first? Candidates: email link or Google. Passkeys come later.
