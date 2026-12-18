import { useEffect, useState } from 'react';

// Lightweight privacy-friendly visitor counter for a static GitHub Pages site.
// Abacus (https://abacus.jasoncameron.dev) is a free, open-source hit-counter API with CORS enabled.
// The browser increments at most once per browser per UTC day, then reads the total on later loads.
// The request is scheduled after window.load during idle time, never blocks rendering, sends no
// cookies or identifiers, respects Global Privacy Control, and falls back to the last cached number.
const COUNTER_BASE = 'https://abacus.jasoncameron.dev';
const COUNTER_NS = 'midhatn';
const COUNTER_KEY = 'baremetal-visitors';
const DAY_KEY = 'baremetal.visitors.day';
const COUNT_KEY = 'baremetal.visitors.count';

function todayKey(): string {
  try {
    return new Date().toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function readCachedCount(): number | null {
  try {
    const raw = window.localStorage.getItem(COUNT_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  } catch {
    return null;
  }
}

function writeCachedCount(value: number) {
  try {
    window.localStorage.setItem(COUNT_KEY, String(value));
  } catch {
    /* storage unavailable (private mode) — the counter still displays for this load */
  }
}

function hasCountedToday(): boolean {
  try {
    return window.localStorage.getItem(DAY_KEY) === todayKey();
  } catch {
    return false;
  }
}

function markCountedToday() {
  try {
    window.localStorage.setItem(DAY_KEY, todayKey());
  } catch {
    /* noop */
  }
}

export async function fetchVisitorCount(): Promise<number | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
  // Offline repeat visits are served by the service worker; skip the doomed cross-origin request (and its console log).
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  // Global Privacy Control: still show the aggregate count, but never increment it.
  const mayIncrement = !nav.globalPrivacyControl && !hasCountedToday();
  const url = COUNTER_BASE + (mayIncrement ? '/hit/' : '/get/') + encodeURIComponent(COUNTER_NS) + '/' + encodeURIComponent(COUNTER_KEY);
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = window.setTimeout(() => { try { controller?.abort(); } catch { /* noop */ } }, 8000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { value?: unknown };
    const value = Number(data && data.value);
    if (!Number.isFinite(value) || value < 0) return null;
    const rounded = Math.floor(value);
    writeCachedCount(rounded);
    if (mayIncrement) markCountedToday();
    return rounded;
  } catch {
    // Ad blockers, offline visits, rate limits or a service outage: keep any cached number.
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function formatVisitorCount(value: number | null): string {
  if (value === null) return '—';
  try {
    return new Intl.NumberFormat('en-US').format(value);
  } catch {
    return String(value);
  }
}

export default function VisitorCounter({ label, note }: { label: string; note: string }) {
  const [count, setCount] = useState<number | null>(() => readCachedCount());

  useEffect(() => {
    let alive = true;
    let cancelIdle: (() => void) | null = null;
    const run = () => {
      if (!alive) return;
      fetchVisitorCount().then((value) => {
        if (alive && value !== null) setCount(value);
      }).catch(() => { /* keep cached/placeholder value */ });
    };
    const schedule = () => {
      const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
      if (typeof w.requestIdleCallback === 'function') {
        const id = w.requestIdleCallback(run, { timeout: 2500 });
        cancelIdle = () => { try { w.cancelIdleCallback?.(id); } catch { /* noop */ } };
      } else {
        const id = window.setTimeout(run, 1200);
        cancelIdle = () => window.clearTimeout(id);
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      alive = false;
      window.removeEventListener('load', schedule);
      if (cancelIdle) cancelIdle();
    };
  }, []);

  const display = formatVisitorCount(count);
  return (
    <span className="footer__visitors" role="status" aria-live="polite" title={note} aria-label={label + ': ' + display}>
      <i aria-hidden="true" />
      <span className="footer__visitors-label">{label}</span>
      <bdi className="footer__visitors-count">{display}</bdi>
    </span>
  );
}
