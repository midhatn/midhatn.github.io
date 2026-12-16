# Publishing BARE METAL

The site is a **GitHub Pages user site**. Because the repository is named `midhatn.github.io`, GitHub serves it at **https://midhatn.github.io/** — the same URL the site's metadata, OG image and sitemap already point to.

## TL;DR — publish from this folder

```bash
# 1. Sign in to GitHub CLI once (if you have not already)
gh auth login

# 2. Build, create the repo, push, enable Pages, dispatch the workflow
./scripts/publish.sh
```

The script:
1. runs `npm ci` and `npm run build`;
2. creates the public repository `midhatn/midhatn.github.io` if missing (homepage set to https://midhatn.github.io);
3. sets `origin` and pushes `main`;
4. asks GitHub to use **GitHub Actions** as the Pages source and dispatches the deploy workflow.

If the Pages API step cannot run on a first-ever repo, open **Settings → Pages → Build and deployment → Source: GitHub Actions** once. The workflow will then deploy on every push to `main`.

## What the workflow does

`.github/workflows/deploy.yml`:

- triggers on pushes to `main` and manual `workflow_dispatch`;
- installs dependencies with `npm ci`, runs `npm run build` (`tsc --noEmit && vite build`);
- uploads `dist/` with `actions/upload-pages-artifact@v4`;
- deploys with `actions/deploy-pages@v4` to the `github-pages` environment.

First deploy takes ~1–2 minutes. Watch it with:

```bash
gh run watch --repo midhatn/midhatn.github.io
```

## Manual alternative

```bash
git remote add origin https://github.com/midhatn/midhatn.github.io.git
git push -u origin main
```

Then set **Settings → Pages → Source: GitHub Actions** and push again or run the workflow manually.

## Custom domain (optional)

1. Add a file `public/CNAME` containing your domain (e.g. `midhat.dev`), then rebuild.
2. Configure DNS: `A` records for the apex to `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (or a `CNAME` for `www` to `midhatn.github.io`).
3. In the repo: **Settings → Pages → Custom domain**, then enable **Enforce HTTPS**.
4. Update the absolute URLs in `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`), `public/robots.txt` and `public/sitemap.xml`, and `site.url` in `src/data/site.ts`.

## Putting the portfolio on the GitHub profile itself

GitHub shows a profile README from the special repository **`midhatn/midhatn`** (same name as your username, public, with a `README.md` at the root).

1. Create `midhatn/midhatn` on GitHub.
2. Copy the contents of `profile-readme/` (its `README.md` and `banner.png`) into that repo.
3. Commit. The profile now opens with the **Bare Metal** banner, a link to the live portfolio, current builds and selected work.

```bash
# optional, from this folder
cp -r profile-readme /tmp/midhatn-profile
cd /tmp/midhatn-profile && git init -b main && git add . && git commit -m "Add profile README"
gh repo create midhatn/midhatn --public --source=. --push
```

## Before you publish — 2-minute checklist

- [ ] Confirm the **employment line** in `src/components/Editorial.tsx` (About → “electronics engineer working on command-and-control systems” comes from a third-party public index; edit or remove if you prefer).
- [ ] Confirm the site URL in `src/data/site.ts` / `index.html` matches your final GitHub Pages URL.
- [ ] Skim the metrics and caveats in `docs/RESEARCH.md`; edit project copy in `src/data/projects.ts` if anything has changed since December 2026.
- [ ] `npm run build` passes; open `dist/` locally with `npm run preview`.
- [ ] Optional: update `docs/screenshots/*` with fresh captures after edits.

## Repo layout

```
src/                 app, sections, data, three scenes, styles
public/              favicon, OG image, apple icon, robots, sitemap, .nojekyll
profile-readme/      ready-to-copy profile README + banner
docs/                RESEARCH.md, PUBLISHING.md, screenshots/
scripts/             publish.sh, og.mjs, generate-assets.mjs
.github/workflows/   deploy.yml
```

## Troubleshooting the first deploy

On a brand-new `midhatn.github.io` repository, GitHub may briefly run a legacy branch build that
publishes the raw repository root instead of the workflow's `dist/` artifact. The page
then loads the title but the CSS/JS 404 (you can see `src="/src/main.tsx"` in the HTML).
This is a Pages first-run race, not a build failure.

**Fix:** re-run the workflow once, or run `./scripts/publish.sh` again:

```bash
gh workflow run deploy.yml --repo midhatn/midhatn.github.io
gh run watch --repo midhatn/midhatn.github.io
curl -s https://midhatn.github.io/ | grep assets   # should show ./assets/index-*.js
```

`scripts/publish.sh` now checks the live HTML after deploying and automatically re-dispatches
if it sees the raw source entry. The site is healthy when the HTML references `./assets/`
and `https://midhatn.github.io/og-image.png` returns 200.
