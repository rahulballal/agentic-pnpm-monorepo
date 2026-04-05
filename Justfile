# CI/CD task runner — provider-agnostic
# Install: https://github.com/casey/just
# Usage: just --list
#
# Environment variables:
#   REGISTRY      Container registry (default: ghcr.io)
#   IMAGE_TAG     Docker image tag (default: git rev-parse HEAD)
#   DRY_RUN       Set to 1 to skip docker push and changeset creation
#   GITHUB_ACTOR  GitHub username (for registry auth)
#   GITHUB_TOKEN  GitHub token/PAT (for registry auth)
#   REPO          Repo slug (auto-detected from git remote)

# ── Core CI ──────────────────────────────────────────────────────────────────

ci:
  pnpm lint
  pnpm check
  pnpm build
  pnpm test

# ── Change detection ─────────────────────────────────────────────────────────

# Print changed files (0 args: last commit, 1: ref..HEAD, 2: ref1..ref2)
changes *REFS:
  #!/usr/bin/env bash
  set -euo pipefail
  if [ ${#REFS[@]} -ge 2 ]; then
    git diff --name-only "$1" "$2"
  elif [ ${#REFS[@]} -eq 1 ]; then
    git diff --name-only "$1" HEAD
  else
    git diff --name-only HEAD~1 HEAD
  fi

# Print affected apps as JSON array
affected CHANGED_FILES:
  node scripts/affected-apps.mjs {{CHANGED_FILES}}

# ── Docker ───────────────────────────────────────────────────────────────────

# Build and optionally push a single app image
build-docker APP REGISTRY IMAGE_TAG:
  docker buildx build \
    {{ if env("DRY_RUN") == "1" { "" } else { "--push" } }} \
    --tag "{{REGISTRY}}/{{env("REPO")}}/{{APP}}:{{IMAGE_TAG}}" \
    --tag "{{REGISTRY}}/{{env("REPO")}}/{{APP}}:latest" \
    -f "apps/{{APP}}/Dockerfile" \
    .

# Login to container registry
docker-login REGISTRY:
  echo "{{env("GITHUB_TOKEN")}}" | docker login {{REGISTRY}} -u {{env("GITHUB_ACTOR")}} --password-stdin

# ── Deploy ───────────────────────────────────────────────────────────────────

# Full deploy workflow: detect changes → affected apps → build/push docker
# Usage: just deploy [ref]  (ref defaults to HEAD~1)
deploy *REF:
  #!/usr/bin/env bash
  set -euo pipefail

  # 1. Detect changes
  if [ -n "${REF:-}" ]; then
    CHANGED=$(git diff --name-only "$REF" HEAD)
  elif git rev-parse HEAD~1 >/dev/null 2>&1; then
    CHANGED=$(git diff --name-only HEAD~1 HEAD)
  else
    CHANGED="all"
  fi

  if [ -z "$CHANGED" ]; then
    echo "No changes detected."
    exit 0
  fi

  echo "Changed files: $CHANGED"

  # 2. Compute affected apps
  if [ "$CHANGED" = "all" ]; then
    APPS=$(node scripts/affected-apps.mjs all)
  else
    APPS=$(node scripts/affected-apps.mjs $CHANGED)
  fi

  echo "Affected apps: $APPS"

  if [ "$APPS" = "[]" ]; then
    echo "No apps to deploy."
    exit 0
  fi

  # 3. Defaults
  REGISTRY="${REGISTRY:-ghcr.io}"
  IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse HEAD)}"
  REPO="${REPO:-$(git remote get-url origin | sed 's/.*[/:]//;s/\.git$//' | tr '[:upper:]' '[:lower:]')}"
  export REGISTRY IMAGE_TAG REPO

  # 4. Login
  if [ -n "${GITHUB_TOKEN:-}" ]; then
    just docker-login "$REGISTRY"
  fi

  # 5. Build and push each app
  for app in $(echo "$APPS" | jq -r '.[]'); do
    echo "Building $app..."
    just build-docker "$app" "$REGISTRY" "$IMAGE_TAG"
  done

  # 6. Generate changeset (skip in dry run)
  if [ "${DRY_RUN:-0}" != "1" ]; then
    if [ "$CHANGED" = "all" ]; then
      node scripts/generate-changeset.mjs $(node scripts/affected-apps.mjs all)
    else
      node scripts/generate-changeset.mjs $(node scripts/affected-apps.mjs $CHANGED)
    fi
  fi
