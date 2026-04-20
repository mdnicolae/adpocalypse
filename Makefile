# AdPocalypse - viral browser game on Cloudflare.
# All targets prefer Bun. Wrangler is invoked via `bunx wrangler`.

SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help

PROJECT_NAME := adpocalypse
D1_NAME := adpocalypse
KV_BINDING := LEADERBOARD
PAGES_PROJECT := adpocalypse

BACKEND_DIR := backend
FRONTEND_DIR := frontend

.PHONY: help
help: ## Show this help.
	@awk 'BEGIN { FS = ":.*##"; printf "\nAdPocalypse Makefile\n\nTargets:\n" } /^[a-zA-Z_-]+:.*?##/ { printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)
	@echo

.PHONY: setup
setup: ## Install deps with Bun and apply local D1 migrations.
	bun install
	$(MAKE) migrate

.PHONY: dev
dev: ## Start dev stack (vite :5173, wrangler dev :8787) via docker compose.
	docker compose up --build

.PHONY: dev-bg
dev-bg: ## Same as `dev` but in the background.
	docker compose up --build -d

.PHONY: down
down: ## Stop dev stack.
	docker compose down

.PHONY: logs
logs: ## Tail dev logs.
	docker compose logs -f

.PHONY: build
build: ## Build the frontend bundle to frontend/dist.
	bun run --filter frontend build

.PHONY: test
test: ## Run backend unit tests with bun test.
	cd $(BACKEND_DIR) && bun test

.PHONY: typecheck
typecheck: ## Typecheck both workspaces.
	bun run --filter backend typecheck
	bun run --filter frontend typecheck

.PHONY: migrate
migrate: ## Apply D1 migrations locally.
	cd $(BACKEND_DIR) && npx wrangler d1 migrations apply $(D1_NAME) --local

.PHONY: migrate-prod
migrate-prod: ## Apply D1 migrations to remote (production) D1.
	cd $(BACKEND_DIR) && npx wrangler d1 migrations apply $(D1_NAME) --remote

.PHONY: provision
provision: ## One-time: create D1 + KV namespace. Paste returned IDs into backend/wrangler.jsonc.
	@echo "==> Creating D1 database '$(D1_NAME)'"
	cd $(BACKEND_DIR) && npx wrangler d1 create $(D1_NAME) || true
	@echo
	@echo "==> Creating KV namespace '$(KV_BINDING)'"
	cd $(BACKEND_DIR) && npx wrangler kv namespace create $(KV_BINDING) || true
	@echo
	@echo "==> Copy the printed database_id and KV id into backend/wrangler.jsonc, then run: make deploy"

.PHONY: deploy-worker
deploy-worker: migrate-prod ## Deploy Worker + Durable Object to Cloudflare.
	cd $(BACKEND_DIR) && npx wrangler deploy

.PHONY: deploy-pages
deploy-pages: build ## Deploy the built frontend to Cloudflare Pages.
	cd $(FRONTEND_DIR) && npx wrangler pages deploy dist --project-name $(PAGES_PROJECT)

.PHONY: deploy
deploy: deploy-worker deploy-pages ## Full deploy: prod migrations, Worker, Pages.
	@echo "==> Deployed $(PROJECT_NAME)"

.PHONY: tail
tail: ## Tail production Worker logs.
	cd $(BACKEND_DIR) && npx wrangler tail

.PHONY: db-shell
db-shell: ## Open an ephemeral D1 SQL shell against local DB.
	cd $(BACKEND_DIR) && npx wrangler d1 execute $(D1_NAME) --local --command "SELECT name FROM sqlite_master WHERE type='table';"

.PHONY: clean
clean: ## Remove build artifacts and stop containers.
	docker compose down -v || true
	rm -rf $(FRONTEND_DIR)/dist
	rm -rf $(BACKEND_DIR)/.wrangler
	rm -rf node_modules $(FRONTEND_DIR)/node_modules $(BACKEND_DIR)/node_modules
	@echo "Cleaned."
