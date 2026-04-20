# Wrangler requires Node.js (it refuses to run under Bun) and the workerd
# binary that powers `wrangler dev` is glibc-only - so we base on Debian
# slim, not Alpine/musl. Bun is installed alongside Node for `bun install`
# so we keep parity with the host lockfile.
FROM node:20-bookworm-slim AS base
WORKDIR /app
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl unzip ca-certificates wget \
 && curl -fsSL https://bun.sh/install | bash -s "bun-v1.1.34" \
 && ln -sf /root/.bun/bin/bun /usr/local/bin/bun \
 && ln -sf /root/.bun/bin/bunx /usr/local/bin/bunx \
 && apt-get purge -y curl unzip \
 && apt-get autoremove -y \
 && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json bun.lockb* ./
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/
RUN bun install --frozen-lockfile || bun install

FROM deps AS dev
COPY backend ./backend
WORKDIR /app/backend
EXPOSE 8787
# `bun run dev` reads the backend package.json script (`wrangler dev ...`).
# Bun's script runner shells out via PATH, so the wrangler binary's
# `#!/usr/bin/env node` shebang takes over and Wrangler runs on Node.
CMD ["bun", "run", "dev"]
