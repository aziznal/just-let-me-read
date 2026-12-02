# jlmr server

TanStack Start package for jlmr. The package serves the oRPC API for the Expo app and the web app pages (PROJECT.md D10).

## Set up

1. Run every command through `pnpm`. pnpm runs the commands on Node 26, from `devEngines.runtime` in the root `package.json`.
2. Copy `.env.example` to `.env` at the repo root. Every port comes from that file (PROJECT.md D13).
3. Run `pnpm install` from any folder in the repo.
4. Start Postgres and MinIO from the repo root with `pnpm services:up`. Docker compose runs both, on the ports from `.env`, reachable from this Mac only. `pnpm services:down` stops them and keeps the data.

## Run

From this folder:

```bash
pnpm dev
```

The server listens on `localhost`, on the port set by `JLMR_SERVER_PORT` in `.env`.

`vite.config.ts` loads the root `.env` into `process.env` with Vite's `loadEnv`, which expands `${VAR}` inside the file, and `src/lib/env.ts` validates the variables with t3 env. A missing or malformed variable stops the server at startup, and the error names the variable. A variable already set in the environment wins over the file. `pnpm build` reads no env, so the Docker build needs no secrets.

## Scripts

| Id | Script | What it does |
|----|--------|--------------|
| 1 | `pnpm dev` | Generates the theme CSS, then starts the dev server with hot reload. |
| 2 | `pnpm build` | Generates the theme CSS, then builds a Node server into `.output/` with Nitro. |
| 7 | `pnpm start` | Runs the built server from `.output/` on `JLMR_SERVER_PORT`. |
| 3 | `pnpm typecheck` | Runs TypeScript without emitting files. |
| 9 | `pnpm lint` | Runs ESLint with the React hooks rules the Expo app uses. |
| 4 | `pnpm drizzle:generate` | Writes a migration to `database/migrations/` from the changes in the `db/` files. |
| 5 | `pnpm drizzle:migrate` | Applies pending migrations to the database in `.env`. |
| 6 | `pnpm drizzle:studio` | Opens Drizzle Studio on the database in `.env`. |
| 8 | `pnpm tokens:generate` | Writes `src/lib/design-tokens/theme.css` from the shared token file. |

## The web app

The web app has the same features as the Android app (PROJECT.md D19). Open `http://localhost:$JLMR_SERVER_PORT` after `pnpm dev`, and create an account on the sign-in page.

| Id | Route | Page |
|----|-------|------|
| W1 | `/sign-in` | Sign in and sign up, through the better-auth React client. |
| W2 | `/` | The library: every book on the server, "Continue reading", Sync, and Add books by drag and drop or file picker. |
| W3 | `/reader/$contentHash` | The reader: pdf.js pages, zoom, presets, dark mode, the devices panel. |

The library and the reader render in the browser only (`ssr: false` on the `_app` layout), because both read the session and localStorage. A signed-out visitor goes to `/sign-in`.

The browser keeps the device id, the reading spots and the unsent reading sessions in localStorage. The keys start with `jlmr-`. Clearing site data makes the browser a new device. The reader settings and each book's scroll step live there too.

Styles use Tailwind v4 through `@tailwindcss/vite`. The colors, text scale, control heights, radii, layers and durations come from `shared/src/design-tokens/tokens.ts` (card 05, S5.1). `pnpm tokens:generate` turns the token file into `theme.css`, and `pnpm dev` and `pnpm build` run the script first. Edit the token file, never `theme.css`. The theme drops Tailwind's default palette and text sizes, so only the token names work as classes, such as `bg-surface` or `text-heading2`.

The browser uploads PDFs and reads them straight from MinIO through presigned URLs. MinIO's default CORS setting allows every origin, so the compose setup needs no CORS change.

## The server's container

The Dockerfile builds the server into an image that runs as one Node process (PROJECT.md D17). Docker compose runs the image under the `server` profile, next to Postgres and MinIO. From the repo root:

```bash
pnpm server:container
```

The container takes `JLMR_SERVER_PORT` and publishes it on every interface, so the tablet reaches the container over the LAN. The container and `pnpm dev` use the same port, so stop one before starting the other. `pnpm services:down` stops every container, the server's included.

## Deployment

Coolify Cloud deploys `docker-compose.prod.yml` from the repo root onto the owner's `side-projects` server on every push to `main` (PROJECT.md D20). The stack is reachable only on the owner's tailnet:

| Id | Address | Serves |
|----|---------|--------|
| U1 | `https://jlmr.tail734df2.ts.net` | The server: the web app and the API. |
| U2 | `https://jlmr.tail734df2.ts.net:8443` | MinIO, for signed upload and download links. |

A one-shot `migrate` service applies pending migrations with `server/scripts/migrate-deployed.ts` before the server starts. Coolify generates and keeps the database password, the MinIO password and the better-auth secret. The ports, the Tailscale machine name and the tailnet domain are Coolify environment variables. `TS_AUTHKEY`, a Tailscale auth key, is entered by hand in Coolify and is needed only for the first login.

## Import paths

Server code imports its own files through `#/`, a Node subpath import declared in `package.json`. The import names the file with its extension: `import { env } from "#/lib/env.ts";`. The reason is in CONVENTIONS.md, Import paths.

## Sign-in

better-auth answers on `/api/auth/*`, mounted by `src/routes/api/auth/$.ts`. Email and password is the only sign-in method. `SIGNUP_ENABLED=false` in `.env` closes sign-up.

## The RPC endpoint

oRPC answers on `/api/rpc/*`, mounted by `src/routes/api/rpc/$.ts`. The health procedure checks the database: `curl -X POST http://localhost:$JLMR_SERVER_PORT/api/rpc/health/get -H 'content-type: application/json' -d '{}'` answers with the database's current time.

## File storage

The PDFs live in MinIO, in the bucket named by `JLMR_MINIO_BUCKET`. The server creates the bucket on first use. `src/integrations/s3/s3-client.ts` holds two S3 clients. The server's own calls go to `JLMR_MINIO_URL`. Presigned URLs carry `JLMR_MINIO_PUBLIC_URL`, because a URL's signature covers its host, and a device must reach that host. On the emulator or a USB phone, `adb reverse` on `JLMR_MINIO_PORT` makes `localhost` work.

A presigned upload signs the file's SHA-256 as the `x-amz-checksum-sha256` header. The PUT must send that header, and MinIO rejects bytes with another hash. The MinIO console runs on `JLMR_MINIO_CONSOLE_PORT`, with the root user and password from `.env`.
