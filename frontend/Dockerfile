FROM oven/bun:1.1-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json bun.lockb* ./
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/
RUN bun install --frozen-lockfile || bun install

FROM deps AS dev
COPY frontend ./frontend
WORKDIR /app/frontend
EXPOSE 5173
CMD ["bun", "run", "dev"]
