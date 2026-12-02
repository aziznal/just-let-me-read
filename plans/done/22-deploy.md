# Deploy

## Why

The owner wants to read with jlmr every day and improve it along the way. A deployed server lets the phone and the browser sync without the Mac running.

## Checklist

- [x] P1. Deploy the server stack with Coolify, reachable only on the tailnet.
- [x] P2. Sign in on the deployed web app and upload a book.
- [x] P3. Build a release APK that points at the deployed server, and install the APK on the phone.
- [x] ~~P4. Close sign-up once the owner's accounts exist (PROJECT.md D15).~~ Dropped (PD5).

## Notes

- 2026-12-02: Card created. The owner set up a Coolify Cloud project, JLMR, with an API token scoped to the project, and connected the GitHub repo. The Coolify app deploys from `docker-compose.prod.yml` on every push to `main`, onto the `side-projects` server. Other apps run on that server too.
- 2026-12-02: First deploy failed: the Dockerfile did not copy the root `tsconfig.base.json`, which the server's tsconfig extends. Fixed in `83b6d5f` after a local image build passed. The next deploy built both images, ran the migrations and started every container. After the owner added `TS_AUTHKEY` in Coolify, a redeploy put the stack on the tailnet. `https://jlmr.tail734df2.ts.net/api/rpc/health/get` answers 200, and MinIO's health check at port 8443 answers 200.
- 2026-12-02: The release APK is signed with `android/app/debug.keystore` from the Expo template. `android/` is generated and untracked, so the key must stay the same across prebuilds, or the phone refuses the update. A dedicated release key is a follow-up.
- 2026-12-02: Release APK built with `EXPO_PUBLIC_API_URL=https://jlmr.tail734df2.ts.net` and installed on the owner's phone over wireless debugging. The owner signed in and used the app on the phone. Card done. A dedicated release signing key stays a follow-up.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| PD1 | 2026-12-02 | A Tailscale container in the compose stack joins the tailnet as its own machine, `jlmr`, and serves HTTPS. No port is published on the host. | The stack then needs no command on the host, cannot collide with ports of other apps on the server, and gets its own tailnet name and certificate. |
| PD2 | 2026-12-02 | Coolify generates the database password, the MinIO password and the better-auth secret through its magic variables. | No secret passes through chat or the repo. |
| PD3 | 2026-12-02 | A one-shot `migrate` service runs drizzle-orm's migrator before the server starts. | The runtime image holds only Nitro's bundle, with no drizzle-kit. The migrator records migrations in the same table as `pnpm drizzle:migrate`. |
| PD4 | 2026-12-02 | The phone gets a release APK sideloaded by hand for now. Obtainium with GitHub releases comes later. | Store releases are slow, and a manual install is enough for one owner. |
| PD5 | 2026-12-02 | Sign-up stays open on the deployed server. | The server is reachable only on the owner's tailnet, so only people on that tailnet can sign up. |
| PD6 | 2026-12-02 | A one-shot `backup` service saves a `pg_dump` before every migrate run and keeps the newest 5 dumps in the `postgres-backups` volume. | The migrator already rolls back a failing run. A dump covers a migration that succeeds and still loses data. The volume sits on the same machine, so the dumps do not cover a lost disk. |
