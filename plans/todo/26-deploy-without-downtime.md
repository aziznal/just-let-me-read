# Deploy without downtime

## Why

Coolify stops the whole Docker Compose stack before it starts the new one, so every deploy leaves jlmr unreachable for about a minute (owner, 2026-12-02). The 28881da deploy log shows the gap: the old containers stop at 14:54:02, and the new server and Tailscale containers start at 14:54:42 and 14:54:43.

## Checklist

- [ ] Z1. Confirm in Coolify's current docs that rolling updates cover single-container apps only.
- [ ] Z2. Move the server into its own Coolify app, built from `server/Dockerfile`, so a deploy starts the new server before it stops the old one.
- [ ] Z3. Keep Postgres, MinIO and Tailscale in the compose stack, and decide how the server app reaches them on Coolify's network.
- [ ] Z4. Decide where the backup and migrate steps run once the server leaves the stack.

## Notes

- 2026-12-02: Card created after the owner lost access during the 28881da deploy.

## Decisions

| Id | Date | Decision | Reason |
|----|------|----------|--------|
