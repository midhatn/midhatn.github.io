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

if gh workflow run deploy.yml --repo "$OWNER/$REPO" >/dev/null 2>&1; then
  echo "Deploy workflow dispatched."
fi

echo ""
echo "Almost there: $SITE"
echo "If this is the first deploy, make sure Settings -> Pages -> Source is 'GitHub Actions'."
echo "Watch progress: gh run watch --repo $OWNER/$REPO"
