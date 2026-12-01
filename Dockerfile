# syntax=docker/dockerfile:1
# Backend image for Render (Docker web service). Build context: repository root.
#   docker build -t ris-server .
#   docker run -p 10000:10000 -e DATABASE_URL=... -e DIRECT_URL=... -e CORS_ORIGIN=... ris-server

ARG NODE_VERSION=22
ARG TECTONIC_VERSION=0.17.0

# ---------- base: Node + OpenSSL (Prisma's query engine needs libssl/openssl) ----------
FROM node:${NODE_VERSION}-bookworm-slim AS base
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# Workspace manifests + lockfile only, so dependency layers are cached between code changes
COPY package.json package-lock.json ./
COPY apps/server/package.json apps/server/
COPY apps/client/package.json apps/client/

# ---------- build: compile TypeScript ----------
FROM base AS build
RUN npm ci --workspace=apps/server --no-audit --no-fund
COPY apps/server apps/server
RUN npm run db:generate --workspace=apps/server \
 && npm run build --workspace=apps/server

# ---------- tectonic: static (musl) binary, no system TeX install needed ----------
FROM debian:bookworm-slim AS tectonic
ARG TECTONIC_VERSION
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
 && curl -fsSL "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-x86_64-unknown-linux-musl.tar.gz" \
    | tar -xz -C /usr/local/bin tectonic \
 && /usr/local/bin/tectonic --version

# ---------- runtime ----------
FROM base AS runtime
ENV NODE_ENV=production \
    PORT=10000 \
    STORAGE_DIR=/app/storage \
    LATEX_COMPILER=tectonic
COPY --from=tectonic /usr/local/bin/tectonic /usr/local/bin/tectonic
RUN npm ci --omit=dev --workspace=apps/server --no-audit --no-fund && npm cache clean --force
COPY apps/server/prisma apps/server/prisma
COPY apps/server/scripts apps/server/scripts
COPY --from=build /app/apps/server/dist apps/server/dist
RUN npm run db:generate --workspace=apps/server \
 && mkdir -p /app/storage && chown -R node:node /app/storage

# Run as the unprivileged "node" user; warm Tectonic's cache (~/.cache/Tectonic) as that user
# with the real resume template, so the first PDF on Render does not download any packages.
USER node
WORKDIR /app/apps/server
RUN node scripts/warm-tectonic.js

EXPOSE 10000
# Apply pending migrations (uses DIRECT_URL), then start the API
CMD ["sh", "-c", "node /app/node_modules/prisma/build/index.js migrate deploy && exec node dist/server.js"]
