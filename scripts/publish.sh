#!/usr/bin/env bash
# BARE METAL — one-command publish to GitHub Pages.
# Creates https://github.com/midhatn/midhatn.github.io, pushes main, and turns on the Pages workflow.
set -euo pipefail

REPO="midhatn.github.io"
OWNER="midhatn"
SITE="https://midhatn.github.io"

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI (gh) is required: https://cli.github.com/"
  echo "Or push manually: git remote add origin https://github.com/midhatn/$REPO.git && git push -u origin main"
  exit 1
fi
if ! gh auth status >/dev/null 2>&1; then
  echo "Not signed in to GitHub. Run: gh auth login"
  echo "Then re-run: ./scripts/publish.sh"
  exit 1
fi

npm ci
npm run build

if gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "Repository $OWNER/$REPO already exists."
else
  gh repo create "$OWNER/$REPO" --public --description "Bare Metal — the 3D portfolio of Midhat Nashar" --homepage "$SITE"
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "https://github.com/$OWNER/$REPO.git"
else
  git remote add origin "https://github.com/$OWNER/$REPO.git"
fi

git push -u origin main

# Enable GitHub Actions as the Pages source (idempotent-ish; fine if already configured).
gh api -X POST "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 ||   gh api -X PUT "repos/$OWNER/$REPO/pages" -f build_type=workflow >/dev/null 2>&1 || true

# Dispatch and wait for the deploy workflow.
gh workflow run deploy.yml --repo "$OWNER/$REPO" >/dev/null 2>&1 || true
sleep 6
RUN=$(gh run list --repo "$OWNER/$REPO" --workflow deploy.yml --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)
if [ -n "$RUN" ]; then
  echo "Waiting for deploy run $RUN ..."
  gh run watch "$RUN" --repo "$OWNER/$REPO" --exit-status >/dev/null 2>&1 || true
fi
sleep 8

# On a brand-new Pages site, the first legacy build can briefly publish the raw
# repository root. If the live HTML still points at /src/main.tsx, re-dispatch.
if curl -sL "$SITE/" | grep -q '/src/main.tsx'; then
  echo "First build served the repository source; re-running the Pages workflow..."
  gh workflow run deploy.yml --repo "$OWNER/$REPO" >/dev/null 2>&1 || true
  sleep 6
  RUN2=$(gh run list --repo "$OWNER/$REPO" --workflow deploy.yml --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)
  if [ -n "$RUN2" ]; then gh run watch "$RUN2" --repo "$OWNER/$REPO" --exit-status >/dev/null 2>&1 || true; fi
  sleep 8
fi

echo ""
if curl -sL "$SITE/" | grep -q '/assets/'; then
  echo "Live at $SITE  (assets verified)"
else
  echo "Deployed, but the live bundle is still settling. Check: gh run list --repo $OWNER/$REPO"
  echo "If the HTML points at /src/main.tsx, run: gh workflow run deploy.yml --repo $OWNER/$REPO"
fi
echo "Watch progress: gh run watch --repo $OWNER/$REPO"
