/* Bare Metal — adaptive quality tiers.
   Goal: keep the full experience on capable hardware, and stay smooth on weak phones,
   tablets, TV browsers and software renderers. Detection is automatic; ?quality= and
   localStorage['baremetal.quality'] can force a tier. A runtime frame governor can
   also step a tier down when the device is slower than the initial heuristic assumed. */

export type QualityTier = 'high' | 'balanced' | 'low';
export type QualityPref = 'auto' | QualityTier;

export interface QualityConfig {
  tier: QualityTier;
  dpr: number;
  postfx: boolean;
  msaa: number;
  particleScale: number;
  textureSize: number;
  fpsCap: number;
  lenis: boolean;
  cursor: boolean;
  grain: boolean;
  prefetch: boolean;
}

export const QUALITY_CONFIG: Record<QualityTier, QualityConfig> = {
  high: { tier: 'high', dpr: 1.75, postfx: true, msaa: 4, particleScale: 1, textureSize: 1024, fpsCap: 0, lenis: true, cursor: true, grain: true, prefetch: true },
  balanced: { tier: 'balanced', dpr: 1.15, postfx: true, msaa: 0, particleScale: 0.6, textureSize: 768, fpsCap: 45, lenis: true, cursor: true, grain: true, prefetch: true },
  low: { tier: 'low', dpr: 0.72, postfx: false, msaa: 0, particleScale: 0.35, textureSize: 512, fpsCap: 30, lenis: false, cursor: false, grain: false, prefetch: false },
};

type BootWin = Window & {
  __BM_QUALITY?: string;
  __BM_QUALITY_PREF?: string;
  __BM_QUALITY_INFO?: () => { tier: QualityTier; pref: QualityPref; config: QualityConfig };
  __BM_QUALITY_GOVERNOR?: unknown;
};

const STORAGE_KEY = 'baremetal.quality';
const VALID: QualityTier[] = ['high', 'balanced', 'low'];

function isTier(v: unknown): v is QualityTier {
  return typeof v === 'string' && (VALID as string[]).indexOf(v) >= 0;
}

function readStoredPref(): QualityPref {
  if (typeof window === 'undefined') return 'auto';
  try {
    const q = new URLSearchParams(window.location.search).get('quality');
    if (q === 'auto' || isTier(q)) return q;
  } catch {
    /* noop */
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'auto' || isTier(saved)) return saved;
  } catch {
    /* noop */
  }
  return 'auto';
}

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function probeSoftware(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl', { failIfMajorPerformanceCaveat: true }) as WebGLRenderingContext | null;
    if (!gl) return true;
    let soft = false;
    try {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') + ' ' + String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
        if (/SwiftShader|llvmpipe|softpipe|Software|basic render|Microsoft Basic/i.test(name)) soft = true;
      }
    } catch {
      /* noop */
    }
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return soft;
  } catch {
    return true;
  }
}

let webgl2Cache: boolean | null = null;
/** Lightweight WebGL2 availability probe, run BEFORE importing Three.js / scene chunks.
    Three.js r187 requires WebGL2; if it is unavailable we skip all Three downloads and use CSS fallbacks. */
export function hasWebGL(): boolean {
  if (webgl2Cache !== null) return webgl2Cache;
  if (typeof document === 'undefined') return true;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as WebGL2RenderingContext | null;
    if (!gl) {
      webgl2Cache = false;
      return false;
    }
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    webgl2Cache = true;
    return true;
  } catch {
    webgl2Cache = false;
    return false;
  }
}

/** Heuristic used before any WebGL context exists (also mirrored in index.html for the first paint). */
export function heuristicTier(): QualityTier {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'balanced';
  if (prefersReduced()) return 'low';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (nav.connection && nav.connection.saveData) return 'low';
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 0;
  if (cores <= 2 || (mem > 0 && mem <= 2)) return 'low';
  const mm = (q: string) => (typeof window.matchMedia === 'function' ? window.matchMedia(q).matches : false);
  const coarse = mm('(pointer: coarse)');
  const noHover = mm('(hover: none)');
  const tv = !!nav.userAgent && /SmartTV|Tizen|Web0S|AFT[A-Z]|BRAVIA|GoogleTV|HbbTV|NetCast|CrKey/i.test(nav.userAgent);
  if (tv) return 'balanced';
  if (coarse || noHover) return 'balanced';
  if (cores <= 4 || (mem > 0 && mem <= 4)) return 'balanced';
  return 'high';
}

function detectAutoTier(): QualityTier {
  if (typeof window === 'undefined') return 'balanced';
  const hint = (window as BootWin).__BM_QUALITY;
  if (isTier(hint) && hint === 'low') return 'low';
  if (prefersReduced()) return 'low';
  if (!hasWebGL()) return 'low';
  if (probeSoftware()) return 'low';
  const t = heuristicTier();
  if (t === 'balanced') return 'balanced';
  return isTier(hint) ? hint : t;
}

let pref: QualityPref = 'auto';
let currentTier: QualityTier = 'high';
let initialized = false;

function applyDom(tier: QualityTier) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-quality', tier);
  }
  if (typeof window !== 'undefined') {
    (window as BootWin).__BM_QUALITY = tier;
  }
}

function emit(auto: boolean) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent('bm-quality-change', { detail: { tier: currentTier, pref, auto } }));
  } catch {
    /* noop */
  }
}

export function initQuality(): QualityConfig {
  if (initialized) return QUALITY_CONFIG[currentTier];
  initialized = true;
  pref = readStoredPref();
  currentTier = pref === 'auto' ? detectAutoTier() : pref;
  applyDom(currentTier);
  if (typeof window !== 'undefined') {
    (window as BootWin).__BM_QUALITY_PREF = pref;
    (window as BootWin).__BM_QUALITY_INFO = () => ({ tier: currentTier, pref, config: QUALITY_CONFIG[currentTier] });
  }
  return QUALITY_CONFIG[currentTier];
}

export function getQuality(): QualityTier {
  if (!initialized) initQuality();
  return currentTier;
}
export function getQualityPref(): QualityPref {
  if (!initialized) initQuality();
  return pref;
}
export function getQualityConfig(): QualityConfig {
  return QUALITY_CONFIG[getQuality()];
}

export function setQuality(next: QualityPref): QualityConfig {
  if (!initialized) initQuality();
  pref = next;
  try {
    if (next === 'auto') window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* noop */
  }
  currentTier = next === 'auto' ? detectAutoTier() : next;
  applyDom(currentTier);
  if (typeof window !== 'undefined') (window as BootWin).__BM_QUALITY_PREF = pref;
  emit(true);
  return QUALITY_CONFIG[currentTier];
}

/** Runtime frame-time governor: only acts in auto mode, and only steps down. */
class Governor {
  private samples: number[] = [];
  private skipped = 0;
  private cooldown = 0;

  reset() {
    this.samples = [];
    this.skipped = 0;
  }

  tick(dtMs: number) {
    if (pref !== 'auto' || !initialized) return;
    if (!(dtMs > 0) || dtMs > 250) return;
    if (this.cooldown > 0) {
      this.cooldown--;
      return;
    }
    if (this.skipped < 20) {
      this.skipped++;
      return;
    }
    this.samples.push(dtMs);
    if (this.samples.length < 55) return;
    let sum = 0;
    for (let i = 0; i < this.samples.length; i++) sum += this.samples[i];
    const avg = sum / this.samples.length;
    this.samples = [];
    if (avg > 1000 / 25) {
      if (currentTier === 'high') {
        currentTier = 'balanced';
      } else if (currentTier === 'balanced') {
        currentTier = 'low';
      } else {
        return;
      }
      applyDom(currentTier);
      this.cooldown = 90;
      this.skipped = 0;
      emit(true);
    }
  }
}

const governor = new Governor();
export function getGovernor(): Governor {
  return governor;
}
