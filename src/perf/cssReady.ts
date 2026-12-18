/* Main stylesheet readiness gate.
   The production stylesheet is loaded asynchronously (preload + onload swap, see scripts/build-sw.mjs)
   so the inline boot shell can paint on the first RTT. React and the preloader may execute before the
   stylesheet arrives on Slow 3G, so the preloader is NOT allowed to unveil until the main stylesheet is
   active (flag from onload/onerror + document.styleSheets check), with a safety timeout so a blocked
   stylesheet can never trap the visitor. */

type CssWin = Window & { __BM_CSS_STATE?: string };

let cachedReady = false;

function sheetsContainMain(): boolean {
  try {
    const sheets = document.styleSheets;
    for (let i = 0; i < sheets.length; i++) {
      const href = sheets[i].href || '';
      if (href.indexOf('/assets/index-') >= 0 && href.lastIndexOf('.css') === href.length - 4) return true;
    }
  } catch {
    /* cross-origin sheet access can throw; fall back to the flag / timeout */
  }
  return false;
}

export function isMainCssReady(): boolean {
  if (cachedReady) return true;
  if (typeof document === 'undefined') return true;
  const state = (window as CssWin).__BM_CSS_STATE;
  if (state === 'error') {
    cachedReady = true;
    return true;
  }
  const link = document.querySelector('link[data-bm-main-css]') as HTMLLinkElement | null;
  // Dev server (style tags), standard render-blocking CSS or a non-managed stylesheet: ready by definition.
  if (!link) {
    cachedReady = true;
    return true;
  }
  if (sheetsContainMain()) {
    cachedReady = true;
    return true;
  }
  if (state === 'loaded' && link.sheet) {
    cachedReady = true;
    return true;
  }
  return false;
}

/** Calls onSettled once the main stylesheet is active (or errored / the safety timeout fires). */
export function onMainCssSettled(onSettled: () => void, timeoutMs = 3500): () => void {
  let done = false;
  let timer = 0;
  let poll = 0;
  const cleanup = () => {
    if (timer) window.clearTimeout(timer);
    if (poll) window.clearInterval(poll);
    window.removeEventListener('load', check);
  };
  const fire = () => {
    if (done) return;
    done = true;
    cleanup();
    onSettled();
  };
  const check = () => {
    if (done) return;
    if (isMainCssReady()) fire();
  };
  if (isMainCssReady()) {
    timer = window.setTimeout(fire, 0);
    return cleanup;
  }
  poll = window.setInterval(check, 40);
  window.addEventListener('load', check);
  timer = window.setTimeout(fire, timeoutMs);
  return cleanup;
}
