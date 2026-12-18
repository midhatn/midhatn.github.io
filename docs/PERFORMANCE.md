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

| Asset | Raw | Gzip | When |
| --- | ---: | ---: | --- |
| `index.html` (inline boot CSS + shell + boot script) | 10,046 B | **3,696 B** | First request → first paint |
| Main CSS `index-*.css` | 118,295 B | 22,588 B | Preloaded async, non-blocking |
| App JS `index-*.js` | 342,809 B | 104,716 B | Deferred module, parallel with CSS |
| Three.js `kit-*.js` | 623,167 B | 153,150 B | Lazy import after boot (hero) |
| `CoreScene-*.js` | 14,101 B | 5,364 B | Lazy with kit |
| `RoundedBoxGeometry-*.js` | 1,701 B | 828 B | Lazy with kit |
| `WorkScene-*.js` | 12,544 B | 4,094 B | Lazy when Work nears viewport |
| Six exhibits (one chunk each) | 8,234–14,380 B each (69,217 B total) | 3.5–5.5 KB each | Loaded on activation; not all on first visit |
| `lenis-*.js` | 23,520 B | 6,526 B | Lazy; high/balanced tiers only |
| `sw.js` | 3,638 B | 1,216 B | Registered after `load`/idle; not render-blocking |
| Fonts (6 WOFF2) | 250,952 B total | already compressed | `font-display: swap`; EN loads 4 files / 173,668 B, AR loads all 6 |
| `og-image.jpg` | 68,518 B | — | Social crawlers only (was a 242,338 B PNG) |

**Before (commit `dd87b0f`)**: single JS 1,066,915 B raw / 288,993 B gzip; CSS 112,368 B raw / 21,423 B gzip render-blocking; 27 font files emitted (7 loaded = 284,108 B); baseline desktop loaded 10 resources / 1,464,042 B decoded. **After**: first paint needs only the 3.7 KB gzipped HTML; the app critical JS is 104.7 KB gzip (64% smaller than 289 KB), and with lazy chunks the desktop auto run transferred 10 resources / 1,269,951 B decoded (1,293,471 B on high with Lenis). Work/exhibit chunks are only fetched when the visitor scrolls there.

### 3.2 First-paint shell and CSS

`index.html` contains: a ~1.1 KB inline critical stylesheet for the branded boot shell (wordmark, M, progress bar, EN/AR accent), the shell markup inside `#root` (replaced when React mounts), and a tiny ES5 boot script that resolves locale (`?lang=` → `localStorage['baremetal.lang']` → `navigator.languages`) and the initial quality tier before body parse. The built stylesheet link is rewritten by `scripts/build-sw.mjs` into `rel=preload as=style` + `onload` swap, with a `<noscript>` fallback; Vite's module script is deferred by default.

### 3.3 Service Worker caching (GitHub Pages max-age=600)

GitHub Pages cannot set custom response headers, so repeat-visit acceleration lives in `sw.js`, generated at build time by `scripts/build-sw.mjs` (now part of `npm run build`):

- **Version**: `bm-<sha256 prefix of asset filenames + final index.html>`; a new deployment gets a new cache name.
- **Install**: fetches the 14 precache entries (`./`, `./index.html`, main JS/CSS, all 6 WOFF2, favicon, apple-touch-icon, og-image.jpg, robots.txt) with `cache: 'reload'`, tolerating individual failures, then `skipWaiting()`.
- **Activate**: deletes every `bm-*` cache that is not the current version, then `clients.claim()`.
- **Fetch**: navigations (`request.mode === 'navigate'` or the base/index path) → **network-first**, cache clone on success, fall back to the matching cached request or the cached `index.html` when offline/slow; `/assets/*` and `.woff2` → **cache-first** (content-hashed/immutable; first runtime fetch cached for next time); other same-origin GETs → **stale-while-revalidate**. Cross-origin and non-GET requests are untouched.
- **Registration** (`src/main.tsx`): production only; `if ('serviceWorker' in navigator)`; runs on `window.load` via `requestIdleCallback` (timeout 4 s) or a 1.2 s timeout; failures are swallowed so caching is best-effort.
- Lazy chunks (Three.js, scenes, exhibits) are not precached but are cached cache-first the first time the controlled page fetches them; initial JS/CSS/fonts are precached on install, so the second visit is served from cache even on a cold reload.

### 3.4 Fonts and media

- Only six WOFF2 files are imported (see `src/styles/fonts.css`, files in `src/assets/fonts/`); Fontsource CSS imports were removed from `main.tsx`. All faces use `font-display: swap`.
- OG image converted from 242 KB PNG to progressive JPEG q84 (68.5 KB) and metadata updated; old PNG removed. Avatar is a 30.8 KB JPEG rendered with explicit sizing; it is below the fold.
- Inline CSS/JS is minified by Vite; no external fonts, analytics, CDNs or third-party scripts exist.

## 4. Runtime architecture

### 4.1 Adaptive quality tiers (`src/perf/quality.ts`)

| Setting | high | balanced | low |
| --- | --- | --- | --- |
| Intended devices | desktop/laptop with real GPU | phones, tablets, TVs, 4-core/≤4 GB desktops | software GPU, ≤2 cores/≤2 GB, Save-Data, reduced-motion, slow auto fallback |
| DPR cap | 1.75 (1.5 on narrow screens) | 1.15 desktop / 1.0 mobile | 0.72 |
| Post-processing | HalfFloat composer, MSAA ×4, bloom, grade/grain | HalfFloat composer, MSAA 0, bloom, grade/grain | **disabled** — direct `renderer.render()` with ACES tone mapping |
| Environment | RoomEnvironment PMREM | 256×128 procedural studio gradient → PMREM | same cheap gradient |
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

## 5. Responsiveness — phones, tablets, desktops, TVs (EN + AR/RTL)

Verified with Playwright (Chromium/SwiftShader) across both locales at 360×640, 390×844, 430×932, **844×390 landscape**, 768×1024, 820×1180, 1024×768, 1280×720, 1366×1024, 1920×1080, 2560×1440, 3440×1440 and 3840×2160. In every tested viewport horizontal overflow was **0 px** and no page errors occurred in EN or AR.

- **TV / large displays (≥1800 px)** — a 4K TV would otherwise show a 1620 px desktop column with tiny type. `src/styles/perf.css` scales root font-size 18 px → 22 px (≥2300 px) → 30 px (≥3000 px wide **and** ≥1800 px tall, so 3440×1440 ultrawides stay at 22 px), widens containers to 92vw up to 1760/2320/3100 px, and uses height-aware `min(vw, vh)` clamps for the hero title/serif/lede so the hero fits 1080p, 1440p and 4K in one screen. Work panels expand to `min(43vw, 44rem)` with wider metric columns and scaled labels; archive/about body copy scales with root size. AR/RTL keeps its own sizes (the AR lede/bio/archive rules override at the same breakpoints).
- **An earlier approach that was rejected**: CSS `zoom` on `<html>` (1.16/1.44/1.86 at the three TV breakpoints). Measured on the real build it left `vw`/`vh`/`svh` unscaled, making the hero ~1.9× taller than the viewport at 4K (4,018 px on a 2,160 px screen) and pushing stats/actions off-screen. It was replaced by the targeted typography above; `zoom` is no longer set (`computed zoom: 1` in QA).
- **Short landscape phones (≤900 px wide, ≤520 px tall)** — compact hero (smaller title, 2-line lede clamp, tighter stats) and compact Work panels in `Work.module.css` (panel top 28%, description/tags hidden, smaller title/hook/metrics, shorter links, bottom 58 px) so both EN and AR keep title, hook, metrics and links above the rail; measured inner copy bottom 332 px vs rail top 342 px.
- **Short desktop/tablet-landscape viewports (≤820 px tall, ≥881 px wide)** — compact hero scale so 1280×720 and 1366×1024 keep the hero within one screen (measured hero height equal to viewport at 1280×720; 1,042 vs 1,024 at 1366×1024).
- **Phones/tablets portrait** — existing mobile layout preserved; 360×640, 390×844, 430×932, 768×1024 and 820×1180 keep actions above the fold and stats within the first scroll; 820×1180/768×1024 use the burger + mobile language sheet.
- **Bilingual/RTL**: `index.html` inline boot sets `lang`/`dir` before paint; language switch updates `?lang=`, `localStorage`, title/meta and all DOM; verified EN→AR→reload persists AR, then back to EN. Arabic archive/about/Work overrides were tuned separately at TV sizes (see screenshots captured during QA: `ar-1920x1080-hero`, `ar-3840x2160-work`).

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

## 7. Research adopted (online)

- **web.dev — Optimize long tasks** (https://web.dev/articles/optimize-long-tasks): break up/avoid main-thread work; inspired moving Three/scene construction into lazy chunks, ref-driven preloader, and deferring Work/exhibits. Long-task max on the low path dropped from 6.2 s to 1.1 s in the software test.
- **web.dev — Rendering performance / frame budget** (https://web.dev/articles/rendering-performance): reduce paint/composite cost; informed tier CSS (no animated grain/backdrop-filter on low, static/no grain on balanced) and sleeping cursors.
- **web.dev — Core Web Vitals / FCP** (https://web.dev/articles/vitals): first paint should not wait for JS; led to the inline shell, non-blocking CSS preload and FCP measurement.
- **web.dev — Back/forward cache & network resilience** (https://web.dev/articles/bfcache) and **MDN — Service Worker API** (https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API): network-first navigation + cache-first immutable assets + versioned cache pruning; register after load.
- **MDN — `content-visibility`** (https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility): skip rendering work for off-screen sections with `contain-intrinsic-size`.
- **Three.js manual — How to dispose of objects** (https://threejs.org/docs/#manual/en/introduction/How-to-dispose-of-objects): disposal of geometries/materials/textures/renderer/post-processing retained and extended to lazily created exhibits.
- **WebAssembly use cases** (https://webassembly.org/docs/use-cases/) and **MDN WebAssembly** (https://developer.mozilla.org/en-US/docs/WebAssembly): compute-intensive kernels are the fit; the gate confirmed this portfolio has none hot enough to justify a module.

## 8. What remains large, and why

- **Three.js `kit` chunk 623 KB raw / 153 KB gzip** — tree-shaken Three.js core plus EffectComposer, UnrealBloomPass, OutputPass, RoomEnvironment, RoundedBoxGeometry and the shared GradeShader. It is lazy and not needed for first paint; low tier still downloads it to render the hero/Work scenes in WebGL (it skips executing the composer/RoomEnvironment). Splitting post-processing addons into a separate chunk or dropping bloom on balanced would reduce transfer further for low-tier/no-WebGL devices, at the cost of extra chunk wiring; a CSS-only static mode for software renderers is the next lever if desired.
- **App JS 343 KB raw / 105 KB gzip** — React 19 + all UI components + both EN and AR dictionaries (shipped together so the language switch is instant and works offline). Splitting locale dictionaries would save ~15–25 KB gzip for single-language visitors at the cost of a fetch on switch.
- **CSS 118 KB raw / 22.6 KB gzip** — one page, bilingual, with many responsive/quality overrides. Gzip is efficient; it is no longer render-blocking. Further reduction would need pruning legacy/unused selectors.
- **Fonts 251 KB total** — already WOFF2-only and subsetted per script; the largest files are variable fonts (Archivo wdth 90 KB, Aref Ruqaa arabic 46 KB, JetBrains Mono 40 KB). Static instances or custom glyph subsets could shave more but risk Arabic coverage/weights; `font-display: swap` keeps text visible during load.
- **OG image 68.5 KB JPEG** — only fetched by social crawlers; not a first-paint asset. `docs/screenshots` (~39 MB of QA PNGs) lives in the repo for documentation, is not deployed by Pages, and is never loaded by the site.

## 9. Files changed

`index.html`, `vite.config.ts`, `package.json`, `src/main.tsx`, `src/App.tsx`, `src/components/Chrome.tsx`, `src/components/Work.tsx`, `src/components/Work.module.css`, `src/i18n/index.tsx`, `src/i18n/ui.en.ts`, `src/i18n/ui.ar.ts`, `src/three/CoreScene.ts`, `src/three/WorkScene.ts`, `src/three/kit.ts`, new `src/perf/quality.ts`, `src/styles/fonts.css`, `src/styles/perf.css`, `src/assets/fonts/*.woff2`, `scripts/build-sw.mjs`, `scripts/check-dist.mjs`, `public/og-image.jpg` (replaces `public/og-image.png`), docs.
