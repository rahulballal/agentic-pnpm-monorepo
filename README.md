# agentic-pnpm-monorepo

pnpm monorepo with shared packages and Next.js applications.

## Structure

```
apps/
  app-a/          Next.js app (depends on pack-b)
  app-b/          Next.js app (depends on pack-a, pack-b)
packages/
  pack-a/         Shared TypeScript package
  pack-b/         Shared TypeScript package
```

## Prerequisites

- Node.js 24 (see `.nvmrc`)
- pnpm 10
- [just](https://github.com/casey/just) — task runner for CI/CD

## Quick Start

```bash
pnpm install
pnpm dev          # Select an app to run in dev mode
```

## Commands

| Command | Description |
|---------|-------------|
| `just ci` | Run full CI pipeline (lint, check, build, test) |
| `just deploy` | Detect changes, build affected apps, push Docker images |
| `just changes` | Show files changed since last commit |
| `pnpm dev` | Interactive prompt to select an app for dev mode |
| `pnpm build` | Build all packages and apps |
| `pnpm test` | Run all tests |
| `pnpm lint` | Lint with Biome |
| `pnpm depgraph` | Print local dependency graph as JSON |

## CI/CD

Workflows are defined in the `Justfile` so they run identically on CI and locally.

```bash
# Full CI locally
just ci

# Dry-run deploy (no push, no changeset)
DRY_RUN=1 just deploy

# Deploy against a specific ref
just deploy v1.2.0
```

See `Justfile` for all available tasks and environment variables.

## Versioning

Uses [Changesets](https://github.com/changesets/changesets) for version management.

```bash
pnpm changeset        # Create a new changeset
pnpm version          # Apply changesets and bump versions
pnpm release          # Build and publish
```
