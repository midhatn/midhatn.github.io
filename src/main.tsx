import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/site.css';
import './styles/intl.css';
import './styles/perf.css';
import { I18nProvider, initLocale } from './i18n';
import { initQuality } from './perf/quality';
import App from './App';

// Applied before the first React render (index.html also sets both early for the boot shell).
initQuality();
initLocale();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
);

// Repeat-visit acceleration: a tiny, zero-dependency service worker registered only after
// the page has loaded, so it never competes with first paint. Production only.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const register = () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* offline caching is best-effort */
      });
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
    if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(register, { timeout: 4000 });
    else window.setTimeout(register, 1200);
  });
}
