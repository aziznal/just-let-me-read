# The jlmr server image. Build from the repo root, because the server depends on shared/:
#   docker compose --profile server build
# Every port and secret comes from the environment at run time (PROJECT.md D13).

FROM node:26.13.1-alpine AS build
RUN npm install --global pnpm@12.8.1
WORKDIR /repo

# The manifests come first, so a source change reuses the cached install layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY just-let-me-read/package.json just-let-me-read/
RUN pnpm install --frozen-lockfile --filter "server..."

# The server's and shared/'s tsconfig extend the root one, and Vite reads it while building.
COPY tsconfig.base.json ./
COPY shared shared
COPY server server
RUN pnpm --filter server build

# Nitro bundles every dependency into .output/, so the runtime image needs no node_modules.
FROM node:26.13.1-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /repo/server/.output .output
USER node
CMD ["node", ".output/server/index.mjs"]
