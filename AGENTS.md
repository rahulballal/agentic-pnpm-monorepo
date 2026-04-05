# agentic-pnpm-monorepo

## Project Overview

pnpm monorepo with apps and shared packages.

- **apps/** — deployable Next.js applications
- **packages/** — shared workspace libraries

## Quick Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Interactive prompt to select an app for dev mode |
| `pnpm build` | Build all packages and apps |
| `pnpm test` | Run all tests |
| `pnpm lint` | Lint with Biome |
| `pnpm depgraph` | Print local dependency graph as JSON |

## Architecture

### Dependency Graph

Apps depend on workspace packages via `workspace:*` protocol. Use `pnpm depgraph` to see the current graph. When making changes, consider which apps are transitively affected — a package change may require rebuilding dependent apps.

### Docker

Each app has a multi-stage Dockerfile:
- Builder: `node:24-slim`
- Runtime: `gcr.io/distroless/nodejs24-debian12`
- Next.js uses `output: 'standalone'` for minimal production builds

## CI/CD

- **CI** (`.github/workflows/ci.yml`) — runs on all branches except `main`. Skipped if only `.md` files changed. Steps: lint, typecheck, build, test.
- **Deploy** (`.github/workflows/deploy.yml`) — runs on `main` push. Detects changed files, computes affected apps via dependency graph, builds and pushes Docker images to GHCR. Skipped if only `.md` files changed.

## Conventions

- **Linting/formatting**: Biome (run `pnpm lint`, `pnpm format`)
- **Commits**: Conventional commits (enforced by commitlint + lefthook)
- **Versioning**: Changesets (`pnpm changeset`)
- **Node**: v24 (see `.nvmrc`)
- **Package manager**: pnpm only — do not use npm or yarn

## Verifying Changes

After making changes, verify them before considering a task complete. Start scoped, then run full checks if needed:

| Step | Command | Purpose |
|------|---------|---------|
| 1. Lint | `pnpm --filter <name> lint` | Catch issues in the changed package |
| 2. Typecheck | `pnpm --filter <name> check` | Verify types locally |
| 3. Test | `pnpm --filter <name> test` | Run tests for the changed package |
| 4. Full lint | `pnpm lint` | Catch cross-package issues (if step 1-3 pass) |
| 5. Full test | `pnpm test` | Full test suite (if step 1-3 pass) |

Use `pnpm lint:fix` to auto-fix linting issues. Use `pnpm format` to format code.

## Gotchas

- **Dynamic ports**: All apps use `-p 0` for dev mode — they do NOT bind to port 3000 by default. Each instance picks an available port.
- **Dependency awareness**: Before modifying a package, check `pnpm depgraph` to understand which apps will be affected. The deploy pipeline uses this same logic to determine what to rebuild.

## Next.js

This project uses Next.js 16. This version has breaking changes — APIs, conventions, and file structure may differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
