import { useCallback, useEffect, useRef, useState } from 'react';
import type Lenis from 'lenis';
import { site } from './data/site';
import { useI18n } from './i18n';
import type { CoreSceneHandle } from './three/CoreScene';
import { getQualityConfig, hasWebGL } from './perf/quality';
import { Icon, MobileMenu, Nav, Preloader, Terminal, Ticker, useClock } from './components/Chrome';
import StackSection from './components/StackSection';
import Editorial from './components/Editorial';
import Finale from './components/Finale';
import Work from './components/Work';

type Win = Window & {
  __lenis?: Lenis;
  __scrollToY?: (y: number, opts?: { immediate?: boolean }) => void;
  __openTerminal?: () => void;
};

export default function App() {
  const [booted, setBooted] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lidOpen, setLidOpen] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coreRef = useRef<CoreSceneHandle | null>(null);
  const time = useClock();
  const { ui, content } = useI18n();
  const reducedRef = useRef(false);

  const scrollToY = useCallback((y: number, opts?: { immediate?: boolean }) => {
    const w = window as Win;
    if (w.__lenis) w.__lenis.scrollTo(y, { duration: 1.15, immediate: opts?.immediate });
    else window.scrollTo({ top: y, behavior: opts?.immediate ? 'auto' : 'smooth' });
  }, []);

  // Native scroll + lazy Lenis (only on high/balanced tiers): weak devices and reduced-motion
  // users skip the extra rAF loop and scroll hijacking entirely.
  useEffect(() => {
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const w = window as Win;
    const reduced = reducedRef.current;
    const q = getQualityConfig();
    let lenis: Lenis | null = null;
    let raf = 0;
    let disposed = false;
    if (!reduced && q.lenis) {
      import('lenis')
        .then(({ default: LenisCtor }) => {
          if (disposed) return;
          lenis = new LenisCtor({ lerp: 0.09, wheelMultiplier: 0.95, touchMultiplier: 1.5, smoothWheel: true });
          w.__lenis = lenis;
          if (document.body.classList.contains('is-locked')) lenis.stop();
          const loop = (t: number) => { lenis?.raf(t); raf = requestAnimationFrame(loop); };
          raf = requestAnimationFrame(loop);
        })
        .catch(() => {
          /* native scrolling stays active */
        });
    }
    w.__scrollToY = (y, opts) => {
      if (w.__lenis) w.__lenis.scrollTo(y, { duration: 1.15, immediate: opts?.immediate });
      else window.scrollTo({ top: y, behavior: opts?.immediate || reduced ? 'auto' : 'smooth' });
    };
    w.__openTerminal = () => setTerminalOpen(true);

    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      const a = t?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      if (href.startsWith('#project-')) return; // Work.tsx owns these
      e.preventDefault();
      setMenuOpen(false);
      setTerminalOpen(false);
      if (href === '#top') { w.__scrollToY?.(0); return; }
      const el = document.querySelector<HTMLElement>(href);
      if (el) w.__scrollToY?.(Math.max(0, el.getBoundingClientRect().top + window.scrollY - 14));
    };
    document.addEventListener('click', onClick);
    return () => {
      disposed = true;
      document.removeEventListener('click', onClick);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      delete w.__lenis;
      delete w.__scrollToY;
      delete w.__openTerminal;
    };
  }, []);

  // initial hash: non-project anchors scroll directly; project deep links fall back to the Work anchor
  useEffect(() => {
    if (!booted || !location.hash) return;
    const hash = location.hash;
    const id = window.setTimeout(() => {
      if (hash.startsWith('#project-')) {
        if (window.scrollY < 60) {
          const a = document.querySelector<HTMLAnchorElement>('a[href="' + hash + '"]');
          a?.click();
        }
        return;
      }
      if (hash === '#top') { scrollToY(0, { immediate: true }); return; }
      const el = document.querySelector<HTMLElement>(hash);
      if (el) scrollToY(Math.max(0, el.getBoundingClientRect().top + window.scrollY - 14), { immediate: true });
    }, 1100);
    return () => window.clearTimeout(id);
  }, [booted, scrollToY]);

  // hero WebGL — lazily imported after boot so Three.js never blocks first paint or interactivity
  useEffect(() => {
    if (!booted) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Guard BEFORE any Three.js import: without WebGL2 the hero stays on its CSS gradient and downloads 0 KB of Three.
    if (!hasWebGL()) {
      canvas.closest('.hero__canvas')?.classList.add('is-fallback');
      return;
    }
    let cancelled = false;
    let handle: CoreSceneHandle | null = null;
    import('./three/CoreScene')
      .then(async (mod) => {
        if (cancelled) return;
        try {
          const created = await mod.createCoreScene(canvas);
          if (cancelled) {
            created?.dispose();
            return;
          }
          handle = created;
          coreRef.current = handle;
          if (!handle) canvas.closest('.hero__canvas')?.classList.add('is-fallback');
        } catch (err) {
          console.warn('[hero] WebGL scene failed to start - using the gradient fallback.', err);
          canvas.closest('.hero__canvas')?.classList.add('is-fallback');
        }
      })
      .catch((err) => {
        console.warn('[hero] WebGL chunk failed to load - using the gradient fallback.', err);
        canvas.closest('.hero__canvas')?.classList.add('is-fallback');
      });
    return () => { cancelled = true; handle?.dispose(); coreRef.current = null; };
  }, [booted]);

  // lock scroll for overlays/preload
  useEffect(() => {
    const locked = !booted || terminalOpen || menuOpen;
    document.body.classList.toggle('is-locked', locked);
    const lenis = (window as Win).__lenis;
    if (lenis) { if (locked) lenis.stop(); else lenis.start(); }
    return () => { document.body.classList.remove('is-locked'); };
  }, [booted, terminalOpen, menuOpen]);

  // keyboard: ⌘K / ~ terminal, Esc closes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((v) => { if (!v) setMenuOpen(false); return !v; });
        return;
      }
      if (e.key === 'Escape') { setTerminalOpen(false); setMenuOpen(false); return; }
      if ((e.key === '~' || e.key === '`') && !terminalOpen) {
        const t = e.target as HTMLElement | null;
        if (t && t.closest('input, textarea, [contenteditable="true"]')) return;
        e.preventDefault(); setTerminalOpen(true); setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [terminalOpen]);

  // reveal-on-scroll for stack section (Editorial and Work own their observers)
  useEffect(() => {
    if (!booted) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>('.stack [data-reveal]:not(.is-in)'));
    if (!els.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }, { rootMargin: '25% 0px 25% 0px', threshold: 0.01 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [booted]);

  // custom cursor — only on capable pointers, and the rAF loop sleeps while the pointer rests
  useEffect(() => {
    if (reducedRef.current || window.matchMedia('(pointer: coarse)').matches || !getQualityConfig().cursor) return;
    const dot = document.querySelector<HTMLElement>('.cursor-dot');
    const ring = document.querySelector<HTMLElement>('.cursor-ring');
    if (!dot || !ring) return;
    let mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my, raf = 0;
    let idleTimer = 0;
    const draw = () => {
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    };
    const loop = () => {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      draw();
      raf = requestAnimationFrame(loop);
      if (Math.abs(mx - rx) + Math.abs(my - ry) < 0.15) {
        cancelAnimationFrame(raf);
        raf = 0;
        rx = mx; ry = my; draw();
      }
    };
    const wake = () => {
      if (!raf) { raf = requestAnimationFrame(loop); }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => { if (raf) { cancelAnimationFrame(raf); raf = 0; rx = mx; ry = my; draw(); } }, 220);
    };
    const move = (e: PointerEvent) => {
      mx = e.clientX; my = e.clientY;
      const t = e.target as HTMLElement | null;
      const hot = !!t?.closest('a, button, [data-cursor], input, [role="tab"]');
      document.documentElement.classList.toggle('cursor-hot', hot);
      wake();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.clearTimeout(idleTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.classList.remove('cursor-hot');
    };
  }, [booted]);

  const onProject = useCallback((id: string) => {
    setTerminalOpen(false);
    window.setTimeout(() => {
      const a = document.querySelector<HTMLAnchorElement>('a[href="#project-' + id + '"]');
      a?.click();
    }, 180);
  }, []);

  // The terminal locks scroll while open; wait for the close effect to release Lenis
  // before smooth-scrolling to the requested section.
  const onNavigate = useCallback((hash: string) => {
    setTerminalOpen(false);
    window.setTimeout(() => {
      const el = hash === '#top' ? null : document.querySelector<HTMLElement>(hash);
      const y = hash === '#top' ? 0 : Math.max(0, (el?.getBoundingClientRect().top ?? 0) + window.scrollY - 14);
      (window as Win).__scrollToY?.(y);
    }, 260);
  }, []);

  const toggleLid = () => {
    const next = coreRef.current?.toggleLid() ?? !lidOpen;
    setLidOpen(next);
  };

  return (
    <div className={'site' + (booted ? ' is-booted' : '')}>
      <a className="skip-link" href="#work">{ui.a11y.skipWork}</a>
      <Preloader onDone={() => setBooted(true)} />
      <div className="grain" aria-hidden="true" />
      <div className="cursor-dot" aria-hidden="true" />
      <div className="cursor-ring" aria-hidden="true" />

      <Nav onTerminal={() => setTerminalOpen(true)} onMenu={() => setMenuOpen((v) => !v)} menuOpen={menuOpen} time={time} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} onTerminal={() => setTerminalOpen(true)} time={time} />

      <main>
        <section id="top" className="hero" aria-labelledby="hero-title">
          <div className="hero__canvas" aria-hidden="true">
            <canvas ref={canvasRef} />
            <div className="hero__fallback" />
          </div>
          <div className="hero__vignette" aria-hidden="true" />
          <div className="hero__inner container">
            <div className="hero__copy">
              <p className="eyebrow hero__eyebrow">{site.name} — {ui.hero.eyebrowRole}</p>
              <h1 id="hero-title" className="hero__title" aria-label={'Bare Metal ' + ui.brand.accent + ' — ' + site.name}>
                <span className="hero__line"><span className="brand-latin">{ui.hero.brand[0]}</span></span>
                <span className="hero__line"><span className="brand-latin">{ui.hero.brand[1]}</span></span>
                <span className="hero__line hero__line--serif"><span className="serif">{ui.hero.accent}</span></span>
              </h1>
              <p className="hero__lede">{ui.hero.lede}</p>
              <div className="hero__actions">
                <a href="#work" className="btn btn--primary"><span>{ui.hero.ctaWork}</span><span className="btn__arrow btn__arrow--down"><Icon name="down" size={15} /></span></a>
                <button className="btn btn--ghost" onClick={() => setTerminalOpen(true)}><Icon name="terminal" size={15} /><span>{ui.hero.ctaShell}</span></button>
              </div>
            </div>
            <aside className="hero__hud" aria-label={ui.hero.hudAria}>
              <div className="hero__fig"><span>{ui.hero.fig}</span><i />{ui.hero.figCore}</div>
              <div className="hero__spec">
                <span>MN—26 / SILICON</span>
                <span>55.48B PARAMS</span>
                <span>8× HVX · 8 MiB VTCM</span>
                <span>HAND-ASSEMBLED</span>
              </div>
              <div className="hero__delid-wrap">
                <span className="hero__delid-line" aria-hidden="true" />
                <button className="hero__delid" onClick={toggleLid} aria-pressed={!lidOpen}>
                  <span className="hero__delid-dot" aria-hidden="true" />
                  <span>{lidOpen ? ui.hero.seal : ui.hero.delid}</span>
                  <span className="hero__delid-key">{ui.hero.clickChip}</span>
                </button>
              </div>
              <div className="hero__badge" aria-hidden="true">
                <svg viewBox="0 0 120 120"><defs><path id="heroRing" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs><text><textPath href="#heroRing">FROM SILICON TO SIGNAL · BARE METAL · </textPath></text></svg>
                <span><Icon name="down" size={15} /></span>
              </div>
            </aside>
          </div>
          <div className="hero__stats container">
            {content.heroStats.map((s, i) => (
              <div className="hero__stat" key={s.label}>
                <bdi className="hero__stat-value">{s.value}<small>+</small></bdi>
                <span className="hero__stat-label">{s.label}</span>
                <span className="hero__stat-no">0{i + 1}</span>
              </div>
            ))}
            <div className="hero__scroll"><span>{ui.hero.scroll}</span><i /></div>
          </div>
        </section>

        <Ticker />
        <StackSection />
        <Work />
        <Editorial />
        <Finale />
      </main>

      <Terminal open={terminalOpen} onClose={() => setTerminalOpen(false)} onNavigate={onNavigate} onProject={onProject} />
    </div>
  );
}
