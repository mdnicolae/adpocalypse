# AdPocalypse

POV: All ad blockers vanish. The internet is flooded with ads. You must survive by closing as many as you can — but watch out for fake "X" buttons.

A viral, browser-based mini-game built on Phaser 3 + Cloudflare (Workers, Durable Objects, D1, KV).

## Modes

- **Survival** — 3 lives, ads spawn faster over time. Game ends when lives run out.
- **Time Attack** — close as many ads as you can in 60 seconds.

## Stack

| Layer       | Tech                                              |
| ----------- | ------------------------------------------------- |
| Game engine | Phaser 3, TypeScript, Vite                        |
| Hosting     | Cloudflare Pages (frontend) + Workers (API)       |
| State       | Durable Object (per-session) + D1 (SQL) + KV      |
| Tooling     | Bun, Docker Compose, Wrangler                     |

## Layout

```
adpocalypse/
  frontend/   # Phaser 3 + Vite, deploys to Cloudflare Pages
  backend/    # Hono on Workers + GameSession DO + D1 + KV
  docker-compose.yml
  Makefile
```

## Quickstart

Requirements: Docker, Make, [Bun](https://bun.sh) >= 1.1, a Cloudflare account (for deploy only).

```bash
make setup     # install deps, apply local D1 migrations
make dev       # vite (5173) + wrangler dev (8787) via docker compose
```

Open <http://localhost:5173>. Vite proxies `/api/*` to the local Worker.

## Useful targets

| Target              | What it does                                                          |
| ------------------- | --------------------------------------------------------------------- |
| `make setup`        | `bun install`, create local D1, apply migrations                      |
| `make dev`          | `docker compose up --build`                                           |
| `make build`        | Build frontend bundle to `frontend/dist`                              |
| `make test`         | Run backend unit tests with `bun test`                                |
| `make migrate`      | Apply D1 migrations locally                                           |
| `make migrate-prod` | Apply D1 migrations to remote D1                                      |
| `make provision`    | One-time: create D1 + KV namespace, prints IDs to wire into wrangler  |
| `make deploy`       | Migrate prod, deploy Worker + DO, deploy Pages                        |
| `make clean`        | Remove containers, volumes, build artifacts                           |

## First-time deploy

```bash
make provision    # paste returned IDs into backend/wrangler.jsonc
make deploy
```

## Local parity caveat

`wrangler dev` runs Workers/DO/D1/KV locally via miniflare/workerd. It's near-1:1 with production, except for true edge networking (latency, geo, cold-start variance). Use staging Workers for realistic perf testing.

## License

MIT
