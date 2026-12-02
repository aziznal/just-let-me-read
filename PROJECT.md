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
7. Web app, with the same features as the Android app (D19).

## Target platform

- **Primary device:** the owner's Android tablet.
- **Version 1 platform:** Android only.
- **Web:** a browser app with the same features, served by `server/` (D10, D19).
- iOS stays possible but receives no work.

## Repository layout

| Id | Path | Contents |
|----|------|----------|
| L0 | `/` (repo root) | The git repo. One monorepo for app, server, and web. |
| L1 | `just-let-me-read/` | Expo / React Native app (Expo SDK 58, Expo Router, `src/app/` routes). |
| L2 | `plans/` | Kanban board of work. See [plans/README.md](./plans/README.md). |
| L3 | `server/` | TanStack Start package: the oRPC API, auth, database and storage now, the web app pages later (D10). |
| ~~L4~~ | ~~`web/`~~ | Retired. The web app lives in `server/` (D10). |
| L5 | `shared/` | Runtime-safe code that the app and the server both import (D11). |
| L6 | `docker-compose.yml` | Postgres, MinIO, and the server's container (D12). |
| L7 | `docker-compose.prod.yml` | The deployed stack that Coolify runs: Postgres, MinIO, a backup step, a migration step, the server, and a Tailscale machine (D20). |

## Key decisions

| Id | Decision | Reason |
|----|----------|--------|
| D1 | Build the reading renderer first. | The renderer is the riskiest part and the reason the app exists. Auth, storage, and sync are solved problems. |
| D2 | Use an existing PDF engine instead of writing a parser. | Writing a PDF parser is years of work. Our value is in the viewport on top. |
| D3 | Android `PdfRenderer` draws the pages. | `PdfRenderer` ships with Android, so the app adds no PDF dependency. |
| D4 | Our own code owns the viewport: gestures, zoom, axis-lock, margin cropping. | Off-the-shelf PDF viewers do not offer axis-lock or margin handling. |
| D5 | Dark mode is a color filter: invert colors, then rotate hue 180°. | The hue rotation keeps images close to their real colors after the inversion. |
| ~~D6~~ | ~~Version 1 is Android only. Web comes last.~~ Replaced by D19. | The owner reads mostly on an Android tablet. |
| D7 | The repo is a monorepo managed with plain pnpm workspaces. No Turborepo, Nx, or similar tools. | Two or three packages do not need a build orchestrator. A root `pnpm-workspace.yaml` gets added when the second package (server) arrives. |
| D8 | Test PDFs stay out of git (`*.pdf` in the root `.gitignore`). | Test books are large and copyrighted. |
| D9 | The reading location is `{ page, pageY, zoom, centerX }`, all relative to the page: the zero-based page under the reading line, how far down that page the reading line sits (0 to 1), the zoom (1 = page width fills the screen width), and the point of the page width at the screen's horizontal center (0 to 1). Schema: `shared/src/modules/reader/schemas/reading-location.ts`. Resolves Q3. | Sync moves the location between screens of different widths and orientations. Pixel offsets only mean the right spot on one screen width. A device that prefers its own zoom can ignore `zoom` and `centerX` when it restores. The reading line sits a fifth of the way down the screen (`shared/src/modules/reader/constants.ts`), changed from the screen top on 2026-11-24. A spot measured at the screen top reopened under the toolbar, which hid the saved line and the bookmark ribbon. |
| D10 | One TanStack Start package, `server/`, serves the oRPC API now and the web app later. | One package for both avoids splitting the server before the web app exists. |
| D11 | The Expo app imports only the router's type from `server/`. `shared/` holds runtime code both sides run: `result.ts`, the date helpers, the reading location schema. RPC is oRPC, mounted on one TanStack Start server route. | A type-only import puts no server code in the phone bundle. oRPC's client runs in React Native. TanStack Start server functions need the Vite compiler, which Metro lacks. |
| D12 | Stack: Postgres with Drizzle, MinIO for the PDFs, better-auth, started with docker compose. During development, compose runs Postgres and MinIO, and the server runs on the host with `pnpm dev`. The server's container sits under a compose profile. Hosting is set in D20. | Hot reload on the host is fast. The Dockerfile still gets built and run from the start, so hosting later needs no rework. |
| D13 | Every port comes from an env file. No port is written anywhere else: not in code, compose files, scripts, or docs. jlmr's default ports sit in a range of its own, set in the committed `.env.example`. | Many Docker projects run on the owner's Mac. A port read from env never collides, and a collision is fixed by editing one file. |
| D14 | Login is email and password through better-auth. Google comes later. Email links are out, and no email is sent. A forgotten password reset is not built for now. | Sending email needs a provider such as Resend, which the owner does not want yet. Without email, the app cannot send verification or reset messages. |
| D15 | Sign-up is open during development. The `SIGNUP_ENABLED` env flag closes sign-up once the owner's few accounts exist. | Five users need no invite system. |
| D17 | The server runs as one long-running Node process in a container. jlmr uses no serverless hosting. | Five users need one process. A long-running process keeps one database pool and needs no workarounds for cold starts or per-instance pools. |
| D18 | jlmr runs on Node 26, the active LTS line. The root `package.json` sets `devEngines.runtime`, so pnpm downloads Node 26 and runs every `pnpm` command on it, whatever Node the shell has. The root `.nvmrc` gives nvm and editors the same version, and `engines.node` rejects an older Node. | Node 26 has the longest support window. Node 24.14 and later accept the `#/` subpath import prefix the server uses, and Node 22 rejects that prefix. |
| D19 | The web app starts right after the Android release build, with the same features as the Android app. The look gets polished on the web first and then carried to the Android app. Styling follows S5 on card 05: the two apps share token values and duplicate components. | The owner can test in a browser faster than on the tablet. Version 1 on Android was done by 2026-11-19. |
| D20 | jlmr deploys with Coolify Cloud onto the owner's `side-projects` server, from `docker-compose.prod.yml`. Every push to `main` deploys. The stack publishes no host port. A Tailscale container joins the owner's tailnet as the machine `jlmr` and serves the server and MinIO over HTTPS with a tailnet certificate. | The owner already runs Coolify and Tailscale. A tailnet-only server needs no public domain, firewall rules or login hardening while five people use jlmr. Android release builds block plain HTTP, so the tailnet certificate gives HTTPS for free. |
| D16 | Sync of the reading location: the newest location wins. When the device that saved the newest location differs from the current device, the app can ask the reader which location to open. | The newest location is right in the common case. A reader switching devices sometimes wants the other device's spot. |

## Open questions

- ~~Q3. What is the reading location format?~~ Resolved by D9.
- ~~Q4. Which login method comes first?~~ Resolved by D14.
