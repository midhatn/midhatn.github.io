import { useCallback, useEffect, useRef, useState } from 'react';
import { site } from '../data/site';
import { projects, stackLayers } from '../data/projects';

export function Icon({ name, size = 16 }: { name: 'arrow' | 'down' | 'terminal' | 'close' | 'menu' | 'copy' | 'check' | 'up'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (name === 'arrow') return <svg {...common}><path d="M3.5 12.5 12.5 3.5M5.5 3.5h7v7" /></svg>;
  if (name === 'down') return <svg {...common}><path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" /></svg>;
  if (name === 'up') return <svg {...common}><path d="M8 13.5v-11M3.5 7 8 2.5 12.5 7" /></svg>;
  if (name === 'terminal') return <svg {...common}><path d="M2.2 3.5h11.6v9H2.2zM4.5 6.5l2 1.8-2 1.8M8 10h2.8" /></svg>;
  if (name === 'close') return <svg {...common}><path d="M3 3l10 10M13 3 3 13" /></svg>;
  if (name === 'menu') return <svg {...common}><path d="M2 5h12M2 11h12" /></svg>;
  if (name === 'copy') return <svg {...common}><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" /></svg>;
  return <svg {...common}><path d="M2.5 8.5 6 12l7.5-8" /></svg>;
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

export function Preloader({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const finishRef = useRef(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const finish = useCallback(() => {
    if (finishRef.current) return;
    finishRef.current = true;
    setProgress(100);
    setLeaving(true);
    doneRef.current();
    window.setTimeout(() => setGone(true), 950);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finishRef.current = true;
      setProgress(100);
      setLeaving(true);
      doneRef.current();
      const t = window.setTimeout(() => setGone(true), 120);
      return () => window.clearTimeout(t);
    }
    const start = performance.now();
    const duration = 1400;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(Math.round(p * 100));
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
  }, [finish]);

  if (gone) return null;
  const words = ['SPINNING UP SILICON', 'WARMING THE NPU', 'ASSEMBLING THE STACK'];
  const word = words[Math.min(words.length - 1, Math.floor((progress / 100) * words.length))];
  return (
    <div className={'preloader' + (leaving ? ' is-leaving' : '')} role="status" aria-live="polite" aria-label="Loading the portfolio">
      <div className="preloader__grid" aria-hidden="true" />
      <div className="preloader__top">
        <span className="preloader__brand">{site.name.toUpperCase()}</span>
        <span className="preloader__meta">PORTFOLIO — 2026 / {site.location.toUpperCase()}</span>
      </div>
      <div className="preloader__mid">
        <div className="preloader__mark" aria-hidden="true">
          <svg viewBox="0 0 48 48"><rect x="2" y="2" width="44" height="44" rx="10" fill="none" stroke="currentColor" strokeOpacity=".3" /><path d="M11 34V14l7 10 7-10v20" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M29 34V14l9 20V14" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="40" cy="8" r="2.6" fill="#7fe9ff" /></svg>
        </div>
        <p className="preloader__title">Bare Metal <span className="serif">intelligence</span></p>
        <div className="preloader__bar"><span style={{ transform: 'scaleX(' + progress / 100 + ')' }} /></div>
      </div>
      <div className="preloader__bottom">
        <span className="preloader__status"><i /> {word}</span>
        <span className="preloader__pct">{String(progress).padStart(3, '0')} <em>/ 100</em></span>
      </div>
      <span className="preloader__skip">PRESS ANY KEY TO SKIP</span>
    </div>
  );
}

export function Nav({ onTerminal, onMenu, menuOpen, time }: { onTerminal: () => void; onMenu: () => void; menuOpen: boolean; time: string }) {
  return (
    <header className="nav">
      <div className="nav__inner">
        <a href="#top" className="nav__brand" aria-label={site.name + ' — home'}>
          <span className="nav__mark" aria-hidden="true">
            <svg viewBox="0 0 40 40"><rect x="1.5" y="1.5" width="37" height="37" rx="9" fill="none" stroke="currentColor" strokeOpacity=".38" /><path d="M9 28V12l5.5 8 5.5-8v16" fill="none" stroke="currentColor" strokeWidth="2.6" /><path d="M23.5 28V12L32 28V12" fill="none" stroke="currentColor" strokeWidth="2.6" /><circle cx="33.5" cy="7" r="2.2" fill="#7fe9ff" /></svg>
          </span>
          <span className="nav__name">{site.name}<small>Bare Metal</small></span>
        </a>
        <nav className="nav__links" aria-label="Primary">
          <a href="#work">Work</a>
          <a href="#stack">Stack</a>
          <a href="#archive">Archive</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="nav__tools">
          <span className="nav__time"><i /> KSA {time || '--:--'}</span>
          <button className="nav__shell" onClick={onTerminal} aria-label="Open the terminal">
            <Icon name="terminal" size={14} /><span>Shell</span><kbd>⌘K</kbd>
          </button>
          <button className="nav__burger" onClick={onMenu} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>{menuOpen ? <Icon name="close" size={18} /> : <Icon name="menu" size={18} />}</button>
        </div>
      </div>
    </header>
  );
}

export function Ticker() {
  const items = [...projects.map((p) => p.name.toUpperCase() + ' — ' + p.category.split(' · ')[0].toUpperCase()), ...projects.map((p) => p.name.toUpperCase() + ' — ' + p.category.split(' · ')[0].toUpperCase())];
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <div className={'mmenu' + (open ? ' is-open' : '')} aria-hidden={!open}>
      <div className="mmenu__top">
        <span className="mmenu__label">INDEX — 2026</span>
        <span className="mmenu__time"><i /> KSA {time || '--:--'}</span>
      </div>
      <nav className="mmenu__nav" aria-label="Mobile">
        {[['Work', '#work', '01'], ['Stack', '#stack', '02'], ['Archive', '#archive', '03'], ['About', '#about', '04'], ['Contact', '#contact', '05']].map(([label, href, no], i) => (
          <a key={href} href={href} onClick={onClose} className="mmenu__link" style={{ transitionDelay: open ? (120 + i * 55) + 'ms' : '0ms' }}>
            <span className="mmenu__no">{no}</span><span className="mmenu__word">{label}</span><span className="mmenu__arrow"><Icon name="arrow" size={22} /></span>
          </a>
        ))}
      </nav>
      <div className="mmenu__foot">
        <button className="btn btn--primary" onClick={() => { onClose(); onTerminal(); }}><Icon name="terminal" size={15} /><span>Open the shell</span></button>
        <div className="mmenu__socials">
          {site.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener">{s.label} <Icon name="arrow" size={11} /></a>)}
        </div>
      </div>
    </div>
  );
}

type TermLine = { kind: 'cmd' | 'out' | 'accent' | 'muted' | 'err'; text: string };

export function Terminal({ open, onClose, onNavigate, onProject }: { open: boolean; onClose: () => void; onNavigate: (hash: string) => void; onProject: (id: string) => void }) {
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<TermLine[]>([
    { kind: 'muted', text: site.name.toUpperCase() + ' // bare-metal shell v1.0 — 2026' },
    { kind: 'muted', text: 'Type "help" for commands. Esc or ⌘K to close.' },
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(t);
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
        add('whoami            who this is, in one breath');
        add('ls                list selected projects');
        add('open <id>         jump to a project: harmony voltasm phoenix quantum erdos paths');
        add('goto <place>      work | stack | archive | about | contact');
        add('stack             the five layers of the stack');
        add('now               what I am doing right now');
        add('contact           ways to reach me');
        add('github            open GitHub in a new tab');
        add('date              local time in Riyadh');
        add('sudo              try it');
        add('clear             clear the screen');
        add('exit              close the shell');
        break;
      case 'whoami':
        add('I am ' + site.name + ' — a computer engineer building AI from the silicon up.', 'accent');
        add('M.Sc. Computer Engineering @ Umm Al-Qura University. Former electronics engineer on C3 systems @ AESSCO (2022–2026); previously TCAD R&D @ TRYSL TECH.');
        add('Currently: hand-assembled LLM inference engines, NPU runtimes, post-quantum crypto and Lean 4 proofs.');
        break;
      case 'ls':
        add('Selected work (6):');
        projects.forEach((p) => add('  ' + p.index + '  ' + p.id.padEnd(9) + '  ' + p.name + ' — ' + p.category));
        add('Archive: phoenix-sdr-dsp, C-NIPDC-QTCAD, volta-moe-lab, harmony-android, GA-2048, GA-pro2, Speech2Speech, cafex, ga-pro4-cafex-backend, phoenix-sdr-dsp-frontend', 'muted');
        break;
      case 'open':
      case 'goto': {
        const wanted = arg.replace('#', '').replace('project-', '');
        if (head === 'goto') {
          const hashes: Record<string, string> = { work: '#work', stack: '#stack', archive: '#archive', about: '#about', contact: '#contact', home: '#top', top: '#top' };
          if (hashes[wanted]) { onNavigate(hashes[wanted]); add('Opening ' + hashes[wanted] + ' ...', 'accent'); }
          else add('No such place. Try: work, stack, archive, about, contact', 'err');
          break;
        }
        const p = projects.find((x) => x.id === wanted || x.name.toLowerCase() === wanted);
        if (p) { onProject(p.id); add('Opening ' + p.index + ' / ' + p.name + ' ...', 'accent'); break; }
        if (wanted === 'github') { window.open(site.socials[0].href, '_blank', 'noopener'); add('Opening GitHub ...', 'accent'); break; }
        add('Unknown project "' + arg + '". Try: harmony, voltasm, phoenix, quantum, erdos, paths', 'err');
        break;
      }
      case 'stack':
        stackLayers.forEach((l) => add('  ' + l.no + '  ' + l.name.padEnd(24) + ' — ' + l.tagline));
        break;
      case 'now':
        add('STUDYING     M.Sc. Computer Engineering, Umm Al-Qura University (since Aug 2026)');
        add('PREVIOUSLY   Electronics engineer, C3 systems @ AESSCO (2022–2026)');
        add('BUILDING     Harmony: 55.48B params on a phone NPU; the bare-metal LLM stack');
        add('OPEN TO      Research collaborations, hard systems problems, good arguments');
        break;
      case 'contact':
        site.socials.forEach((s) => add(s.label.padEnd(13) + s.href + '  (' + s.handle + ')'));
        add('No public email. The fastest route is LinkedIn or X DMs.', 'muted');
        break;
      case 'github':
        add('Opening ' + site.socials[0].href + ' ...', 'accent');
        window.open(site.socials[0].href, '_blank', 'noopener');
        break;
      case 'date':
        add(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', dateStyle: 'full', timeStyle: 'medium' }).format(new Date()) + ' — Riyadh (' + site.timezoneLabel + ')');
        break;
      case 'clear':
        setLines([]); setInput(''); return;
      case 'sudo':
        add('Nice try. Root lives below the abstraction layer.', 'err');
        add('[sudo] password for visitor: ******** — permission denied (bare metal).', 'muted');
        break;
      case 'exit':
      case 'quit':
        onClose(); return;
      default:
        add('command not found: ' + head + '. Type "help".', 'err');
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
    <div className="terminal-wrap" role="dialog" aria-modal="true" aria-label="Terminal">
      <button className="terminal-backdrop" onClick={onClose} aria-label="Close terminal" tabIndex={-1} />
      <div className="terminal">
        <div className="terminal__bar">
          <span className="terminal__dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="terminal__title">visitor@baremetal — zsh</span>
          <span className="terminal__meta">TTY 01 · {site.timezoneLabel}</span>
          <button className="terminal__close" onClick={onClose} aria-label="Close terminal"><Icon name="close" size={15} /></button>
        </div>
        <div className="terminal__body" ref={bodyRef}>
          {lines.map((l, i) => (
            l.kind === 'cmd'
              ? <div className="term-line term-line--cmd" key={i}><span className="term-prompt">visitor@baremetal</span><span className="term-colon">:</span><span className="term-path">~</span><span className="term-dollar">$</span><span>{l.text}</span></div>
              : <div className={'term-line term-line--' + l.kind} key={i}>{l.text}</div>
          ))}
        </div>
        <form className="terminal__form" onSubmit={(e) => { e.preventDefault(); run(input); }}>
          <span className="terminal__prompt" aria-hidden="true">visitor@baremetal:~$</span>
          <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} className="terminal__input" aria-label="Terminal command" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="type a command — try: whoami" />
          <button type="submit" className="terminal__send">Run <Icon name="arrow" size={13} /></button>
        </form>
        <div className="terminal__chips">
          {[['whoami', 'whoami'], ['ls', 'ls'], ['open harmony', 'open harmony'], ['stack', 'stack'], ['contact', 'contact'], ['sudo', 'sudo']].map(([label, cmd]) => (
            <button key={cmd} onClick={() => run(cmd)}>{label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
