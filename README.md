<div align="center">

# BARE METAL

### Intelligence, from the silicon up.

The 3D portfolio of **Midhat Nashar** — four interactive worlds, six deep-dive project exhibits, and an editorial archive, all built from scratch. Available in **English** and **العربية** — it detects your device language and mirrors the whole experience for RTL.

[![Live site](https://img.shields.io/badge/LIVE-midhatn.github.io-7fe9ff?style=for-the-badge&labelColor=05080b)](https://midhatn.github.io)
[![Three.js](https://img.shields.io/badge/Three.js-r187-f4c77b?style=for-the-badge&labelColor=05080b)](https://threejs.org/)
[![React](https://img.shields.io/badge/React-19-7fe9ff?style=for-the-badge&labelColor=05080b)](https://react.dev/)
[![License](https://img.shields.io/badge/License-MIT-f4c77b?style=for-the-badge&labelColor=05080b)](LICENSE)
[![Bilingual](https://img.shields.io/badge/Bilingual-EN%20%2F%20العربية-f4c77b?style=for-the-badge&labelColor=05080b)](#languages--routing)

**[Explore the live site →](https://midhatn.github.io)** &nbsp;·&nbsp; [GitHub](https://github.com/midhatn) &nbsp;·&nbsp; [X](https://x.com/MidhatNashar) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/midhatnashar/)

</div>

---

## What is this?

A hand-built, no-template 3D portfolio for **Midhat Nashar** — computer engineering master's student at Umm Al-Qura University and former electronics engineer on command-and-control systems. The design thesis is **Bare Metal**: the visitor starts at a glowing silicon core, then descends through the layers of the stack — quantum devices, NPUs and phone chips, hand-written assembly, formal proofs, and the interfaces that put it in people's hands.

- **Hero — The Core.** A bespoke WebGL silicon package with an iridescent die, etched heat spreader, gold pins, routed traces and wafer orbit rings. Click the chip (or “Seal the core”) to delid/reseal it. Built procedurally in Three.js with custom bloom, grain and chromatic grading.
- **The Stack.** An interactive, CSS-3D exploded view of five translucent wafer layers. Drag to orbit; select a layer via the tabs or by clicking a plate. Each layer maps to real work.
- **Selected Work.** A scroll-driven stage with six bespoke WebGL exhibits — Harmony (honeycomb NPU field + phone), voltasm (twin V100 slabs + NVLink bridge), Phoenix (4×5 NPU tile lattice + audit shield), Quantum Metal Palace (golden resonator meander + eigenmode palace), Erdős #415 (Möbius proof ribbon + QED crystal), Supercharged Shortest Paths (3D graph + shortest-path pulse). Full copy, self-measured metrics, tags and links stay in accessible DOM panels with a numbered rail and deep links (`#project-harmony`, `#project-voltasm`, …).
- **The Archive + The Human.** An ivory editorial interlude: filterable index of secondary repositories with hover previews, then bio, now-list, timeline, research interests and portrait.
- **Signal.** Contact finale with every social link. No public email — LinkedIn and X DMs are the routes.
- **Bare-metal shell.** Press `⌘K` / `Ctrl+K` or click **Shell** (also `~`) for a working terminal: `whoami`, `ls`, `open harmony`, `goto contact`, `stack`, `now`, `contact`, `sudo`, `date`, `clear`, `exit`, with command history and quick chips.
- **Craft details.** Custom cursor, film grain, preloader, Lenis smooth scroll, scroll progress, live Riyadh clock, scroll reveals, responsive down to 390px, `prefers-reduced-motion` support, WebGL fallbacks, semantic landmarks/ARIA, keyboard-operable tabs/terminal/menu.
- **Bilingual, device-aware (EN / العربية).** The first visit serves Arabic to Arabic-language devices (`navigator.languages`, e.g. `ar-SA`, `ar-EG`) and English otherwise; a globe pill in the header — and a language row in the mobile menu — switches instantly without a reload. Arabic runs the full experience right-to-left: mirrored layouts, an RTL-mirrored WebGL exhibit camera, translated terminal/editorial/project copy, and a self-hosted calligraphic pairing of **Alexandria Variable** + **Aref Ruqaa**. The hero 3D chip stage mirrors in RTL too: the chip animates on the left while the Arabic title sits on the right, and its engraved textures stay readable rather than being reversed.
- **Arabic copy audit (context + dictionary-backed terminology, delegated review reconciliation).** A full EN→AR semantic audit corrected translations that were grammatically valid but changed meaning or lost context — e.g. formalization `صياغة صورية` (not `رسمية`), speculative decoding `فكّ الترميز التخميني` (not decryption), encoding `مُرمَّزًا يدويًا` (not encrypted), telemetry `قياس عن بعد` without adding tracking, compiler/assembler `المُصرِّف`/`مُجمِّع`, decoder `مُفكِّك الترميز`, chip `رقاقة/رقائق`, graph `رسم بياني (graph)`, `أصليًا` for native execution, singular counted nouns after 55.48B/963/204/857/34/200K, formulations `الصياغات الفيزيائية`, Archive title `وكلُّ ما عداه قد شحنتُه`, `المكدس التقني` for stack, and unsupported terms with English parentheticals. Sources include King Salman Global Academy Siwar dictionaries (Riyadh, Arabic Data & AI, Unified Arabic Terms), Arabic Wikipedia and Wiktionary; details, reviewer findings and citations are in [docs/ARABIC_COPY_AUDIT.md](docs/ARABIC_COPY_AUDIT.md). Terminal Arabic prose rows render in explicit RTL with LRI/PDI-isolated Latin commands/lists (typed input stays LTR, placeholder RTL), and Arabic ticker items run RTL inside the LTR marquee. QA verified all metric values unchanged, six Work panels above the rail, RTL Stack tabs on the right, 11 Arabic Archive descriptions, terminal normal and edge rows, runtime EN→AR→EN, touch layouts (settled 390×844 hero/stats bottom 844 px), zero overflow/errors. The compact RTL hero lede max-width was widened from 560 to 640 px so the longer corrected Arabic lede stays three lines and the 1280×720 hero fits exactly (720 px); 1509×931 still ends at 931 px.
- **Follow-up terminology revisions (official AESSCO name + direct hardware programming).** About now uses the official AEC subsidiary wording **شركة الإلكترونيات المتقدمة للخدمات المُساندة (AESSCO)**, verified on [AEC subsidiaries](https://www.aecl.com/ar/about-aec/subsidiaries/) (the English page uses Advanced Electronics Support Services Company (AESSCO)). Every Arabic `المعدن العاري` occurrence was replaced with context-adapted **البرمجة المباشرة على العتاد** — About/terminal `... بالبرمجة المباشرة على العتاد`, timeline title `مسار البرمجة المباشرة على العتاد`, Stack interface `تحوّل البرمجة المباشرة على العتاد...`, sudo `(البرمجة المباشرة على العتاد)`. The grammatically correct definite noun + definite adjective form is used instead of `برمجة المباشرة...`; KSAA has no bare-metal headword, and Arabic Wikipedia [آلة من غير نظام تشغيل](https://ar.wikipedia.org/wiki/%D8%A2%D9%84%D8%A9_%D9%85%D9%86_%D8%BA%D9%8A%D8%B1_%D9%86%D8%B8%D8%A7%D9%85_%D8%AA%D8%B4%D8%BA%D9%8A%D9%84) defines bare metal as executing instructions directly on logical hardware. The Latin brand Bare Metal and canonical metal phrases (`خلف المعدن`, `قرب المعدن`, `خاطب المعدن بلغته`) remain unchanged.

## Visual tour

Reference screenshots are intentionally kept out of this repository (they are listed in `.gitignore`) so the repo stays lean; older captures remain available in the git history of the bilingual release. The live site is the reference: **[midhatn.github.io](https://midhatn.github.io)** · Arabic: **[midhatn.github.io/?lang=ar](https://midhatn.github.io/?lang=ar)**.

### The six specimens

| # | Exhibit | What it shows |
| --- | --- | --- |
| 01 | Harmony | honeycomb NPU field + phone |
| 02 | voltasm | twin V100 slabs + NVLink bridge |
| 03 | Phoenix | 4×5 NPU tile lattice + audit shield |
| 04 | Quantum Metal Palace | golden resonator meander + eigenmode palace |
| 05 | Erdős #415 | Möbius proof ribbon + QED crystal |
| 06 | Supercharged Shortest Paths | 3D graph + shortest-path pulse |

*Each exhibit is a live procedural WebGL scene — no videos, no stock footage. The copy, self-measured metrics, tags and links are accessible DOM over the canvas. On devices without WebGL2 the hero and Work specimen fall back to styled CSS.*

## Stack

| Layer | Choice |
| --- | --- |
| Framework | React 19 + TypeScript + Vite 8 |
| 3D | Three.js r187, procedural geometry + canvas textures, custom GLSL grade pass, `UnrealBloomPass` |
| Motion | Lenis smooth scroll, IntersectionObserver reveals, CSS/WAAPI transitions, rAF-driven scroll choreography |
| Styling | Hand-written CSS Modules + design tokens; no UI kit, no Tailwind, no page builder |
| Fonts | Archivo Variable (expanded display), Instrument Serif (italic accents), JetBrains Mono (labels) — plus **Alexandria Variable** + **Aref Ruqaa** for Arabic — all self-hosted via Fontsource |
| i18n | Hand-rolled React context + typed dictionaries (no runtime i18n dependency); RTL mirroring in CSS + WorkScene camera; `?lang=` → `localStorage` → device language |
| Assets | All artwork is procedural or original; illustrated portrait from the owner's public profile. No stock photos, no third-party templates. |

## Run it locally

Requires **Node 20+** (built on Node 26) and npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build → dist/
npm run preview    # preview the production build
```

## Languages & routing

- **Languages:** English (`en`, default/fallback) and Arabic (`ar`, right-to-left).
- **First visit:** `?lang=` query → saved choice in `localStorage['baremetal.lang']` → device preference (`navigator.languages` / `navigator.language`; any `ar*` → Arabic) → English. The locale is applied to `<html lang dir>`, `<title>` and meta before React renders, so there is no flash of the wrong direction.
- **Switching:** use the globe pill in the header or the language row in the mobile menu. The choice updates `<html lang dir>`, title/description/OG/Twitter meta, `localStorage` and the `?lang=` query instantly — no reload. Switching while a Work specimen is open mirrors the 3D camera and the copy live.
- **Shareable links:** [`https://midhatn.github.io/?lang=ar`](https://midhatn.github.io/?lang=ar) opens the Arabic edition; deep links keep the language, e.g. `/?lang=ar#project-erdos`.
- **Arabic typography:** **Alexandria Variable** for display/body (geometric, pairs with Archivo Expanded) and **Aref Ruqaa** for the gold calligraphic accents (the counterpoint to Instrument Serif italic); Latin project names keep Archivo and JetBrains Mono handles numerals/HUD labels. Arabic runs with zero tracking and taller line-heights; Latin units, ranges and technical tokens (`7.46 Msps`, `2.06 MiB`, `10 TOPS`, `FIPS 202 (SHA-3/SHAKE)`, `2021–2022`) are directionally isolated so they read correctly inside RTL prose.
- **Adding a language:** copy `src/i18n/ui.en.ts` → `ui.xx.ts` (typed as `Dict`), register it in `LOCALES` / `DICTS` / `normalizeLocale` in `src/i18n/index.tsx`, add content overrides in `src/i18n/content.ts` (+ `content.xx.ts`), and add `[dir='rtl']` / `[lang='xx']` rules in `src/styles/intl.css` / `Work.module.css` if needed.

## Publish to GitHub Pages

The site is a **user site**: the repository must be named **`midhatn.github.io`** so it is served at **https://midhatn.github.io/**.

### Option A — one command (after authenticating `gh`)

```bash
gh auth login          # one-time
./scripts/publish.sh   # creates midhatn.github.io, pushes main, enables GitHub Pages, prints the URL
```

The included workflow (`.github/workflows/deploy.yml`) builds and deploys on every push to `main` using the official `actions/deploy-pages` pipeline. If the script cannot enable Pages automatically, open **Settings → Pages → Build and deployment → Source: GitHub Actions** once. Full walkthrough, custom-domain notes and profile-README instructions: **[docs/PUBLISHING.md](docs/PUBLISHING.md)**.

### Option B — manual

```bash
git remote add origin https://github.com/midhatn/midhatn.github.io.git
git push -u origin main
```

Then in the repo: **Settings → Pages → Source: GitHub Actions**. The next push (or “Run workflow” on the Deploy workflow) publishes https://midhatn.github.io/. Custom domain: add it under Settings → Pages and create `public/CNAME` before building; update `site.url` and the absolute URLs in `index.html`.

## Performance & delivery

The site is engineered for weak phones, tablets, TV browsers and slow networks without giving up the 3D identity:

- **First paint without JavaScript:** `index.html` carries an inline branded boot shell (~3.7 KB gzipped HTML) and sets `lang`, `dir` and the adaptive quality tier before first paint. The main CSS is preloaded asynchronously; the module bundle is deferred. The preloader is gated on the stylesheet actually being active (`onload`/`onerror` flag + `document.styleSheets` check + 3.5 s safety timeout), so Slow 3G never unveils unstyled HTML.
- **Three.js off the critical path:** React + app code is ~105 KB gzip; Three.js base `kit` (~148 KB gzip) loads lazily after boot. Post-processing (EffectComposer, UnrealBloomPass, OutputPass, RoomEnvironment, GradeShader) is a separate 6.25 KB gzip chunk imported only on high/balanced tiers — low tier never downloads or parses it. A lightweight WebGL2 check runs before any Three.js import: devices without WebGL2 download **0 KB of Three.js** and get the CSS hero/Work fallbacks. The Work scene and exhibits are built when the section approaches the viewport.
- **Adaptive quality tiers** (`high` / `balanced` / `low`): DPR caps, MSAA/bloom, environment maps, texture sizes, particles, frame caps, Lenis smooth scroll, custom cursor and grain scale to the device. Auto mode also steps down when a runtime frame governor sees sustained slow frames. Force a tier with `?quality=low`, or type `quality auto|high|balanced|low` in the shell (Ctrl/⌘K).
- **Reduced motion & no-WebGL fallbacks:** reduced-motion renders stills; devices without WebGL2 get the existing CSS hero/Work specimen fallbacks. No WebAssembly dependency, so Lockdown Mode/no-Wasm browsers are unaffected.
- **Repeat visits:** a zero-dependency service worker (`sw.js`, generated at build) eagerly precaches just six entries (`./`, `./index.html`, favicon, apple-touch-icon, main entry JS, main CSS). Only the two unhashed navigation entries use `cache: 'reload'`; hashed assets use default fetch caching so install reuses the HTTP cache instead of re-downloading them. `/assets/*` chunks and fonts are cached at runtime on first use (fonts only for the active language); navigations are network-first with cache fallback; old `bm-*` caches are pruned on activate. It registers only after `window.load`.
- **Visitor count:** the footer ends with a small aggregate visitor counter (EN `Visitors`, AR `الزوار`) backed by the free Abacus hit-counter API. It loads only after `window.load` during idle, counts a browser at most once per UTC day, reuses the cached number on repeat/offline loads, sends no cookies or identifiers, respects Global Privacy Control, and silently falls back to the last cached number or `—` if the service is unavailable. Only aggregate totals are stored by Abacus.
- **Responsive:** phone portrait + landscape, tablets, laptops, 1080p/1440p/4K TVs and ultrawides, in English and Arabic/RTL. TV breakpoints scale root type/containers with height-aware hero clamps; short landscape phones get compact hero and Work panels.
- **Compatibility:** shipped JS (including `sw.js`) is ES2017-clean (checked by `scripts/check-dist.mjs` in `npm run build`) for older Smart-TV browsers.
- **Wasm Necessity Gate:** the repository had no WebAssembly and no hot CPU-bound arithmetic loop (the cost was GPU fill-rate and startup JS). Per the brief, the four-tier Wasm pipeline was deliberately **not** added; the pure-JS/WebGL path is the fallback. Details, measurements and research citations are in [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## Content accuracy & guardrails

This portfolio is deliberately careful with claims. All metrics are quoted from the public READMEs and are **author-measured / self-reported**; they were not independently reproduced. The Work intro says so on the page. Specifically:

- **Phoenix NPU PQC** is presented as *post-quantum cryptography on a laptop NPU with a public audit*, **not** “100% certified”. Its 857 test cases are labelled self-reported; its own forensic audit quarantines 2 of 42 milestones. The stale Zenodo DOI and “851/851 certified” frontend badges are not used.
- **Harmony** throughput (151.9 tok/s warm prefill, solo NPU) and **Supercharged Shortest Paths** (7.998 ms, 4.33×, Ryzen 9 7940HS) are listed as self-measured. The RTX 4070 comparison is explicitly against its **C-HD** kernel; a tuned GPU Δ-stepping still wins raw latency at 100K.
- **Erdős #415** is described as a Lean 4 formalization of all three questions, building on Erdős (1936), Pollack–Pomerance–Trevino (2013) and Chojecki (2026) — not as a new proof of the theorem.
- The archive notes that **184 repositories are forks** kept as a reading list. At the time of writing the account has **210 public repositories**, of which **26 are original** — the 23 project repositories reviewed here, plus this portfolio, the profile README, and `dsh-cua-linux` (a native Linux CUA provider).
- Employment history is taken from the owner's **current LinkedIn profile** (verified directly on his logged-in session, 16 Dec 2026) and supersedes older third-party index records: **Electronics Engineer – C3 Systems at Advanced Electronics Support Services Co. (AESSCO)**, Jeddah, full-time, **Sep 2022 – Sep 2026**; earlier **TCAD R&D at TRYSL TECH**, Thuwal (2021–2022, including acting team lead). Current headline: *Electronics & Systems Engineer · Technical Project Delivery · RF, SDR & Mission-Critical Communications · PMP Candidate*. Client/military details and appreciation letters from LinkedIn are intentionally not republished; no employer contact details or work email are published. See `docs/RESEARCH.md`.
- No email address is published on the site (none was public).

## Editing guide

| What | Where |
| --- | --- |
| Name, role, location, social links, metadata | `src/data/site.ts` + `index.html` (+ `meta` in `src/i18n/ui.*.ts`) |
| UI strings — nav, hero, stack, work, archive, about, contact, terminal, switcher | `src/i18n/ui.en.ts` (source of truth, type `Dict`) + `src/i18n/ui.ar.ts` |
| Featured six projects (copy, metrics, links, accents) | base `src/data/projects.ts`; Arabic copy in `src/i18n/content.ar.ts` |
| Stack layers | `stackLayers` in `src/data/projects.ts`; Arabic in `src/i18n/content.ar.ts` |
| Archive entries & filters | `src/data/archive.ts`; Arabic descriptions in `src/i18n/content.ar.ts` |
| About bio, Now cards, timeline, interests | `about` in `src/i18n/ui.en.ts` / `ui.ar.ts`, rendered by `src/components/Editorial.tsx` |
| Language detection, provider, query/localStorage, meta switching | `src/i18n/index.tsx`; content merge in `src/i18n/content.ts` |
| Arabic/RTL styles + Work RTL camera | `src/styles/intl.css`; RTL block at the end of `src/components/Work.module.css`; `refreshDirection()` in `src/three/WorkScene.ts` |
| Hero WebGL chip | `src/three/CoreScene.ts` |
| Six project exhibits | `src/three/exhibits/*.ts` — loaded as lazy chunks by `src/three/WorkScene.ts` |
| Adaptive quality + render governor | `src/perf/quality.ts` |
| Boot shell, inline locale/tier bootstrap | `index.html`; `src/i18n/index.tsx` |
| Self-hosted WOFF2 fonts + TV/quality CSS | `src/styles/fonts.css`, `src/assets/fonts/`, `src/styles/perf.css` |
| Service worker generator + ES2017 build gate | `scripts/build-sw.mjs`, `scripts/check-dist.mjs` |
| Visitor counter | `src/components/VisitorCounter.tsx` (rendered in `Finale.tsx`); Abacus namespace `midhatn`, key `baremetal-visitors`; local cache keys `baremetal.visitors.*` |
| Work scroll stage panels | `src/components/Work.tsx` + `Work.module.css` |
| Nav, terminal, preloader | `src/components/Chrome.tsx` |
| Contact + footer | `src/components/Finale.tsx` |
| Design tokens | `src/styles/tokens.css`; page styles in `src/styles/site.css` |
| OG share card | `scripts/og.mjs` → `public/og-image.jpg` |
| Profile banner + touch icon | `scripts/generate-assets.mjs` → `profile-readme/banner.png`, `public/apple-touch-icon.png` |

## Research provenance

Built after primary research — not from a blank page. The working dossiers lived in `research/` (kept local; not published) and are summarised in [docs/RESEARCH.md](docs/RESEARCH.md):

- **Identity:** GitHub, X, Hugging Face, ORCID, UQU public profile and the owner's logged-in LinkedIn profile; no fabricated bios or credentials.
- **Projects:** all 23 original repositories reviewed; the six featured builds and eleven archive entries were fact-checked against READMEs, release notes and the Phoenix forensic audit.
- **Inspiration:** 30+ current 3D/creative portfolio and Awwwards references, synthesised into the **Bare Metal** concept (die-shot hero, exploded stack, specimen exhibits, paper interlude, machine HUD/shell). No visual or code template was copied.

## License

Site code and original artwork: **MIT** (see [LICENSE](LICENSE)). Project names, repository descriptions, metrics and the illustrated portrait belong to Midhat Nashar; project code and model weights remain under their respective repository licenses.
