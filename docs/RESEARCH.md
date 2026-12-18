# Research notes — how BARE METAL was built

> A public summary of the working research dossiers compiled for this project (December 2026). The raw dossiers and third-party captures are kept local and are not published.

## 1. Identity — who the site is about

Primary sources used: the GitHub profile and API (`https://github.com/midhatn`), X / Twitter (`https://x.com/MidhatNashar`), Hugging Face (`https://huggingface.co/MidhatN`), ORCID (`0000-0003-0847-1598`), the UQU public profile, **LinkedIn (read directly on the owner's logged-in profile, 16 Dec 2026)**, Zenodo/OpenAlex, and public search indexes. Verified facts only; anything uncertain was either left out or phrased conservatively. No public email was found, so none is shown.

- **Who:** Midhat Nashar — computer engineering master's student at Umm Al-Qura University (Makkah, started Aug 2026); based in Jeddah, Saudi Arabia. LinkedIn headline: *Electronics & Systems Engineer · Technical Project Delivery · RF, SDR & Mission-Critical Communications · PMP Candidate*.
- **Experience (verified directly on the owner's logged-in LinkedIn profile, 16 Dec 2026):** **Electronics Engineer – C3 Systems**, Advanced Electronics Support Services Co. (AESSCO), Jeddah — full-time, **Sep 2022 – Sep 2026** (4 yrs 1 mo, on-site). Earlier at **TRYSL TECH**, Thuwal — Electronics Engineer II (Acting TCAD Team Lead), Apr–Aug 2022; Electronics Engineer III (R&D), Nov 2021–Apr 2022; R&D Engineer (Trainee), Jun–Nov 2021. Also Assistant Mentor at Mawhiba (2021–22), a Data Analyst Nanodegree (Udacity, 2020), General Assembly Software Engineering Immersive (2019), Draper University Hero Training (2019) and Misk Foundation Associate Fellow (2018–20). Client/military details and appreciation letters from LinkedIn are intentionally not republished; no employer contact details or work email are published.
- **GitHub:** midhatn — 210 public repositories at the time of writing (26 original, 184 forks kept as a reading list), 6 pinned repositories. The three original repos added after the initial research pass are this portfolio, the profile README and `dsh-cua-linux`.
- **X:** https://x.com/MidhatNashar — joined 2011; bio tags: telecom, quantum computing, computational physics, electronics, nanofabrication, software engineering, XAI, deep learning.
- **Hugging Face:** three model releases (Qwen4-35B-A3B-HexagonV81, Qwen3.8-27B-V100-FP6-Diamond, Diamond-v3).
- **Portrait:** the illustrated avatar used on GitHub and X; no real photograph was public.

## 2. Project fact-check

All 23 original project repositories at the time of research were reviewed (plus this portfolio, the profile README and `dsh-cua-linux`, which now bring the original public count to 26). The six featured builds and eleven archive entries were checked against their READMEs, release notes, test records and — for Phoenix — its own forensic audit. Guardrails applied on the site:

| Project | What the site says | What it deliberately avoids |
| --- | --- | --- |
| **Harmony** | 55.48B params on Snapdragon Hexagon; 151.9 tok/s warm prefill on solo NPU (**self-measured**); 963/963 host tests; 129 verified devices | “world record”, “first”, independent-verification language |
| **voltasm** | 2.06 MiB static ELF; 204 hand-assembled Volta SASS kernels; zero C/libc/CUDA/cuBLAS/NCCL; 1–2 V100s | anything not backed by the README/release |
| **Phoenix** | FIPS 202/203/204 on AMD XDNA1 NPU tiles; 857-case suite **self-reported**; public forensic audit quarantines 2 of 42 milestones; described as “with receipts” | “100% certified”, “silicon-validated”, “fully device-resident”, the stale Zenodo DOI, “851/851” |
| **Quantum Metal Palace** | Open-source AWS Palace renderer plugin for Qiskit Metal + pyEPR; 4 formulations; Nedelec order 1–4; AMR; lossy TLS; CPU/GPU MPI | unsupported performance claims |
| **Erdős #415** | 7,778 lines / 9 modules; 0 `sorry`; 0 `native_decide`; standard axioms only; formalizes all three questions; credits Erdős (1936), Pollack–Pomerance–Trevino (2013) and Chojecki (2026) | “proved Erdős #415” as original mathematics |
| **Supercharged Shortest Paths** | 7.998 ms for 1M edges, 4.33× vs optimized C++ Dijkstra on Ryzen 9 7940HS (**self-measured**); beats RTX 4070 **C-HD** to 200K edges; notes a tuned GPU Δ-stepping still wins raw latency at 100K | unqualified “beats an RTX 4070” |

A line in the Work intro states plainly that figures come from the public READMEs, are author-measured/self-reported and were not independently reproduced, and that the 3D specimens are procedural illustrations rather than solver output. Archive entries for the 2019–2023 projects are intentionally lightly described; forks are never presented as original work.

## 3. Experience research — what the best 3D portfolios do

Reviewed 30+ live references across Awwwards / SOTD winners, Codrops, Three.js showcases, Godly, Lapa Ninja, Land-book and notable developer portfolios. Working notes and screenshots are kept locally; key takeaways:

- **Concept-first beats effect-first.** Recent award-winning portfolios are *diegetic* — the interface belongs to the world (an operating system, a building, a specimen lab) rather than slapping generic neon WebGL behind a resume. Examples studied: Yogi Suria's “One Thread”, Andrey Solin's point-cloud chapters, Georgi Valkov's 1-bit dithered corridor, Krupowies' boot-counter entrance, Artem Aleksandrov's iPad lock-screen portfolio, Ennis Zhuang's point-cloud “E”, plus established references like Bruno Simon, Active Theory and Lusion.
- **Weight is a choice.** Winners shipped at 156 KB–2.2 MB with 0 third parties, while heavy counterparts ran 7–12 MB. This build uses self-hosted fonts, procedural 3D (no HDRI/video/stock imagery), no analytics, and no third-party scripts.
- **One idea, carried through.** We adapted the “die shot / bare metal” direction: hero silicon package you can delid → exploded five-layer stack → six specimens → paper archive/about → signal/contact. Every section maps back to Midhat's real throughline: building from the silicon up.
- **Interaction with a reason.** Lift-the-lid hero, orbitable exploded stack, scroll-driven exhibits with a specimen rail, hoverable archive with preview card, and a working terminal shell (`whoami`, `ls`, `open harmony`, `goto contact`, `sudo`).
- **Craft details that read as “designed”:** oversized Archivo Expanded display type, Instrument Serif italic accents, JetBrains Mono field notes, film grain, custom cursor, preloader, live Riyadh clock, scroll progress, magnetic micro-motion, and an ivory editorial interlude for contrast.
- **The “machine HUD” idea** (chapter counters, mono annotations, `FIG. 01`, specimen rail, REV 26) is borrowed from technical documentation and die-shot culture rather than generic portfolio UI.
- **Accessibility and resilience:** semantic DOM panels for every 3D exhibit, keyboard-operable tabs/terminal/menu, focus-visible rings, `prefers-reduced-motion`, WebGL fallbacks, and static SEO metadata/OG image.

## 4. Deployment research

- GitHub Pages user site: repository **`midhatn.github.io`** → served at **https://midhatn.github.io/**. A relative Vite `base` makes the same build portable to a project subpath too.
- Deploy via official Actions: `actions/configure-pages@v5` + `actions/upload-pages-artifact@v4` + `actions/deploy-pages@v4`, with `pages: write`, `id-token: write`, and a `github-pages` environment.
- GitHub Pages is static: no server runtime needed; all interactivity ships client-side. 1 GB site / 100 GB monthly soft bandwidth limits are far above this build's footprint.
- Custom domain optionally via `public/CNAME` + DNS; update `site.url` and absolute OG/canonical URLs.

## 5. Design & engineering references

- Type & motion: Archivo Variable (Omnibus-Type), Instrument Serif (Instrument), JetBrains Mono (JetBrains) — plus **Alexandria Variable** and **Aref Ruqaa** for the Arabic edition — all OFL, self-hosted through Fontsource.
- Stack: React 19, TypeScript, Vite 8, Three.js r187 (procedural geometry, canvas textures, custom grade pass, `UnrealBloomPass`), Lenis 1.3.
- Inspiration hub links: [Awwwards](https://www.awwwards.com/), [Codrops](https://tympanus.net/codrops/), [Three.js](https://threejs.org/), [Godly](https://godly.website/), [Lapa Ninja](https://www.lapa.ninja/), [Bruno Simon](https://bruno-simon.com/), [Active Theory](https://activetheory.net/), [Lusion](https://lusion.co/).
- Project sources: https://github.com/midhatn (all repositories public at time of writing).

## 6. Bilingual edition — English / العربية

- **Languages:** English and Arabic — the two languages of the owner's public presence and audience. Arabic-first for `ar*` device locales, English fallback for every other locale; a persistent manual switcher (header globe pill + mobile-menu language row) overrides detection, and `?lang=` makes either edition shareable. The choice is stored in `localStorage['baremetal.lang']`, reflected in `<html lang dir>`, document title/description/OG/Twitter meta, and exposed to crawlers via `hreflang` links and sitemap alternates.
- **Typography:** **Alexandria Variable** (geometric Arabic sans, pairs with Archivo Expanded) for display/body, **Aref Ruqaa** (calligraphic Ruqaa, in gold) as the Arabic counterpoint to Instrument Serif italic; JetBrains Mono stays on numerals/HUD and Arabic labels fall back to Alexandria. Arabic runs with zero letter-spacing and taller line-heights; the hero was re-fitted after measurement (compact inline-block accent line so the CTA and stat strip stay in the first viewport).
- **RTL direction:** every section is mirrored in CSS — nav, hero, stack, Work panels/rail/scrim, archive, about, contact, footer, scroll progress. `WorkScene` mirrors its camera view offset so each exhibit moves to the left when its copy moves right, and switching language while a specimen is open updates layout and camera live (`refreshDirection()`). The terminal stays LTR like a real shell with Arabic output isolated per line (`dir=auto`); keyboard arrows follow the reading direction.
- **Bidi correctness:** metric values, hero stat values and social handles use `<bdi>`; HUD artifact sub-lines use `dir=auto`; Latin/unit tokens (`7.46 Msps`, `10 TOPS`, `2.06 MiB`, `7.998 ms`, `4.33×`, `FIPS 202 (SHA-3/SHAKE)` etc.) are wrapped in Unicode directional isolates inside Arabic prose; year ranges (`2021–22`, `2021–2022`) are isolated so they never reverse; non-breaking word joiners keep `ML-KEM`/`ML-DSA`/`SHA-3` intact.
- **Verification:** locale matrix (`ar-SA`, `ar-EG` → `ar`; `en-US`, `en-GB`, `fr-FR` → `en`), switcher + reload persistence + `?lang=` override, live switch on a Work panel (EN→AR→EN, arrows, rail, hash + query preserved), `/?lang=ar#project-erdos` and `/#project-quantum` deep links, Arabic archive filters (11 rows: 1+1+1+3+5) and terminal (`help`, `ls`, `whoami`, `sudo`, `open paths`, `goto contact` etc.), plus full desktop 1440×900 and mobile 390×844 RTL walkthroughs with zero horizontal overflow and zero console errors; English regression pass.
