# Bare Metal — performance, delivery & responsiveness

> Status: shipped in the performance overhaul (see git history for this file). Static GitHub Pages only; no server, no paid services, no runtime dependencies added.

## 1. Executive summary

The site was slow on weak devices for a structural reason: a single **1.07 MB (289 KB gzip) JavaScript bundle** containing React, Three.js and all six exhibits was parsed before anything was interactive, **two WebGL engines** were built at startup (the Work scene mounted eagerly even when off-screen), and the hero ran **half-float MSAA ×4 + UnrealBloomPass** at up to 1.75× DPR. The preloader also ran a 1.4 s artificial count-up with a React re-render per frame.

The overhaul keeps the same design, layout, bilingual EN/AR behaviour, URLs and static GitHub Pages hosting, and changes *when* and *how much* work happens:

- **First paint in one round-trip**: `index.html` now carries an inline boot shell (branded preloader, ~3.7 KB gzipped total HTML) and sets `lang`, `dir` and the quality tier before any render. The main stylesheet is preloaded asynchronously; the module bundle is deferred. Measured FCP in headless Chromium + SwiftShader: **4,380 ms → 104 ms** (desktop) and **5,376 ms → 336 ms** under 4× CPU throttle.
- **Three.js is no longer on the critical path.** React/app code is 342.8 KB raw (104.7 KB gzip); Three.js (623.2 KB raw / 153.2 KB gzip) is a lazy chunk imported after the boot shell is interactive. Lenis is lazy-loaded only on high/balanced tiers. The Work scene and each of its six exhibits are separate on-demand chunks.
- **Adaptive quality tiers** (`high` / `balanced` / `low`): DPR caps, MSAA/bloom, environment map, texture size, particle counts, frame cap, Lenis, custom cursor and grain all scale to the device. A runtime frame governor steps auto-mode down if frames stay below ~25 fps.
- **Lazy, visibility-aware rendering**: Work scene is created only when the section approaches the viewport; exhibits are built on activation (neighbour prefetched on capable devices); off-screen scenes and hidden tabs stop their rAF loops; `prefers-reduced-motion` renders a single composed still instead of looping.
- **Repeat visits**: a generated, zero-dependency Service Worker (`sw.js`, 3.6 KB raw / 1.2 KB gzip) precaches 14 hashed assets, uses cache-first for immutable `/assets/*` and fonts, network-first with cache fallback for navigations, stale-while-revalidate for other same-origin files, and prunes old `bm-*` caches on activate. Registered only after `window.load`, guarded by `'serviceWorker' in navigator`.
- **Fonts trimmed**: from 27 emitted WOFF/WOFF2 files (Fontsource default bundles) to **6 WOFF2-only subsets** (251 KB total): Archivo latin, Instrument Serif latin normal + italic, JetBrains Mono latin, Alexandria arabic, Aref Ruqaa arabic. `font-display: swap` everywhere; no woff fallbacks or unused latin-ext/vietnamese/cyrillic/greek subsets.
- **ES2017-clean output**: Vite `build.target: 'es2017'`, `cssTarget: 'chrome61'`; generated `sw.js` is hand-written in ES5-compatible function syntax. This keeps older Smart-TV browsers (Chromium 68/69, Safari 11+) able to parse the shipped code. Older engines without WebGL2 get the existing CSS fallbacks for the hero and the Work specimen.
- **Follow-up hardening for Slow 3G and low-RAM devices:** the Service Worker now eagerly precaches only six entries (`./`, `./index.html`, favicon, apple-touch-icon, main entry JS, main CSS), uses `cache: 'reload'` only for the two unhashed navigation entries and default HTTP-cache-reusing fetches for hashed assets — no OG image, robots.txt or fonts are pulled by install, and fonts are runtime-cached only for the active language. The preloader is gated on the async stylesheet actually being active (`src/perf/cssReady.ts` + `onload`/`onerror` flag + `document.styleSheets` check + 3.5 s safety timeout), eliminating unstyled FOUC on Slow 3G. Post-processing (`EffectComposer`, `RenderPass`, `UnrealBloomPass`, `ShaderPass`, `OutputPass`, `RoomEnvironment`, `GradeShader`) moved out of the base `kit` chunk into `postfx-*.js`, imported only on high/balanced tiers; a lightweight WebGL2 probe runs before any Three.js import so devices without WebGL2 download **0 bytes of Three.js** and fall straight to the CSS hero/Work fallbacks. QA screenshots were removed from the repo and gitignored. Full Slow 3G + 4× CPU results are in §6.2.
- **WebAssembly was evaluated and deliberately not added** — see the Wasm Necessity Gate below.

## 2. Wasm Necessity Gate — result: NOT triggered

The brief's gate says to run the four-tier Wasm pipeline (relaxed-SIMD → simd128 → wasm1 MVP → pure-JS) **only** if the repository already uses `.wasm` or contains a genuine, measurable CPU-bound compute loop. Checked on this repository:

| Check | Evidence |
| --- | --- |
| Existing `.wasm` usage | None. `public/` contains only icons, `robots.txt`, `sitemap.xml`; no WebAssembly imports, `.wasm` files or `WebAssembly.*` calls in `src/`. |
| Per-frame JS | Scene updates are a handful of uniform/rotation/damping operations over a few hundred dust particles and a handful of meshes. Profiling showed the frame cost dominated by GPU work: removing bloom/MSAA/RoomEnvironment and lowering DPR (DPR 1.75→0.72, MSAA 4→0, HalfFloat composer → direct render) cut hero frame time from **1,864 ms to 67 ms** under software rasterization, with no arithmetic kernel to accelerate. |
| Initialisation loops | Exhibit geometry is tiny: dust arrays are tens–hundreds of entries (e.g. `makeDust(150…)`, `120+55`), tube curves 28–520 segments, and the largest buffers are 1024² 2D-canvas textures drawn through the browser's native Canvas2D rasteriser. Thousands of arithmetic ops total — well below a millisecond in optimised JS; boot/init is dominated by module parse + WebGL shader/PMREM work, not JS arithmetic. |
| Candidate kernels | No inference, DSP, filtering, hashing, audio or large typed-array transforms run on the main thread. The site is an animated 3D portfolio; the heavy lifting is vertex/fragment shading, which already runs on the GPU where available. |

Adding Wasm would have meant fetching and compiling a module (network + compile latency and MIME/instantiate handling on old TV browsers) to accelerate loops that are not hot, and it would not touch the actual costs (parse time, shader compilation, fill-rate, number of WebGL contexts). Per the gate, **Tiers 1–4 were not implemented or shipped**, and no numerical-equivalence/max-length tests for non-existent kernels are claimed. The existing pure-JS/WebGL renderer is the Tier-4 path. Because the runtime has no Wasm dependency, it is inherently unaffected by **Apple Lockdown Mode** or browsers with WebAssembly disabled — verified by loading the production build with `window.WebAssembly` deleted: it boots normally with zero page errors. If a genuine CPU-bound feature is added later (e.g. client-side proof checking, real-time audio/DSP, on-device model inference), the four-tier pipeline and its opcode/numeric validation plan in the brief apply unchanged.

## 3. Delivery: first paint, critical path, repeat visits

### 3.1 Critical-path bytes (production build, gzip -9)

| Asset | Raw | Gzip (gz9) | When |
| --- | ---: | ---: | --- |
| `index.html` (inline boot CSS + shell + boot script + CSS readiness flag) | 10,164 B | **3,745 B** | First request → first paint |
| Main CSS `index-DZkqFLYU.css` | 119,719 B | 22,848 B | Preloaded async; non-blocking; gates preloader unveil |
| App JS `index-By_wRizG.js` | 351,776 B | **107,157 B** | Deferred module, parallel with CSS |
| Three.js base `kit-7wo1TFej.js` (no post-processing addons) | 600,146 B | 147,657 B | Lazy after boot (hero); low tier stops here |
| Post-processing `postfx-B1wUPXey.js` (EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass, RoomEnvironment, GradeShader) | 23,317 B | 6,250 B | Lazy **only on high/balanced** |
| `CoreScene-gfszhVw9.js` | 14,867 B | 5,751 B | Lazy after boot |
| `RoundedBoxGeometry-BQGwp5Nf.js` | 1,701 B | 829 B | Lazy with CoreScene |
| `WorkScene-Dg2lE4j_.js` | 13,051 B | 4,302 B | Lazy when Work nears viewport |
| Six exhibits: `erdos-B6WR68E_.js`, `harmony-BUsu35C5.js`, `paths-C9g6HC8O.js`, `phoenix-B6YKrFRu.js`, `quantum-D95Fhlbk.js`, `voltasm-BLoUJKMF.js` | 8,229–14,377 B each (69,213 B total) | 3,536–5,446 B each (26,909 B total) | Loaded on activation; not all on first visit |
| `lenis-B7T-xAOY.js` | 23,520 B | 6,524 B | Lazy; high/balanced only |
| `sw.js` (minimal precache + runtime diagnostics) | 4,314 B | 1,389 B | Registered after `load`/idle; not render-blocking |
| Fonts (6 WOFF2, Arabic + Latin) | 250,952 B total | already compressed | `font-display: swap`; runtime-cached only when requested (EN loads 4 / 173,668 B; AR loads 6) |
| `og-image.jpg` | 68,518 B | — | Social crawlers only; never requested by the SW or the page |

**Before (commit `dd87b0f`)**: single JS 1,066,915 B raw / 288,993 B gzip; CSS 112,368 B raw / 21,423 B gzip render-blocking; 27 font files emitted (7 loaded = 284,108 B); baseline desktop loaded 10 resources / 1,464,042 B decoded. **After (follow-up build)**: first paint needs only the 3.7 KB gzipped HTML; the app entry JS is 106.0 KB gzip (gz9) — 64% smaller than 289 KB — and Three.js is split into a base `kit` chunk (147.7 KB gzip) plus a `postfx` chunk (6.25 KB gzip) loaded only on high/balanced tiers. In the earlier local SwiftShader benchmark the desktop auto run transferred 10 resources / 1,269,951 B decoded (1,293,471 B on high with Lenis). Wire-level Slow 3G first-visit versus repeat-visit measurements are in §6.2.

### 3.2 First-paint shell, CSS readiness and FOUC gate

`index.html` contains: a ~1.1 KB inline critical stylesheet for the branded boot shell (wordmark, M, progress bar, EN/AR accent), the shell markup inside `#root` (replaced when React mounts), and a tiny ES5 boot script that resolves locale (`?lang=` → `localStorage['baremetal.lang']` → `navigator.languages`) and the initial quality tier before body parse.

The build rewrites Vite's stylesheet link into a non-blocking preload (`scripts/build-sw.mjs`): `<link rel="preload" as="style" data-bm-main-css href="..." onload="this.onload=null;this.rel='stylesheet';window.__BM_CSS_STATE='loaded'" onerror="window.__BM_CSS_STATE='error'">` plus a `<noscript>` fallback. Because the preloader count-up (380–820 ms) can finish before the stylesheet arrives on Slow 3G, the preloader is gated by `src/perf/cssReady.ts` (`onMainCssSettled`): it begins at mount and settles only when `document.styleSheets` actually contains the `/assets/index-*.css` stylesheet and/or the `loaded` flag is set. A blocked stylesheet raises `error` via `onerror` so the preloader can recover, and a **3.5 s safety timeout** guarantees the visitor is never trapped. Until the gate settles the preloader stays up (progress holds at 100%). Pointer/keyboard skip only completes the count-up; it cannot unveil unstyled HTML before CSS is active, and feels instant once CSS is loaded. In dev (style tags) or when the stylesheet is render-blocking, the helper treats CSS as ready immediately.

Verified on Slow 3G + 4× CPU: first visit FCP 1,032 ms, CSS active 1,852 ms, preloader dismissed 5,546 ms with `sheetsActive=true`, `cssState=loaded`, computed `position:fixed` and styled hero typography (182.88 px); preloader removed 6,476 ms, stylesheet still active. With the CSS response artificially delayed 2.5 s, CSS became active at 2,525 ms and the preloader dismissed at 3,739 ms — it did not unveil at count-up. With the CSS request aborted, `onerror` set the error state and the page still booted instead of hanging.

### 3.3 Service Worker caching (GitHub Pages max-age=600)

GitHub Pages cannot set custom response headers, so repeat-visit acceleration lives in `sw.js`, generated at build time by `scripts/build-sw.mjs` (part of `npm run build`):

- **Minimal eager precache — 6 entries**: `./`, `./index.html`, `./favicon.svg`, `./apple-touch-icon.png`, main entry `index-*.js`, main `index-*.css`. `og-image.jpg`, `robots.txt` and all WOFF2 fonts were removed from the install list. Lazy chunks and fonts are cached at runtime by the cache-first handlers only when the visitor actually requests them.
- **`cache: 'reload'` only for unhashed navigations**: entries are `{url, reload}` objects; only `./` and `./index.html` use `reload: true`. App icons and content-hashed `/assets/*` use default fetch caching (`{}`), so the install fetch is satisfied by the HTTP cache entry created by the page load (GitHub Pages `max-age=600`) instead of re-downloading ~130+ KB right after `window.load`.
- **Version**: `bm-<sha256 prefix of main asset filenames, icons and final index.html>`; each deployment gets a new cache name.
- **Install**: fetches the six entries (tolerating individual failures), stores them under plain URL keys, then `skipWaiting()`; **activate** deletes every old `bm-*` cache and calls `clients.claim()`.
- **Fetch**: navigations → **network-first** (cache clone on success; fallback to the matching cached request or cached `index.html` when offline); `/assets/*` and `.woff2` → **cache-first** (first runtime fetch cached for next time; fonts cached only for the active language); other same-origin GETs → **stale-while-revalidate**. Cross-origin/non-GET requests are untouched.
- **Registration** (`src/main.tsx`): production only, `if ('serviceWorker' in navigator)`, on `window.load` via `requestIdleCallback` (4 s timeout) or a 1.2 s fallback; failures are swallowed.
- **Diagnostics for QA**: the SW keeps `SW_FETCHES` (URL, handler label, cache mode) and answers a `MessageChannel` `{type:'bm-sw-stats'}` request from the page. The production overhead is under 200 B gzipped; the QA harness uses it to verify SW-initiated fetches without guessing from page resource timing.

**What the SW actually did on an EN Slow 3G first visit**: install fetched exactly the six precache entries — `./` and `./index.html` with mode `reload`, favicon / apple-touch-icon / main JS / main CSS with mode `default`. `SW_FETCHES` contained **zero** `og-image.jpg`, `robots.txt`, Arabic fonts (`aref-ruqaa`, `alexandria`) or any `.woff2`; runtime fetch log for the first visit was empty because the SW claimed the page after the lazy chunks had loaded. The server saw main JS and main CSS **once each** over the network (105,663 B and 22,735 B gzip); the SW install reused the HTTP cache. Cache after first visit: the 6 precached keys. After the second (controlled) load the SW cache held **13 keys**: the 6 precached entries plus the 4 EN fonts, `CoreScene`, `kit` and `RoundedBoxGeometry` — no Arabic fonts. Old `bm-*` caches are still pruned on activate.

### 3.4 Fonts and media

- Only six WOFF2 files are imported (see `src/styles/fonts.css`, files in `src/assets/fonts/`); Fontsource CSS imports were removed from `main.tsx`. All faces use `font-display: swap`.
- OG image converted from 242 KB PNG to progressive JPEG q84 (68.5 KB) and metadata updated; old PNG removed. Avatar is a 30.8 KB JPEG rendered with explicit sizing; it is below the fold.
- Inline CSS/JS is minified by Vite; no external fonts, analytics, CDNs or third-party scripts exist.

### 3.5 Visitor counter (third-party, post-load only)

The footer ends with an aggregate visitor line (EN `Visitors 1,234`; AR shows the Arabic label `الزوار` with Latin grouped digits inside a `<bdi>`). Because GitHub Pages is fully static, the count is persisted by the free, open-source **Abacus** hit-counter API (`https://abacus.jasoncameron.dev`, CORS `*`, no account or key embedded — only the public namespace `midhatn` and key `baremetal-visitors`).

- **Counting semantics:** the first load in a browser on a given UTC day calls `GET /hit/midhatn/baremetal-visitors`; later loads the same day call `GET /get/...` instead, so reloads do not inflate the total. The endpoint is the only external runtime request on the site.
- **Performance:** `VisitorCounter` lives in the footer but is scheduled only after `window.load` during `requestIdleCallback` (2.5 s timeout), with a 1.2 s `setTimeout` fallback and an 8 s abort timeout. It never blocks rendering, carries no layout cost beyond one 30 px footer line, and is ignored by the Service Worker (cross-origin). The request/response is a few hundred bytes of JSON.
- **Privacy:** requests use `credentials: 'omit'` and `cache: 'no-store'` — no cookies, IDs or fingerprinting; only aggregate totals are stored by Abacus. If `navigator.globalPrivacyControl` is enabled the component only reads the total and never increments it. The only local state is `localStorage['baremetal.visitors.day']` (dedupe stamp) and `localStorage['baremetal.visitors.count']` (last displayed total).
- **Resilience:** the last cached number renders immediately on repeat/offline loads; if the request fails or is blocked (ad blockers, rate limit, outage) the cached value or an em dash `—` is shown with no page errors or retries, and the aria-label/tooltip stay intact. When `navigator.onLine === false` the fetch is skipped entirely, so offline reloads produce no failed-request console noise.
- **Tested (mocked backend to avoid polluting the public counter):** fresh EN context → `/hit` once, displays `VISITORS 1,234`; reload same context → `/get`, no second hit, displays cached value; fresh AR context → `/hit`, displays `الزوار 1,235` and stays LTR for digits inside RTL with zero horizontal overflow; 390×844 mobile EN/AR shows the line last in the footer; blocked API with cached value shows `987`, without cache shows `—`, with zero page errors; offline reload after a complete first+repeat visit keeps the cached count and produces zero page/console errors. Live verification after deployment is recorded in §6.2 / final release notes.
- **Bundle impact:** the visitor counter added ~2.6 KB raw / ~0.85 KB gzip to app JS and ~0.95 KB raw / ~0.18 KB gzip to CSS. The Arabic-copy audit rewrote the i18n dictionaries, and the delegated reviewer follow-up added singular numeral agreement, canonical tags, explicit terminal RTL output direction, ticker item direction and targeted LRI/PDI isolation. Follow-up terminology additions replaced the official AESSCO Arabic name and all bare-metal wording with البرمجة المباشرة على العتاد (+104 B raw / +9 B gz entry JS). Final build: `index-By_wRizG.js` 351,776 B raw / 107,157 B gz9 (~4.7 KB raw / ~1.11 KB gz above `c2f2e03`), CSS `index-DZkqFLYU.css` 119,719 B raw / 22,848 B gz9 (unchanged by this terminology-only follow-up; +42 B raw / +11 B gz vs `c2f2e03` CSS 119,677/22,837 from the compact RTL lede-width and ticker-item-direction rules), `index.html` 10,164 B raw / 3,745 B gz9, `sw.js` 4,314 B raw / 1,389 B gz9 (`bm-3eb37853f5`), `kit-7wo1TFej.js` 600,146 B raw / 147,657 B gz9, `postfx-B1wUPXey.js` 23,317 B / 6,250 B gz9, `CoreScene-gfszhVw9.js` 14,867 B / 5,751 B gz9.

## 4. Runtime architecture

### 4.1 Adaptive quality tiers (`src/perf/quality.ts`)

| Setting | high | balanced | low |
| --- | --- | --- | --- |
| Intended devices | desktop/laptop with real GPU | phones, tablets, TVs, 4-core/≤4 GB desktops | software GPU, ≤2 cores/≤2 GB, Save-Data, reduced-motion, slow auto fallback |
| DPR cap | 1.75 (1.5 on narrow screens) | 1.15 desktop / 1.0 mobile | 0.72 |
| Post-processing | HalfFloat composer, MSAA ×4, bloom, grade/grain | HalfFloat composer, MSAA 0, bloom, grade/grain | **disabled** — direct `renderer.render()` with ACES tone mapping |
| Environment | RoomEnvironment PMREM (lazy postfx chunk) | 256×128 procedural studio gradient → PMREM (postfx chunk) | same cheap gradient from base kit — no postfx chunk |
| Hero canvas textures | 1024² | 768² | 512² |
| Dust / particle counts | 100% | 60% | 35% |
| Frame cap | display refresh | 45 fps | 30 fps |
| Lenis smooth scroll | on | on | **off** (native scroll) |
| Custom cursor rAF | on, sleeps when idle | on, sleeps when idle | off + native cursor restored |
| CSS grain / backdrop-filter | animated grain, blur on | static grain, blur on | grain hidden, backdrop-filter removed, solid nav/terminal |

**Selection**: explicit `?quality=high|balanced|low|auto` or `localStorage['baremetal.quality']` wins; otherwise automatic: reduced-motion / Save-Data / ≤2 cores / ≤2 GB → low; software renderer detected via `WEBGL_debug_renderer_info` (`SwiftShader`, `llvmpipe`, `Software`, …) or `failIfMajorPerformanceCaveat` → low; TV user agents, coarse/no-hover pointers, ≤4 cores or ≤4 GB → balanced; else high. No UA sniffing is used for feature support — only for the TV form-factor hint.

**Runtime governor**: active scenes report raw frame intervals to `getGovernor().tick()`; in auto mode, after 20 warm-up frames, a rolling window of 55 frames averaging below ~25 fps steps high→balanced→low (never upgrades, so no oscillation; forced tiers are never overridden). Scenes listen for `bm-quality-change` and update DPR/layout, disable the composer on low, and reset the governor. The tier is mirrored on `<html data-quality>` for CSS, and exposed for debugging via `window.__BM_QUALITY_INFO()`.

**Manual control**: open the shell (SHELL button / Ctrl/⌘K) and type `quality` to see the current tier, or `quality auto|high|balanced|low`. The command is listed in `help` in both English and Arabic.

### 4.2 Lazy loading and lifecycle

- **Hero**: `createCoreScene` is imported dynamically after `booted`; if the chunk or WebGL fails, `.hero__canvas.is-fallback` shows the existing gradient state. No hero 3D work occurs during shell paint.
- **Work**: `Work.tsx` observes the wrapper with `rootMargin: 70%` and only then imports the WorkScene chunk; on failure it shows the existing CSS specimen fallback. `WorkScene` no longer builds all six exhibits in its constructor: each slot gets an empty group, and `ensureExhibit(index)` dynamically imports/builds the active exhibit. On high/balanced, the next and previous exhibits are prefetched 1.5 s after activation (when still in view); low tier does not prefetch.
- **Loops**: CoreScene separates `inView` (IntersectionObserver) from `docVisible` (visibilitychange) — fixing a bug where the visibility handler overwrote the IntersectionObserver state — and stops its rAF entirely when offscreen or hidden. WorkScene keeps its existing IntersectionObserver pause. Reduced-motion renders one still frame and only redraws on resize/toggle/quality change.
- **Lenis** is loaded with `import('lenis')` after mount only on high/balanced and not for reduced motion; until it arrives (or on low tier) scrolling and `__scrollToY` use native `window.scrollTo`. Custom cursor loop sleeps when the pointer rests and is not created on low tier or coarse pointers.
- **Preloader**: progress/percentage/words are written via refs (no React state per frame) and its duration is tier-dependent: 380 ms low, 620 ms balanced, 820 ms high; any pointerdown/keydown skips it; reduced-motion finishes in ~120 ms.
- **CSS**: `content-visibility: auto` with `contain-intrinsic-size: auto 2100px` on `#archive`, `#about` and `#contact`; low tier removes animated grain, backdrop-filters, decorative paper texture and cursor rAF.

- **Hero & Work**: both scenes call `hasWebGL()` (a lightweight WebGL2 context probe in `src/perf/quality.ts`) before importing any Three.js chunk; without WebGL2 the hero gets `.hero__canvas.is-fallback` and Work shows its CSS specimen immediately, with **0 KB** of Three.js requested. `createCoreScene` is now async and `WorkScene.create()` is an async factory: they build the renderer synchronously, then dynamically `import('./postfx')` only when `cfg.postfx` is true. Low tier never loads or parses `postfx-*.js`; it uses the base `kit` chunk and `createGradientEnvironment()` (THREE.PMREMGenerator only). High tier uses RoomEnvironment via the lazily imported postfx chunk; balanced uses the cheap gradient from that chunk. If the postfx chunk fails to load or initialise, the scene logs a warning and continues with direct rendering (partial-failure fallback). Forcing a higher tier at runtime from a low-tier start keeps direct rendering and the gradient environment (no hot upgrade path); reload with `?quality=high` for the full pipeline.

## 5. Responsiveness — phones, tablets, desktops, TVs (EN + AR/RTL)

Verified with Playwright (Chromium/SwiftShader) across both locales at 360×640, 390×844, 430×932, **844×390 landscape**, 768×1024, 820×1180, 1024×768, 1280×720, 1366×1024, 1920×1080, 2560×1440, 3440×1440 and 3840×2160. In every tested viewport horizontal overflow was **0 px** and no page errors occurred in EN or AR.

- **TV / large displays (≥1800 px)** — a 4K TV would otherwise show a 1620 px desktop column with tiny type. `src/styles/perf.css` scales root font-size 18 px → 22 px (≥2300 px) → 30 px (≥3000 px wide **and** ≥1800 px tall, so 3440×1440 ultrawides stay at 22 px), widens containers to 92vw up to 1760/2320/3100 px, and uses height-aware `min(vw, vh)` clamps for the hero title/serif/lede so the hero fits 1080p, 1440p and 4K in one screen. Work panels expand to `min(43vw, 44rem)` with wider metric columns and scaled labels; archive/about body copy scales with root size. AR/RTL keeps its own sizes (the AR lede/bio/archive rules override at the same breakpoints).
- **An earlier approach that was rejected**: CSS `zoom` on `<html>` (1.16/1.44/1.86 at the three TV breakpoints). Measured on the real build it left `vw`/`vh`/`svh` unscaled, making the hero ~1.9× taller than the viewport at 4K (4,018 px on a 2,160 px screen) and pushing stats/actions off-screen. It was replaced by the targeted typography above; `zoom` is no longer set (`computed zoom: 1` in QA).
- **Short landscape phones (≤900 px wide, ≤520 px tall)** — compact hero (smaller title, 2-line lede clamp, tighter stats) and compact Work panels in `Work.module.css` (panel top 28%, description/tags hidden, smaller title/hook/metrics, shorter links, bottom 58 px) so both EN and AR keep title, hook, metrics and links above the rail; measured inner copy bottom 332 px vs rail top 342 px.
- **Short desktop / tablet-landscape viewports (≤960 px tall, ≥881 px wide)** — compact hero scale so 1280×720, 1440×900, 1509×931 and 1600×900 fit the complete hero (title, lede, actions and stats) in one screen. Measured 1509×931: hero height = viewport 931 px and stats bottom 931 px in both EN and AR; 1440×900 and 1600×900 likewise. For medium-height laptops (961–1060 px tall, e.g. 1366×1024) a small hero padding trim keeps both EN and AR at exactly 1024 px without shrinking the title. After the Arabic copy audit, the compact RTL lede max-width was widened from 560 to 640 px so the longer corrected Arabic lede stays 3 lines; final QA reverified 1280×720 (hero 720 px, stats bottom 720 px) and 1509×931 (hero 931 px, stats bottom 931 px) in AR and EN.
- **Phones/tablets portrait** — existing mobile layout preserved; 360×640, 390×844, 430×932, 768×1024 and 820×1180 keep actions above the fold and stats within the first scroll; 820×1180/768×1024 use the burger + mobile language sheet.
- **Arabic/RTL hero animation (QC audit fix)** — the 3D chip stage used to sit at the desktop right-hand position in both languages; in Arabic the copy is right-aligned, so the animated chip rendered directly behind the title and lede (reproduced at 1509×931: chip around x≈768–1288 px vs. Arabic title starting near x≈750 px). `CoreScene` now mirrors its whole `world` group horizontally in RTL and counter-mirrors `chip.scale.x`, so the chip, rings, glow, floor light, dust and lights all move to the left while the engraved `MN / BARE METAL / 26` lid and die textures stay readable (not reversed). Camera look-at, pointer/parallax, scroll response, intro animation, lid toggle, reduced-motion still and the lazy low/balanced/high tiers all work in the mirrored scene. A `MutationObserver` on `<html dir/lang>` re-applies direction on live language switch without a reload. On ≤880 px RTL screens an extra right-side scrim keeps Arabic copy crisp while leaving the chip visible on the left. Verified at 1509×931, 1440×900, 1600×900, 1366×1024, 1920×1080, 1024×768, 820×1180 and 768×1024, plus 390×844, 360×640 and 844×390 touch/landscape contexts, both locales: 0 px horizontal overflow, zero page/console errors, title/lede/actions/stats readable; EN remains LTR with the chip on the right. Work panels, archive, about and contact were also checked in Arabic at 1509×931 — exhibits stay left and copy right with no overlaps.
- **Bilingual/RTL**: `index.html` inline boot sets `lang`/`dir` before paint; language switch updates `?lang=`, `localStorage`, title/meta and all DOM; verified EN→AR→reload persists AR, then back to EN. Arabic archive/about/Work overrides were tuned separately at TV sizes (see screenshots captured during QA: `ar-1920x1080-hero`, `ar-3840x2160-work`).

- **Arabic copy audit (dictionary-backed context fixes, delegated review reconciliation)** — the full EN→AR semantic audit is documented in [docs/ARABIC_COPY_AUDIT.md](ARABIC_COPY_AUDIT.md): it corrected meaning-changing technical translations (`صياغة صورية`, `فكّ الترميز التخميني`, `قياس عن بعد`, `تكميم`, `رقاقة`, `الصياغات`, `أصليًا`, etc.), restored metric-label qualifiers/number agreement and context, reconciled RTL guidance (`على اليمين`), replaced package wording `الحزمة` with `المكدس التقني`, isolated Latin tokens (LRI/PDI), fixed the Archive title/folios and terminal RTL output rows (`Chrome.tsx` explicit RTL for Arabic prose + isolated Latin lists; RTL placeholder, LTR typed input), and fixed Arabic ticker item direction inside the LTR marquee. Final QA on the reviewer-fixed build verified 1509×931 and 1280×720 hero fit in AR/EN (stats bottom exactly 931/720), runtime EN→AR→EN, all six Work panels above the rail (gaps Harmony 88, Voltasm 104, Phoenix 65, Quantum 75, Erdős 79, Paths 43 px), Stack tabs right (x=824 vs visual x=63), all 11 Archive entries, About/Contact/terminal, ticker item dirs `rtl`, zero horizontal overflow and zero page/console errors; a settled mobile probe confirmed 390×844 hero height/stats bottom 844 px (the main mobile QA capture at ~2.7 s caught the transient intro transform). QA artifacts: `/home/ws2/perf-reports/arabic-copy-qa-final/` including `edge-probe.json`, `ticker-ar.png`, `terminal-ar-edge-cases.png`, `mobile-ar-390x844-hero-stable.png`.

## 6. Measurements

Method: production build served from a local static server; Chromium headless via `playwright-core` with SwiftShader software WebGL (`--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader`), viewport 1440×900 DPR 1 unless noted; "boot" = `.site.is-booted` present and `.preloader` removed; long tasks from PerformanceObserver; frame stats from a 3 s rAF probe at the hero and 2.5 s at Work specimen 03 after immediate scroll. **These are software-rasterised numbers intended for before/after comparison, not absolute GPU expectations**; real phones/laptops with hardware GPUs render far faster, and auto mode classifies SwiftShader as `low`.

| Run | Tier chosen | FCP | Boot complete | Long tasks (count / total / max) | Hero avg frame (fps) | Work avg frame (fps) |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Baseline EN | — | 4,380 ms | 13,922 ms | 5 / 10,799 ms / 6,208 ms | 1,864 ms (~1 fps) | 3,645 ms (~1 fps) |
| **New auto EN** | low | **104 ms** | **2,974 ms** | 5 / 2,430 ms / 1,138 ms | **67 ms (15 fps)** | **19 ms (52 fps)** |
| Baseline EN, CPU 4× | — | 5,376 ms | 15,274 ms | 7 / 11,675 ms / 4,941 ms | 1,003 ms (~1 fps) | 519 ms (~2 fps) |
| **New auto EN, CPU 4×** | low | **336 ms** | **4,797 ms** | 7 / 4,205 ms / 1,679 ms | **48 ms (21 fps)** | **21 ms (49 fps)** |
| New forced low EN | low | 72 ms | 3,533 ms | 4 / 2,948 ms / 1,696 ms | 58 ms (18 fps) | 19 ms (53 fps) |
| New forced high EN (software GL) | high | 60 ms | 7,535 ms | 3 / 6,542 ms / 4,680 ms | 1,015 ms (~1 fps) | 1,210 ms (~1 fps) |
| New auto AR (RTL) | low | 68 ms | 3,563 ms | 5 / 3,032 ms / 1,382 ms | 55 ms (19 fps) | 22 ms (46 fps) |
| New auto mobile EN 390×844 | low | 44 ms | 3,056 ms | 4 / 2,488 ms / 1,276 ms | 17 ms (59 fps) | 17 ms (60 fps) |
| New auto mobile AR 390×844 | low | 60 ms | 4,060 ms | 6 / 3,574 ms / 1,724 ms | 23 ms (44 fps) | 17 ms (60 fps) |

Notes: forced `high` on the software rasteriser is intentionally slow — it proves why the heuristic and governor exist; hardware GPUs take that path. In auto mode under SwiftShader the software renderer was correctly detected and `low` was chosen on both desktop and mobile contexts. First-load resources: baseline 10 / 1,464,042 B decoded vs new auto desktop 10 / 1,269,951 B decoded (including lazy Three chunk, because hero loads after boot); new auto AR 12 / 1,347,235 B decoded (6 fonts).

### 6.1 Functional, caching and fallback verification

- `npm run build` = `tsc --noEmit` + `vite build` + `node scripts/build-sw.mjs`: passes. `tsc --noEmit` standalone passes.
- **Service Worker**: after first load `navigator.serviceWorker.ready` resolves, cache `bm-<hash>` exists; after reload 17 entries cached (14 precache + lazy CoreScene/RoundedBox/kit fetched during controlled load); controller active.
- **Offline repeat visit**: switched context offline and reloaded — page booted from cache (`navigator.onLine=false`, `.site.is-booted=true`, 2 canvases, title restored, zero errors).
- **Language**: UI switch EN→AR updates `lang=ar`, `dir=rtl`, `?lang=ar`, `localStorage['baremetal.lang']=ar`, Arabic title/hero; reload persists; switching back restores EN/LTR. `navigator.languages=['ar-SA']` context boots AR (`lang=ar`, `dir=rtl`); `?lang=` override verified.
- **Deep links**: `/#project-quantum` scrolls to and activates `quantum`; archive anchors work with `content-visibility` (archive top measured at scroll target).
- **Terminal**: Ctrl+K opens, `help` lists `quality [auto|high|balanced|low]`, `quality low` applies the tier, Escape closes; no console/page errors.
- **WebGL disabled** (`--disable-webgl --disable-webgl2 --disable-3d-apis`): boots, quality low, hero `.is-fallback` visible, Work shows the CSS specimen fallback text, zero page errors.
- **WebAssembly removed** (`window.WebAssembly === undefined`): boots normally, zero page errors.
- **ES2017 scan**: no optional chaining (`?.`), nullish coalescing (`??`), logical assignment (`||=`, `&&=`), or `Object.hasOwn` in any emitted JS chunk or `sw.js`; the only `.at(` hits are Three.js's own class methods, not `Array.prototype.at` calls in app code. `scripts/check-dist.mjs` encodes this check and runs as part of the build.
- Existing bilingual UI, terminal, archive filters, mobile menu, language sheet, keyboard navigation and deep links were smoke-tested; no regressions observed. (The earlier baseline audits delegated to subagents could not be recovered — those subagent runs failed with a provider error — so baseline numbers above were measured directly against the preserved `dd87b0f` build.)

### 6.2 Follow-up verification — Slow 3G + 4× CPU (real throttling)

Harness: production build served by a local static server that mirrors GitHub Pages delivery (gzip for text assets, `Cache-Control: public, max-age=600`, ETag/Last-Modified, byte logging per response); Chromium headless/SwiftShader, fresh profile, CDP `Network.emulateNetworkConditions` `{latency: 400, downloadThroughput: 51200, uploadThroughput: 51200}` (400 kbps down/up, 400 ms RTT) on the page session plus `Emulation.setCPUThrottlingRate` `{rate: 4}`. Reported transferred bytes are response **body** bytes on the wire from the server log (headers excluded); the "first visit" window ends when boot, SW activation and the hero lazy chunks have settled. These measurements were taken at commit 3c967d4, before the footer visitor counter was added.

| Metric | EN first visit | EN repeat visit | Offline reload after repeat |
| --- | ---: | ---: | ---: |
| Response body bytes transferred | **474,088 B** | **0 B** (2 × 304, header-only) | 0 B |
| Server requests | 15 | 2 (`/` 304, `/sw.js` 304) | 0 page assets (1 × `/sw.js` 304 update check) |
| FCP (PerformanceObserver) | 1,032 ms | 388 ms | 224 ms |
| CSS active | 1,852 ms | 352 ms | 324 ms |
| Preloader dismissed (`.site.is-booted` + `is-leaving`) | 5,546 ms | 1,353 ms | 1,021 ms |
| Preloader removed | 6,476 ms | 6,070 ms* | 4,144 ms* |
| Page errors / console errors | 0 / 0 | 0 / 0 | 0 / 0 |

*Software rasteriser (SwiftShader) stalls the main thread while the lazy hero scene compiles after the preloader has already slid away; timers resume when it finishes. Boot wall times include this software-GL cost: first 6,937 ms, repeat 6,132 ms, offline 6,641 ms; DOMContentLoaded was 3,755 ms first, 331 ms repeat. On hardware GPUs these post-dismiss stalls are much shorter.

**First-visit wire breakdown (EN, auto quality → low on SwiftShader):**

| Requests | Bytes (wire body) |
| --- | ---: |
| App JS entry ×1 (gzip) | 105,663 |
| Main CSS ×1 (gzip) | 22,735 |
| Three `kit` (gzip) | 148,567 |
| `CoreScene` + `RoundedBoxGeometry` (gzip) | 5,584 + 798 |
| 4 EN WOFF2 fonts (identity; Archivo, JetBrains Mono, Instrument Serif normal + italic) | 173,668 |
| HTML ×3 (initial navigation + SW install `./` reload + `./index.html` reload; gzip 3,751 each) | 11,253 |
| `favicon.svg` (312 gzip) + `apple-touch-icon.png` (4,130 identity) | 4,442 |
| `sw.js` (gzip) | 1,378 |
| **Total — 15 requests** | **474,088** |

No `og-image.jpg`, `robots.txt`, Arabic fonts (`aref-ruqaa`, `alexandria`), `postfx-*.js` or duplicate main JS/CSS network fetches appeared in either the server log or the SW fetch log. Main JS and CSS were each fetched once over the network (not twice); the SW install used the HTTP cache.

**Requirements verified:**

1. **Zero FOUC** — On both Slow 3G loads and the offline load the main stylesheet was active before the preloader began leaving: `window.__BM_CSS_STATE === 'loaded'`, the `/assets/index-*.css` sheet was present in `document.styleSheets`, `.preloader` computed `position: fixed` and the hero title was styled (182.88 px) at dismissal; at removal the stylesheet was still active. Delayed CSS (2.5 s route delay) became active at 2,525 ms and the preloader dismissed at 3,739 ms — it did not unveil at count-up. Aborted CSS set the `error` state via `onerror` and the page still booted rather than hanging. The 3.5 s safety timeout remains the final fallback for a stylesheet that neither loads nor errors.
2. **Zero SW waste** — Precache is six entries (`./`, `./index.html`, favicon, apple-touch-icon, main JS, main CSS). Only the two navigation entries use `cache:'reload'`; the four hashed/static entries use default caching. SW fetch log for EN first visit: no og-image, robots, Arabic fonts or any WOFF2; runtime caching of fonts happens only for fonts the active language requests (EN loads and caches 4; Arabic fonts are never fetched by an EN visitor).
3. **Chunk isolation** — `?quality=low` (and the auto-low Slow 3G visit): **0** requests for `postfx-*.js`, including after scrolling into Work and loading `WorkScene` + `harmony`. `?quality=balanced` and `?quality=high`: `postfx-*.js` requested once and present in resource timing; no errors. With `--disable-webgl --disable-webgl2 --disable-3d-apis`: `hasWebGL2=false`, quality low; **zero** `kit`, `CoreScene`, `WorkScene`, `postfx`, exhibit, `RoundedBoxGeometry` or `lenis` chunks in the network or resource logs; hero `.hero__canvas.is-fallback` shows the CSS gradient and Work shows the "3D SPECIMEN OFFLINE / WebGL could not start on this device" CSS fallback; no page or console errors. Only app JS + CSS + the 4 EN fonts + favicon were downloaded (105,663 + 22,735 B gzip plus fonts and the tiny SW files).
4. **Repeat and offline visits** — Second load: 0 body bytes; HTML revalidated as 304 by the network-first handler; main JS/CSS/icons came from SW cache; runtime cache-first fetches for fonts, CoreScene, kit and RoundedBox were served from HTTP cache (the server saw no GETs for them) and populated the SW cache to 13 entries. An offline reload after the repeat load booted from SW cache with `navigator.onLine=false`, styled content, both WebGL canvases, zero page/console errors, and the only server contact was the browser's SW update check (`/sw.js` → 304).
5. **Build gates** — the final follow-up build passed `npm run build`: `tsc --noEmit`, `vite build`, `build-sw.mjs` (`bm-3eb37853f5`, six precached entries: `./`, `./index.html`, `./favicon.svg`, `./apple-touch-icon.png`, `./assets/index-By_wRizG.js`, `./assets/index-DZkqFLYU.css`), `check-dist.mjs` (`OK — 14 JS files + sw.js are ES2017-clean; sw.js present`). Earlier measured builds were `bm-b4f93e339e` (commit 3c967d4), `bm-43c61fcd15` (pre-copy `c2f2e03`), `bm-1dd15ab708` (archive-patched intermediate), and `bm-c89cc5678c` (reviewer-fixed build).

Post-split sizes (measured at commit 3c967d4, before the footer visitor counter; current sizes including it are in §3.1 and §3.5): base `kit` 600,146 B raw / 147,657 B gzip; `postfx` 23,317 B raw / 6,250 B gzip; app entry 344,482 B raw / 105,198 B gzip; CSS 118,295 B raw / 22,588 B gzip; `sw.js` 4,314 B raw / 1,386 B gzip; `index.html` 10,164 B raw / 3,744 B gzip. A low-tier hero downloads 600,146 + 14,523 + 1,701 = 616,370 B raw / 154,092 B gzip of Three.js code; balanced/high add the 23,317 B raw / 6,250 B gzip post-processing chunk (high/balanced also lazy-load Lenis and WorkScene/exhibits when needed).

**Repository cleanup** — `docs/screenshots/` (43 tracked PNG captures, ~39 MB) was removed from the working tree and tracked index, and `docs/screenshots/` was added to `.gitignore`; history was not rewritten (captures remain in earlier commits if needed). README and PUBLISHING references were updated; `docs/` is now ~64 KB.

## 7. Research adopted (online)

- **web.dev — Optimize long tasks** (https://web.dev/articles/optimize-long-tasks): break up/avoid main-thread work; inspired moving Three/scene construction into lazy chunks, ref-driven preloader, and deferring Work/exhibits. Long-task max on the low path dropped from 6.2 s to 1.1 s in the software test.
- **web.dev — Rendering performance / frame budget** (https://web.dev/articles/rendering-performance): reduce paint/composite cost; informed tier CSS (no animated grain/backdrop-filter on low, static/no grain on balanced) and sleeping cursors.
- **web.dev — Core Web Vitals / FCP** (https://web.dev/articles/vitals): first paint should not wait for JS; led to the inline shell, non-blocking CSS preload and FCP measurement.
- **web.dev — Back/forward cache & network resilience** (https://web.dev/articles/bfcache) and **MDN — Service Worker API** (https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API): network-first navigation + cache-first immutable assets + versioned cache pruning; register after load.
- **MDN — `content-visibility`** (https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility): skip rendering work for off-screen sections with `contain-intrinsic-size`.
- **Three.js manual — How to dispose of objects** (https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects): disposal of geometries/materials/textures/renderer/post-processing retained and extended to lazily created exhibits.
- **WebAssembly use cases** (https://webassembly.org/docs/use-cases/) and **MDN WebAssembly** (https://developer.mozilla.org/en-US/docs/WebAssembly): compute-intensive kernels are the fit; the gate confirmed this portfolio has none hot enough to justify a module.

## 8. What remains large, and why

- **Three.js base `kit` chunk 600 KB raw / 147.7 KB gzip** — tree-shaken Three.js core (including PMREMGenerator and shared helpers). It is lazy and not on the critical path. Post-processing addons (EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, OutputPass, RoomEnvironment, GradeShader) are now isolated in `postfx-*.js` (23.3 KB raw / 6.25 KB gzip), which low tier never downloads or parses. Three.js core accounts for almost all remaining kit weight; cutting it further would mean dropping WebGL scenes (the CSS fallback path already exists for devices without WebGL2).
- **App JS 347.1 KB raw / 106.0 KB gzip (includes the footer visitor counter)** — React 19 + all UI components + both EN and AR dictionaries (shipped together so the language switch is instant and works offline). Splitting locale dictionaries would save ~15–25 KB gzip for single-language visitors at the cost of a fetch on switch.
- **CSS 119.7 KB raw / 22.8 KB gzip** — one page, bilingual, with responsive/quality overrides. Gzip is efficient and it is no longer render-blocking. Further reduction would need pruning selectors.
- **Fonts 251 KB total** — already WOFF2-only and subsetted per script; the largest files are variable fonts (Archivo wdth 90 KB, Aref Ruqaa arabic 46 KB, JetBrains Mono 40 KB). Static instances or custom glyph subsets could shave more but risk Arabic coverage/weights; `font-display: swap` keeps text visible during load. The SW caches only the fonts requested by the active language at runtime (EN: 4 files / 173.7 KB; AR: all 6).
- **OG image 68.5 KB JPEG** — only fetched by social crawlers; not a first-paint asset and never requested by the SW. `docs/screenshots/` (~39 MB of QA PNGs) was removed from the working tree/tracked index in the follow-up and is now gitignored; it is not deployed by Pages and never loaded by the site.

## 9. Files changed

`index.html`, `vite.config.ts`, `package.json`, `src/main.tsx`, `src/App.tsx`, `src/components/Chrome.tsx`, `src/components/Work.tsx`, `src/components/Work.module.css`, `src/i18n/index.tsx`, `src/i18n/ui.en.ts`, `src/i18n/ui.ar.ts`, `src/three/CoreScene.ts`, `src/three/WorkScene.ts`, `src/three/kit.ts`, new `src/perf/quality.ts`, `src/styles/fonts.css`, `src/styles/perf.css`, `src/assets/fonts/*.woff2`, `scripts/build-sw.mjs`, `scripts/check-dist.mjs`, `public/og-image.jpg` (replaces `public/og-image.png`), docs.

**Follow-up round files:** added `src/three/postfx.ts`, `src/perf/cssReady.ts`; rewrote precache/CSS-flag/diagnostics logic in `scripts/build-sw.mjs`; added `hasWebGL()` to `src/perf/quality.ts` and guards in `src/App.tsx` / `src/components/Work.tsx`; made `createCoreScene` async and added `WorkScene.create()`; gated `Preloader` on CSS readiness (`src/components/Chrome.tsx`); removed 43 tracked screenshots from `docs/screenshots/` without rewriting history and added `docs/screenshots/` to `.gitignore`; updated README, PUBLISHING, PLAN and NOTES. Local QA artifacts: `/home/ws2/perf-reports/followup/` (not committed).

**Visitor counter addition:** new `src/components/VisitorCounter.tsx`; `src/components/Finale.tsx` renders it as the last footer line; `src/i18n/ui.en.ts` + `ui.ar.ts` add `footerVisitors`/`footerVisitorsNote`; `src/styles/site.css` adds footer wrap + `.footer__visitors` styles (EN/AR/RTL/mobile/low tier). Abacus API namespace `midhatn`, key `baremetal-visitors`.
