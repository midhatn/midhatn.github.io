import { useCallback, useEffect, useRef, useState } from 'react';
import { site } from '../data/site';
import { useI18n, type Locale } from '../i18n';
import { getQuality, getQualityConfig, getQualityPref, setQuality } from '../perf/quality';
import type { QualityPref } from '../perf/quality';
import { onMainCssSettled } from '../perf/cssReady';

export function Icon({ name, size = 16 }: { name: 'arrow' | 'down' | 'up' | 'terminal' | 'close' | 'menu' | 'check' | 'globe' | 'chevron'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (name === 'arrow') return <svg {...common}><path d="M3.5 12.5 12.5 3.5M5.5 3.5h7v7" /></svg>;
  if (name === 'down') return <svg {...common}><path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" /></svg>;
  if (name === 'up') return <svg {...common}><path d="M8 13.5v-11M3.5 7 8 2.5 12.5 7" /></svg>;
  if (name === 'terminal') return <svg {...common}><path d="M2.2 3.5h11.6v9H2.2zM4.5 6.5l2 1.8-2 1.8M8 10h2.8" /></svg>;
  if (name === 'close') return <svg {...common}><path d="M3 3l10 10M13 3 3 13" /></svg>;
  if (name === 'menu') return <svg {...common}><path d="M2 5h12M2 11h12" /></svg>;
  if (name === 'check') return <svg {...common}><path d="M2.5 8.5 6 12l7.5-8" /></svg>;
  if (name === 'globe') return <svg {...common}><circle cx="8" cy="8" r="6" /><path d="M2.2 8h11.6M8 2c1.9 1.7 2.8 3.7 2.8 6S9.9 12.3 8 14c-1.9-1.7-2.8-3.7-2.8-6S6.1 3.7 8 2z" /></svg>;
  return <svg {...common}><path d="M4 6l4 4 4-4" /></svg>;
}

export function useClock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', hour12: false });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

function LanguageSwitcher() {
  const { locale, setLocale, ui } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);
  const options: { id: Locale; native: string; code: string }[] = [
    { id: 'en', native: 'English', code: 'EN' },
    { id: 'ar', native: 'العربية', code: 'AR' },
  ];
  return (
    <div className="lang" ref={ref}>
      <button
        type="button"
        className="lang__btn"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ui.lang.aria + ' — ' + (locale === 'ar' ? 'العربية' : 'English')}
        title={ui.lang.aria}
      >
        <Icon name="globe" size={14} />
        <span className="lang__code">{locale === 'ar' ? ui.lang.arShort : ui.lang.enShort}</span>
        <Icon name="chevron" size={11} />
      </button>
      {open && (
        <div className="lang__menu" role="listbox" aria-label={ui.lang.aria}>
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="option"
              aria-selected={locale === o.id}
              className={'lang__opt' + (locale === o.id ? ' is-active' : '')}
              onClick={() => { setLocale(o.id); setOpen(false); }}
            >
              <span className="lang__native" lang={o.id}>{o.native}</span>
              <span className="lang__optcode">{o.code}</span>
              {locale === o.id && <Icon name="check" size={12} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Preloader({ onDone }: { onDone: () => void }) {
  const { ui } = useI18n();
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const finishRef = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const aliveRef = useRef(true);
  const unveiledRef = useRef(false);
  const cssSettledRef = useRef(false);
  const unveil = useCallback(() => {
    if (!aliveRef.current || unveiledRef.current) return;
    unveiledRef.current = true;
    setLeaving(true);
    doneRef.current();
    window.setTimeout(() => { if (aliveRef.current) setGone(true); }, 950);
  }, []);
  const finish = useCallback(() => {
    if (finishRef.current) return;
    finishRef.current = true;
    // Count-up complete (or skipped): only unveil once the main stylesheet is active, or after the safety timeout.
    if (cssSettledRef.current) unveil();
  }, [unveil]);
  const barRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);

  // FOUC gate: begins at mount; settles when index-*.css is active (or errored) or after 3.5 s safety timeout.
  useEffect(() => {
    aliveRef.current = true;
    const stop = onMainCssSettled(() => {
      cssSettledRef.current = true;
      if (finishRef.current) unveil();
    }, 3500);
    return () => {
      aliveRef.current = false;
      stop();
    };
  }, [unveil]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finishRef.current = true;
      if (cssSettledRef.current) unveil();
      return;
    }
    // Ref-driven progress: zero React re-renders during the count-up (the old version re-rendered
    // every frame while the main thread was also compiling shaders).
    const q = getQualityConfig();
    const duration = q.tier === 'low' ? 380 : q.tier === 'balanced' ? 620 : 820;
    const words = ui.preloader.words;
    const paint = (p: number) => {
      if (barRef.current) barRef.current.style.transform = 'scaleX(' + p + ')';
      if (pctRef.current) pctRef.current.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (wordRef.current) wordRef.current.textContent = words[Math.min(words.length - 1, Math.floor(p * words.length))];
    };
    const start = performance.now();
    let raf = 0;
    paint(0);
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      paint(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);
    const skip = () => { if (!finishRef.current) { cancelAnimationFrame(raf); finish(); } };
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, [finish, unveil, ui.preloader.words]);

  if (gone) return null;
  return (
    <div className={'preloader' + (leaving ? ' is-leaving' : '')} role="status" aria-live="polite" aria-label={ui.preloader.aria}>
      <div className="preloader__grid" aria-hidden="true" />
      <div className="preloader__top">
        <span className="preloader__brand">{site.name.toUpperCase()}</span>
        <span className="preloader__meta">{ui.preloader.meta}</span>
      </div>
      <div className="preloader__mid">
        <div className="preloader__mark" aria-hidden="true">
          <svg viewBox="0 0 48 48"><rect x="2" y="2" width="44" height="44" rx="10" fill="none" stroke="currentColor" strokeOpacity=".3" /><path d="M11 34V14l7 10 7-10v20" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M29 34V14l9 20V14" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="40" cy="8" r="2.6" fill="#7fe9ff" /></svg>
        </div>
        <p className="preloader__title"><span className="brand-latin">{ui.preloader.brand}</span> <span className="serif">{ui.brand.accent}</span></p>
        <div className="preloader__bar"><span ref={barRef} /></div>
      </div>
      <div className="preloader__bottom">
        <span className="preloader__status"><i /> <span ref={wordRef}>{ui.preloader.words[0]}</span></span>
        <span className="preloader__pct"><span ref={pctRef}>000</span> <em>/ 100</em></span>
      </div>
      <span className="preloader__skip">{ui.preloader.skip}</span>
    </div>
  );
}

export function Nav({ onTerminal, onMenu, menuOpen, time }: { onTerminal: () => void; onMenu: () => void; menuOpen: boolean; time: string }) {
  const { ui } = useI18n();
  return (
    <header className="nav">
      <div className="nav__inner">
        <a href="#top" className="nav__brand" aria-label={site.name + ' — ' + ui.nav.homeAria}>
          <span className="nav__mark" aria-hidden="true">
            <svg viewBox="0 0 40 40"><rect x="1.5" y="1.5" width="37" height="37" rx="9" fill="none" stroke="currentColor" strokeOpacity=".38" /><path d="M9 28V12l5.5 8 5.5-8v16" fill="none" stroke="currentColor" strokeWidth="2.6" /><path d="M23.5 28V12L32 28V12" fill="none" stroke="currentColor" strokeWidth="2.6" /><circle cx="33.5" cy="7" r="2.2" fill="#7fe9ff" /></svg>
          </span>
          <span className="nav__name"><span className="brand-latin">{site.name}</span><small>Bare Metal</small></span>
        </a>
        <nav className="nav__links" aria-label="Primary">
          <a href="#work">{ui.nav.work}</a>
          <a href="#stack">{ui.nav.stack}</a>
          <a href="#archive">{ui.nav.archive}</a>
          <a href="#about">{ui.nav.about}</a>
          <a href="#contact">{ui.nav.contact}</a>
        </nav>
        <div className="nav__tools">
          <span className="nav__time"><i /> {ui.nav.timezone} {time || '--:--'}</span>
          <LanguageSwitcher />
          <button className="nav__shell" onClick={onTerminal} aria-label={ui.nav.shellAria}>
            <Icon name="terminal" size={14} /><span>{ui.nav.shell}</span><kbd>⌘K</kbd>
          </button>
          <button className="nav__burger" onClick={onMenu} aria-label={menuOpen ? ui.nav.menuClose : ui.nav.menuOpen} aria-expanded={menuOpen}>{menuOpen ? <Icon name="close" size={18} /> : <Icon name="menu" size={18} />}</button>
        </div>
      </div>
    </header>
  );
}

export function Ticker() {
  const { content } = useI18n();
  const items = [...content.tickerItems, ...content.tickerItems];
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker__track">
        {items.map((t, i) => (
          <span className="ticker__item" key={i}>{t}<i>✦</i></span>
        ))}
      </div>
    </div>
  );
}

export function MobileMenu({ open, onClose, onTerminal, time }: { open: boolean; onClose: () => void; onTerminal: () => void; time: string }) {
  const { ui, locale, setLocale } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  const links: [string, string, string][] = [
    [ui.nav.work, '#work', '01'],
    [ui.nav.stack, '#stack', '02'],
    [ui.nav.archive, '#archive', '03'],
    [ui.nav.about, '#about', '04'],
    [ui.nav.contact, '#contact', '05'],
  ];
  return (
    <div className={'mmenu' + (open ? ' is-open' : '')} aria-hidden={!open}>
      <div className="mmenu__top">
        <span className="mmenu__label">{ui.nav.menuIndex}</span>
        <span className="mmenu__time"><i /> {ui.nav.timezone} {time || '--:--'}</span>
      </div>
      <nav className="mmenu__nav" aria-label="Mobile">
        {links.map(([label, href, no], i) => (
          <a key={href} href={href} onClick={onClose} className="mmenu__link" style={{ transitionDelay: open ? (120 + i * 55) + 'ms' : '0ms' }}>
            <span className="mmenu__no">{no}</span><span className="mmenu__word">{label}</span><span className="mmenu__arrow"><Icon name="arrow" size={22} /></span>
          </a>
        ))}
      </nav>
      <div className="mmenu__foot">
        <div className="mmenu__lang">
          <span className="mmenu__langlabel"><Icon name="globe" size={13} /> {ui.nav.language}</span>
          <div className="mmenu__langbtns">
            <button type="button" className={locale === 'en' ? 'is-active' : ''} aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>English</button>
            <button type="button" className={locale === 'ar' ? 'is-active' : ''} aria-pressed={locale === 'ar'} onClick={() => setLocale('ar')}>العربية</button>
          </div>
        </div>
        <button className="btn btn--primary" onClick={() => { onClose(); onTerminal(); }}><Icon name="terminal" size={15} /><span>{ui.nav.menuShell}</span></button>
        <div className="mmenu__socials">
          {site.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener">{s.label} <Icon name="arrow" size={11} /></a>)}
        </div>
      </div>
    </div>
  );
}

type TermLine = { kind: 'cmd' | 'out' | 'accent' | 'muted' | 'err'; text: string };

export function Terminal({ open, onClose, onNavigate, onProject }: { open: boolean; onClose: () => void; onNavigate: (hash: string) => void; onProject: (id: string) => void }) {
  const { ui, content, locale, fmt } = useI18n();
  const t = ui.terminal;
  const makeIntro = useCallback((): TermLine[] => [
    { kind: 'muted', text: fmt(t.banner, { name: site.name }) },
    { kind: 'muted', text: t.commandHint },
  ], [fmt, t]);
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<TermLine[]>(() => makeIntro());
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLines(makeIntro());
    setHistory([]);
    setHistIdx(-1);
    setInput('');
  }, [locale, makeIntro]);

  useEffect(() => {
    if (open) {
      const tmr = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(tmr);
    }
    setInput('');
  }, [open]);
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [lines, open]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    const next: TermLine[] = [{ kind: 'cmd', text: cmd }];
    if (!cmd) { setLines((l) => [...l, ...next]); return; }
    const parts = cmd.toLowerCase().split(/\s+/);
    const head = parts[0];
    const arg = parts.slice(1).join(' ');
    const add = (text: string, kind: TermLine['kind'] = 'out') => next.push({ kind, text });
    switch (head) {
      case 'help':
        t.help.forEach((l) => add(l));
        break;
      case 'whoami':
        t.whoami.forEach((l, i) => add(l, i === 0 ? 'accent' : 'out'));
        break;
      case 'ls':
        add(t.lsHead);
        content.projects.forEach((p) => add('  ' + p.index + '  ' + p.id.padEnd(9) + '  ' + p.name + ' — ' + p.category));
        add(t.lsArchive, 'muted');
        break;
      case 'open':
      case 'goto': {
        const wanted = arg.replace('#', '').replace('project-', '');
        if (head === 'goto') {
          const hashes: Record<string, string> = { work: '#work', stack: '#stack', archive: '#archive', about: '#about', contact: '#contact', home: '#top', top: '#top' };
          if (hashes[wanted]) { onNavigate(hashes[wanted]); add(fmt(t.openingPlace, { place: hashes[wanted] }), 'accent'); }
          else add(t.noPlace, 'err');
          break;
        }
        const p = content.projects.find((x) => x.id === wanted || x.name.toLowerCase() === wanted);
        if (p) { onProject(p.id); add(fmt(t.opening, { index: p.index, name: p.name }), 'accent'); break; }
        if (wanted === 'github') { window.open(site.socials[0].href, '_blank', 'noopener'); add(t.githubOpening, 'accent'); break; }
        add(fmt(t.unknownProject, { arg }), 'err');
        break;
      }
      case 'stack':
        content.stackLayers.forEach((l) => add('  ' + l.no + '  ' + l.name.padEnd(24) + ' — ' + l.tagline));
        break;
      case 'now':
        t.now.forEach((l) => add(l));
        break;
      case 'contact':
        site.socials.forEach((s) => add(s.label.padEnd(13) + s.href + '  (' + s.handle + ')'));
        add(t.contactNote, 'muted');
        break;
      case 'github':
        add(t.githubOpening, 'accent');
        window.open(site.socials[0].href, '_blank', 'noopener');
        break;
      case 'date': {
        const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA' : 'en-GB', { timeZone: 'Asia/Riyadh', dateStyle: 'full', timeStyle: 'medium' }).format(new Date());
        add(date + ' ' + t.dateSuffix);
        break;
      }
      case 'clear':
        setLines([]); setInput(''); return;
      case 'sudo':
        add(t.sudo1, 'err');
        add(t.sudo2, 'muted');
        break;
      case 'quality':
      case 'perf': {
        const wanted = arg.trim();
        if (!wanted) {
          add(fmt(t.qualityCurrent, { tier: getQuality(), pref: getQualityPref() }));
          break;
        }
        if (wanted === 'auto' || wanted === 'high' || wanted === 'balanced' || wanted === 'low') {
          const cfg = setQuality(wanted as QualityPref);
          add(fmt(t.qualitySet, { tier: cfg.tier, pref: wanted }));
        } else {
          add(fmt(t.qualityBad, { arg: wanted }), 'err');
        }
        break;
      }
      case 'exit':
      case 'quit':
        onClose(); return;
      default:
        add(fmt(t.notFound, { cmd: head }), 'err');
    }
    setLines((l) => [...l, ...next]);
    setHistory((h) => [...h, cmd]);
    setHistIdx(-1);
    setInput('');
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); run(input); }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!history.length) return;
      const idx = Math.min(history.length - 1, histIdx + 1);
      setHistIdx(idx); setInput(history[history.length - 1 - idx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const idx = histIdx - 1;
      if (idx < 0) { setHistIdx(-1); setInput(''); } else { setHistIdx(idx); setInput(history[history.length - 1 - idx]); }
    }
  };

  if (!open) return null;
  return (
    <div className="terminal-wrap" role="dialog" aria-modal="true" aria-label={t.aria}>
      <button className="terminal-backdrop" onClick={onClose} aria-label={t.closeAria} tabIndex={-1} />
      <div className="terminal" dir="ltr">
        <div className="terminal__bar">
          <span className="terminal__dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="terminal__title">visitor@baremetal — zsh</span>
          <span className="terminal__meta">TTY 01 · {site.timezoneLabel}</span>
          <button className="terminal__close" onClick={onClose} aria-label={t.closeAria}><Icon name="close" size={15} /></button>
        </div>
        <div className="terminal__body" ref={bodyRef}>
          {lines.map((l, i) => (
            l.kind === 'cmd'
              ? <div className="term-line term-line--cmd" key={i}><span className="term-prompt">visitor@baremetal</span><span className="term-colon">:</span><span className="term-path">~</span><span className="term-dollar">$</span><span>{l.text}</span></div>
              : <div className={'term-line term-line--' + l.kind} key={i} dir={locale === 'ar' && /[\u0600-\u06FF]/.test(l.text) ? 'rtl' : undefined}>{l.text}</div>
          ))}
        </div>
        <form className="terminal__form" onSubmit={(e) => { e.preventDefault(); run(input); }}>
          <span className="terminal__prompt" aria-hidden="true">visitor@baremetal:~$</span>
          <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} className="terminal__input" dir={locale === 'ar' && input === '' ? 'rtl' : 'ltr'} aria-label={t.inputAria} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder={t.placeholder} />
          <button type="submit" className="terminal__send">{t.run} <Icon name="arrow" size={13} /></button>
        </form>
        <div className="terminal__chips">
          {['whoami', 'ls', 'open harmony', 'stack', 'contact', 'sudo'].map((cmd) => (
            <button key={cmd} onClick={() => run(cmd)}>{cmd}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
