import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useI18n } from '../i18n';
import { hasWebGL } from '../perf/quality';
import type { WorkScene } from '../three/WorkScene';
import styles from './Work.module.css';

type ScrollWindow = Window & {
  __scrollToY?: (y: number, opts?: unknown) => void;
  __lenis?: { scrollTo?: (target: number, opts?: unknown) => void };
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export default function Work() {
  const { ui, content, locale } = useI18n();
  const projects = content.projects;
  const rootRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<WorkScene | null>(null);
  const jumpRef = useRef<(index: number, opts?: { hash?: boolean; immediate?: boolean }) => void>(() => {});
  const viewRef = useRef({ active: 0, local: 0, progress: 0 });
  const reducedRef = useRef(false);
  const failedRef = useRef(false);
  const [view, setView] = useState({ active: 0, local: 0, progress: 0 });
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);
  const activeIndex = Math.max(0, Math.min(projects.length - 1, view.active));
  const activeProject = projects[activeIndex];

  // reveal intro block with a local observer (App may also add .is-in globally; both are idempotent)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        }
      },
      { rootMargin: '18% 0px 18% 0px', threshold: 0.01 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Load the Work WebGL chunk + build the stage only when the section is approaching the viewport.
  // On first visit this keeps two 3D engines (and six exhibits) off the critical path entirely.
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '70% 0px 70% 0px', threshold: 0.01 }
    );
    io.observe(wrapper);
    return () => io.disconnect();
  }, []);

  // mount the WebGL stage (fall back to a CSS specimen if WebGL cannot start)
  useEffect(() => {
    if (!near) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !stage || !wrapper) return;
    // Guard BEFORE importing Three.js: without WebGL2 we render the CSS specimen and download 0 KB of Three.
    if (!hasWebGL()) {
      failedRef.current = true;
      setFailed(true);
      if (canvas.dataset) canvas.dataset.webgl = 'failed';
      return;
    }
    let cancelled = false;
    let scene: WorkScene | null = null;
    import('../three/WorkScene')
      .then(async (mod) => {
        if (cancelled) return;
        try {
          const created = await mod.WorkScene.create({
            canvas,
            wrapper,
            stage,
            onFail: () => {
              if (failedRef.current) return;
              failedRef.current = true;
              setFailed(true);
            },
          });
          if (cancelled) {
            created.dispose();
            return;
          }
          scene = created;
          sceneRef.current = scene;
          const v = viewRef.current;
          scene.setView(v.active, v.local, v.progress);
        } catch (err) {
          console.warn('[Work] WebGL unavailable - using the static specimen fallback.', err);
          failedRef.current = true;
          setFailed(true);
          if (canvas.dataset) canvas.dataset.webgl = 'failed';
        }
      })
      .catch((err) => {
        console.warn('[Work] WebGL chunk failed to load - using the static specimen fallback.', err);
        failedRef.current = true;
        setFailed(true);
        if (canvas.dataset) canvas.dataset.webgl = 'failed';
      });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      scene = null;
    };
  }, [near]);

  // scroll mapping, anchors, keyboard, rail jumps
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const stage = stageRef.current;
    if (!wrapper || !stage) return;

    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    reducedRef.current = !!mq?.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reducedRef.current = e.matches;
    };
    mq?.addEventListener?.('change', onMq);

    let raf = 0;
    let lock: { active: number; local: number; targetY: number; until: number } | null = null;
    let tInitial = 0;
    let tRetry = 0;

    const setViewNow = (next: { active: number; local: number; progress: number }) => {
      const prev = viewRef.current;
      viewRef.current = next;
      sceneRef.current?.setView(next.active, next.local, next.progress);
      if (
        next.active !== prev.active ||
        Math.abs(next.local - prev.local) > 0.004 ||
        Math.abs(next.progress - prev.progress) > 0.004
      ) {
        setView(next);
      }
    };

    const measure = () => {
      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 844;
      const total = Math.max(1, wrapper.offsetHeight - vh);
      const progress = clamp01(-rect.top / total);
      const seg = progress * 6;
      const active = Math.min(5, Math.floor(seg));
      const local = clamp01(seg - active);
      if (lock) {
        const reachedTarget = Math.abs(window.scrollY - lock.targetY) < 3;
        if (reachedTarget || performance.now() > lock.until) {
          lock = null;
        } else {
          setViewNow({ active: lock.active, local: lock.local, progress });
          return;
        }
      }
      setViewNow({ active, local, progress });
    };

    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };

    const jump = (index: number, opts: { hash?: boolean; immediate?: boolean } = {}) => {
      const i = Math.max(0, Math.min(projects.length - 1, index));
      const vh = window.innerHeight || document.documentElement.clientHeight || 844;
      const max = Math.max(1, wrapper.offsetHeight - vh);
      const top = window.scrollY + wrapper.getBoundingClientRect().top;
      const targetY = Math.max(0, Math.round(top + ((i + 0.08) / 6) * max));
      const sw = window as ScrollWindow;
      const immediate = !!opts.immediate || reducedRef.current;
      if (immediate) {
        try {
          sw.__lenis?.scrollTo?.(targetY, { immediate: true, force: true });
        } catch {
          /* noop */
        }
        window.scrollTo(0, targetY);
      } else if (typeof sw.__scrollToY === 'function') {
        sw.__scrollToY(targetY);
      } else if (sw.__lenis && typeof sw.__lenis.scrollTo === 'function') {
        sw.__lenis.scrollTo(targetY, { duration: 1.15 });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      if (opts.hash !== false) {
        try {
          history.replaceState(null, '', window.location.pathname + window.location.search + '#project-' + projects[i].id);
        } catch {
          /* noop */
        }
      }
      const next = { active: i, local: 0.08, progress: (i + 0.08) / 6 };
      viewRef.current = next;
      sceneRef.current?.setView(i, 0.08, next.progress);
      setView(next);
      if (!immediate) {
        lock = { active: i, local: 0.08, targetY, until: performance.now() + 1800 };
      }
      schedule();
    };
    jumpRef.current = jump;

    const onScroll = () => schedule();
    const onResize = () => schedule();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    const onHash = () => {
      const h = location.hash || '';
      if (!h.startsWith('#project-')) return;
      const id = h.slice('#project-'.length);
      const idx = projects.findIndex((p) => p.id === id);
      if (idx >= 0) jump(idx, { hash: false, immediate: reducedRef.current });
    };
    window.addEventListener('hashchange', onHash);

    // capture clicks on any #project-* anchor in the page (intro index, Stack links, ...)
    // so App's generic anchor handler does not try to find a scroll target itself.
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || typeof t.closest !== 'function') return;
      const a = t.closest('a[href^="#project-"]') as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (!href.startsWith('#project-')) return;
      const id = href.slice('#project-'.length);
      const idx = projects.findIndex((p) => p.id === id);
      if (idx < 0) return;
      e.preventDefault();
      e.stopPropagation();
      jump(idx, { hash: true });
    };
    document.addEventListener('click', onClick, true);

    // left / right arrows move between specimens while the stage is pinned
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const t = e.target as Element | null;
      if (
        t &&
        typeof t.closest === 'function' &&
        t.closest('input, textarea, select, [contenteditable="true"], [role="dialog"][aria-modal="true"], dialog[open]')
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"], dialog[open]')) return;
      const r = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (!(r.top <= 2 && r.bottom >= vh - 2)) return;
      const cur = viewRef.current.active;
      // Follow the reading direction: in RTL, ArrowLeft advances to the next specimen.
      const rtl = document.documentElement.dir === 'rtl';
      const step = e.key === 'ArrowRight' ? 1 : -1;
      const next = Math.max(0, Math.min(projects.length - 1, cur + step * (rtl ? -1 : 1)));
      if (next === cur) return;
      e.preventDefault();
      jump(next, { hash: true });
    };
    window.addEventListener('keydown', onKey);

    // initial deep link (#project-<id>)
    const applyInitialHash = () => {
      const h = location.hash || '';
      if (!h.startsWith('#project-')) return;
      const id = h.slice('#project-'.length);
      const idx = projects.findIndex((p) => p.id === id);
      if (idx >= 0) jump(idx, { hash: false, immediate: true });
    };
    if ((location.hash || '').startsWith('#project-')) {
      // Wait for the preloader to release the scroll lock before applying a deep link,
      // otherwise the browser refuses to scroll while the first paint is still covered.
      let tries = 0;
      const attemptDeepLink = () => {
        if (!(location.hash || '').startsWith('#project-')) return;
        if (document.querySelector('.site.is-booted')) {
          tRetry = window.setTimeout(() => {
            if ((location.hash || '').startsWith('#project-') && window.scrollY < 8) applyInitialHash();
          }, 350);
          return;
        }
        if (tries++ < 60) tRetry = window.setTimeout(attemptDeepLink, 120);
      };
      tInitial = window.setTimeout(attemptDeepLink, 220);
    }

    measure();
    schedule();
    const settle = window.setTimeout(() => {
      if (lock === null) measure();
    }, 350);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKey);
      mq?.removeEventListener?.('change', onMq);
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(tInitial);
      window.clearTimeout(tRetry);
      window.clearTimeout(settle);
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.refreshDirection?.();
  }, [locale]);

  const handleRail = useCallback((index: number) => {
    jumpRef.current(index, { hash: true });
  }, []);

  return (
    <div ref={rootRef} className={styles.root}>
      <section id="work" className={styles.intro} data-work-intro aria-labelledby="work-heading">
        <div className={styles.introBackdrop} aria-hidden="true" />
        <div className={styles.introGrid} aria-hidden="true" />
        <div className={styles.introMark} aria-hidden="true">
          <span className={styles.introMarkText}>{ui.work.markLeft}</span>
          <span className={styles.introMarkRule} />
          <span className={styles.introMarkText}>{ui.work.markRight}</span>
        </div>
        <div className={'container ' + styles.introInner}>
          <div className={styles.introCopy}>
            <p className="eyebrow" data-reveal>
              {ui.work.eyebrow}
            </p>
            <h2 id="work-heading" className={styles.title} data-reveal style={{ '--reveal-delay': '80ms' } as CSSProperties}>
              <span className={styles.titleLine}>{ui.work.titleLead}</span>
              <span className={styles.titleLine + ' ' + styles.titleAccent}>{ui.work.titleAccent}</span>
            </h2>
            <p className={styles.lede} data-reveal style={{ '--reveal-delay': '160ms' } as CSSProperties}>{ui.work.lede}</p>
            <div className={styles.footnoteRow} data-reveal style={{ '--reveal-delay': '220ms' } as CSSProperties}>
              <span className={styles.footnoteMark} aria-hidden="true">
                ※
              </span>
              <p className={styles.footnote}>{ui.work.footnote}</p>
            </div>
            <div className={styles.hint} data-reveal style={{ '--reveal-delay': '280ms' } as CSSProperties}>
              <span className={styles.hintIcon} aria-hidden="true">
                <span className={styles.hintArrow}>↓</span>
              </span>
              <span>{ui.work.hintScroll}</span>
              <span className={styles.hintSlash} aria-hidden="true">
                /
              </span>
              <span className={styles.hintIcon} aria-hidden="true">
                <span className={styles.hintDrag}>↔</span>
              </span>
              <span>{ui.work.hintDrag}</span>
            </div>
          </div>

          <aside className={styles.index} aria-label={ui.work.indexAria}>
            <div className={styles.indexHead} data-reveal style={{ '--reveal-delay': '120ms' } as CSSProperties}>
              <span>{ui.work.index}</span>
              <span className={styles.indexHeadDim}>{ui.work.indexDim}</span>
            </div>
            <ol className={styles.indexList}>
              {projects.map((p, i) => (
                <li key={p.id}>
                  <a
                    href={'#project-' + p.id}
                    className={styles.indexRow}
                    style={{ '--accent': p.accent, '--reveal-delay': String(140 + i * 55) + 'ms' } as CSSProperties}
                    data-index-jump={p.id}
                    data-reveal
                  >
                    <span className={styles.rowNo}>{p.index}</span>
                    <span className={styles.rowMain}>
                      <span className={styles.rowName}>{p.name}</span>
                      <span className={styles.rowCat}>{p.category}</span>
                    </span>
                    <span className={styles.rowArrow} aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            <p className={styles.indexFoot} data-reveal style={{ '--reveal-delay': '520ms' } as CSSProperties}>
              <span className={styles.indexFootDot} aria-hidden="true" />
              {ui.work.indexFoot}
            </p>
          </aside>
        </div>
      </section>
      <div ref={wrapperRef} className={styles.wrapper} data-work-wrapper>
        <div
          ref={stageRef}
          className={styles.stage}
          data-active={view.active}
          data-exhibit={activeProject.exhibit}
          data-webgl={failed ? 'failed' : 'ok'}
          aria-label={ui.work.stageAria}
          style={{ '--accent': activeProject.accent } as CSSProperties}
        >
          <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

          <div className={styles.fallback} data-testid="work-fallback" aria-hidden="true">
            <div
              className={styles.fallbackGlow}
              style={{ background: 'radial-gradient(circle at 68% 46%, ' + activeProject.accent + '55, transparent 58%)' }}
            />
            <div className={styles.fallbackHex} style={{ color: activeProject.accent }} />
            <div className={styles.fallbackNum}>{activeProject.index}</div>
            <div className={styles.fallbackText}>
              <span className={styles.fallbackLabel}>{ui.work.fallbackLabel}</span>
              <span className={styles.fallbackNote}>
                {ui.work.fallbackNote}
              </span>
            </div>
          </div>

          <div className={styles.fx} aria-hidden="true" />
          <div className={styles.scrim} aria-hidden="true" />

          <header className={styles.hud} aria-hidden="true">
            <div className={styles.hudLeft}>
              <span className={styles.hudSection}>{ui.work.hudSection}</span>
              <span className={styles.hudDivider} />
              <span className={styles.hudCount}>
                {ui.work.hudSpecimen} <span className={styles.hudCountNum}>{pad2(view.active + 1)}</span> / 06
              </span>
            </div>
            <div className={styles.artifact} key={activeProject.id}>
              <span className={styles.artifactLabel}>
                <span
                  className={styles.artifactDot}
                  style={{ background: activeProject.accent, boxShadow: '0 0 12px ' + activeProject.accent }}
                />
                {activeProject.artifactLabel}
              </span>
              <span className={styles.artifactSub} dir="auto">{activeProject.artifactSub}</span>
            </div>
          </header>
          <div className={styles.panels}>
            {projects.map((p, i) => {
              const isActive = i === view.active;
              return (
                <article
                  key={p.id}
                  id={'project-' + p.id}
                  className={styles.panel}
                  data-project={p.id}
                  data-exhibit={p.exhibit}
                  data-active={isActive}
                  aria-hidden={!isActive}
                  aria-labelledby={'work-title-' + p.id}
                  style={{ '--accent': p.accent, '--accent-soft': p.accentSoft } as CSSProperties}
                >
                  <div className={styles.panelInner}>
                    <div className={styles.head} data-stagger style={{ '--d': '40ms' } as CSSProperties}>
                      <span className={styles.bigIndex} aria-hidden="true">
                        {p.index}
                      </span>
                      <div className={styles.headMeta}>
                        <span className={styles.fig}>
                          {p.figure} <span className={styles.figDim}>/ {p.year}</span>
                        </span>
                        <span className={styles.cat}>{p.category}</span>
                      </div>
                      <span className={styles.headLayer}>
                        <span className={styles.layerDot} aria-hidden="true" />
                        {ui.layerShort[p.stackLayer as keyof typeof ui.layerShort] ?? p.stackLayer}
                      </span>
                    </div>
                    <h3 className={styles.title} id={'work-title-' + p.id} data-stagger style={{ '--d': '90ms' } as CSSProperties}>
                      <span className={styles.titleName}>{p.name}</span>
                      <span className={styles.titleAccent + (locale === 'ar' && p.id === 'quantum' ? ' latin-serif' : '')}>{p.nameAccent}</span>
                    </h3>
                    <p className={styles.hook} data-stagger style={{ '--d': '140ms' } as CSSProperties}>
                      {p.hook}
                    </p>
                    <p className={styles.desc} data-stagger style={{ '--d': '190ms' } as CSSProperties}>
                      {p.description}
                    </p>
                    <ul className={styles.metrics} data-stagger style={{ '--d': '240ms' } as CSSProperties}>
                      {p.metrics.map((m) => (
                        <li key={m.label} className={styles.metric}>
                          <bdi className={styles.metricValue}>{m.value}</bdi>
                          <span className={styles.metricLabel}>{m.label}</span>
                        </li>
                      ))}
                    </ul>
                    <ul className={styles.tags} data-stagger style={{ '--d': '290ms' } as CSSProperties}>
                      {p.tags.map((t) => (
                        <li key={t} className={styles.tag}>
                          {t}
                        </li>
                      ))}
                    </ul>
                    <div className={styles.links} data-stagger style={{ '--d': '330ms' } as CSSProperties}>
                      {p.links.map((l, li) => (
                        <a
                          key={l.href}
                          className={li === 0 ? styles.link + ' ' + styles.linkPrimary : styles.link}
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-project-link={p.id}
                        >
                          <span>{l.label}</span>
                          <span className={styles.linkArrow} aria-hidden="true">
                            ↗
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className={styles.railWrap}>
            <nav className={styles.rail} aria-label={ui.work.railAria}>
              {projects.map((p, i) => {
                const isActive = i === view.active;
                const fill = isActive ? Math.round(clamp01(view.local) * 100) : i < view.active ? 100 : 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={styles.railBtn}
                    data-rail={p.id}
                    data-current={isActive ? 'true' : 'false'}
                    aria-label={ui.work.inspect + ' ' + p.name + ': ' + p.hook}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => handleRail(i)}
                    style={{ '--seg-accent': p.accent } as CSSProperties}
                  >
                    <span className={styles.railTrack} aria-hidden="true">
                      <span className={styles.railFill} style={{ width: fill + '%' }} />
                    </span>
                    <span className={styles.railLabel}>
                      <span className={styles.railNo}>{p.index}</span>
                      <span className={styles.railName}>{ui.work.railLabels[p.id as keyof typeof ui.work.railLabels] ?? p.name}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <p className={styles.srOnly} aria-live="polite">
            {ui.work.srPrefix} {pad2(view.active + 1)} {ui.work.of} 06: {activeProject.name} — {activeProject.category}
          </p>
        </div>
      </div>
    </div>
  );
}
