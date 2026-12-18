import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { en, type Dict } from './ui.en';
import { ar } from './ui.ar';
import { getContent, type Content } from './content';

export type Locale = 'en' | 'ar';
export const LOCALES: Locale[] = ['en', 'ar'];
const DICTS: Record<Locale, Dict> = { en, ar };
const STORAGE_KEY = 'baremetal.lang';

export function normalizeLocale(input: string | null | undefined): Locale | null {
  if (!input) return null;
  const l = input.toLowerCase();
  if (l.startsWith('ar')) return 'ar';
  if (l.startsWith('en')) return 'en';
  return null;
}

function deviceLocale(): Locale | null {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  if (!nav) return null;
  const langs = [...(nav.languages ?? []), nav.language].filter(Boolean);
  for (const l of langs) {
    const hit = normalizeLocale(l);
    if (hit) return hit;
  }
  return null;
}

function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    const fromQuery = normalizeLocale(q);
    if (fromQuery) return fromQuery;
  } catch {
    /* noop */
  }
  try {
    const saved = normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    /* noop */
  }
  return deviceLocale() ?? 'en';
}

function applyDocument(locale: Locale) {
  if (typeof document === 'undefined') return;
  const dict = DICTS[locale];
  const html = document.documentElement;
  html.lang = locale;
  html.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.meta.title;
  const setMeta = (selector: string, attr: string, value: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute(attr, value);
  };
  setMeta('meta[name="description"]', 'content', dict.meta.description);
  setMeta('meta[property="og:title"]', 'content', dict.meta.title);
  setMeta('meta[property="og:description"]', 'content', dict.meta.description);
  setMeta('meta[property="og:locale"]', 'content', locale === 'ar' ? 'ar_AR' : 'en_US');
  setMeta('meta[name="twitter:title"]', 'content', dict.meta.title);
  setMeta('meta[name="twitter:description"]', 'content', dict.meta.description);
}

let bootLocale: Locale | null = null;

/** Detect the best initial locale (query → saved → device) and apply it before first paint. */
export function initLocale(): Locale {
  if (bootLocale) return bootLocale;
  // index.html sets __BM_LOCALE from ?lang -> localStorage -> navigator before first paint.
  const hinted = typeof window !== 'undefined' ? (window as Window & { __BM_LOCALE?: string }).__BM_LOCALE : undefined;
  bootLocale = normalizeLocale(hinted) ?? detectLocale();
  applyDocument(bootLocale);
  return bootLocale;
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

export function localeDir(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

interface I18nValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  ui: Dict;
  content: Content;
  setLocale: (locale: Locale) => void;
  fmt: typeof fmt;
}

const I18nContext = createContext<I18nValue | null>(null);

function updateUrl(locale: Locale) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', locale);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  } catch {
    /* noop */
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => initLocale());

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    bootLocale = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* noop */
    }
    updateUrl(next);
    applyDocument(next);
  }, []);

  useEffect(() => {
    applyDocument(locale);
  }, [locale]);

  const value = useMemo<I18nValue>(() => {
    const ui = DICTS[locale];
    return {
      locale,
      dir: localeDir(locale),
      ui,
      content: getContent(locale),
      setLocale,
      fmt,
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
