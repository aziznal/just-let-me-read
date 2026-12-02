# Deploy

## Why

The owner wants to read with jlmr every day and improve it along the way. A deployed server lets the phone and the browser sync without the Mac running.

## Checklist

- [ ] P1. Deploy the server stack with Coolify, reachable only on the tailnet.
- [ ] P2. Sign in on the deployed web app and upload a book.
- [ ] P3. Build a release APK that points at the deployed server, and install the APK on the phone.
- [ ] P4. Close sign-up once the owner's accounts exist (PROJECT.md D15).

## Notes

- 2026-12-02: Card created. The owner set up a Coolify Cloud project, JLMR, with an API token scoped to the project, and connected the GitHub repo. The Coolify app deploys from `docker-compose.prod.yml` on every push to `main`, onto the `side-projects` server. Other apps run on that server too.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
| PD1 | 2026-12-02 | A Tailscale container in the compose stack joins the tailnet as its own machine, `jlmr`, and serves HTTPS. No port is published on the host. | The stack then needs no command on the host, cannot collide with ports of other apps on the server, and gets its own tailnet name and certificate. |
| PD2 | 2026-12-02 | Coolify generates the database password, the MinIO password and the better-auth secret through its magic variables. | No secret passes through chat or the repo. |
| PD3 | 2026-12-02 | A one-shot `migrate` service runs drizzle-orm's migrator before the server starts. | The runtime image holds only Nitro's bundle, with no drizzle-kit. The migrator records migrations in the same table as `pnpm drizzle:migrate`. |
| PD4 | 2026-12-02 | The phone gets a release APK sideloaded by hand for now. Obtainium with GitHub releases comes later. | Store releases are slow, and a manual install is enough for one owner. |
