import * as THREE from 'three';
import { clamp, createGradientEnvironment, damp, disposeTree, smoothstep } from './kit';
import { getGovernor, getQualityConfig } from '../perf/quality';
import type { QualityConfig } from '../perf/quality';
import type { PostFX } from './postfx';
import { projects } from '../data/projects';
import type { Exhibit, ExhibitFactory } from './exhibits/types';

// Each specimen is its own lazy chunk: only the active exhibit (plus one neighbour, prefetched
// during idle after activation on high/balanced tiers) is ever downloaded and built.
type ExhibitLoader = () => Promise<ExhibitFactory>;
const EXHIBIT_LOADERS: Record<string, ExhibitLoader> = {
  harmony: () => import('./exhibits/harmony').then((m) => m.createHarmonyExhibit),
  voltasm: () => import('./exhibits/voltasm').then((m) => m.createVoltasmExhibit),
  phoenix: () => import('./exhibits/phoenix').then((m) => m.createPhoenixExhibit),
  quantum: () => import('./exhibits/quantum').then((m) => m.createQuantumExhibit),
  erdos: () => import('./exhibits/erdos').then((m) => m.createErdosExhibit),
  paths: () => import('./exhibits/paths').then((m) => m.createPathsExhibit),
};

export interface WorkSceneOptions {
  canvas: HTMLCanvasElement;
  wrapper: HTMLElement;
  stage: HTMLElement;
  onFail?: () => void;
}

interface ExhibitSlot {
  holder: THREE.Group;
  exhibit: Exhibit | null;
  loading?: boolean;
}

const TAN16 = Math.tan((16 * Math.PI) / 180);

/**
 * Per-specimen environment-map exposure. RoomEnvironment's radiance is very high:
 * large polished-gold surfaces (quantum, erdos) turn cream-white under bloom at 0.9,
 * while self-lit graph nodes (paths) need none. Kept as data so the art direction
 * stays in one place.
 */
const ENV_INTENSITY = [0.9, 0.9, 0.9, 0.12, 0.12, 0.0];

/**
 * The shared WebGL stage for the six Work specimens.
 * - one renderer / one post-processing chain / one rAF
 * - active exhibit only; hard switch on project change, incoming reveal is damped
 * - camera shifted with setViewOffset: specimen sits right of the copy on desktop,
 *   in the upper band on mobile
 * - pointer parallax + mouse drag orbit (touch scroll is never trapped)
 * - pauses off-screen, resets the clock on re-entry, renders a still in reduced motion
 */
export class WorkScene {
  private canvas: HTMLCanvasElement;
  private wrapper: HTMLElement;
  private stage: HTMLElement;
  private onFail?: () => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private env!: THREE.Texture;
  private postfx: PostFX | null = null;
  private lightRim!: THREE.PointLight;
  private q: QualityConfig = getQualityConfig();
  private usePost = false;
  private lastRender = 0;
  private prefetchTimer = 0;

  private slots: ExhibitSlot[] = [];
  private active = -1;
  private exhibit: Exhibit | null = null;

  private t = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  private inView = false;
  private failed = false;
  private disposed = false;
  private reduced = false;
  private dirty = true;

  private viewLocal = 0;
  private reveal = 0;
  private dragY = 0;
  private dragX = 0;
  private dragTargetY = 0;
  private dragTargetX = 0;
  private pointerX = 0;
  private pointerY = 0;
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private dragging = false;
  private lastDX = 0;
  private lastDY = 0;

  private mobile = false;
  private baseScale = 0.9;
  private cameraBaseY = 0.55;
  private w = 1;
  private h = 1;

  private io: IntersectionObserver | null = null;
  private ro: ResizeObserver | null = null;
  private mq: MediaQueryList | null = null;

  private state = {
    reveal: 0,
    local: 0,
    progress: 0,
    pointerX: 0,
    pointerY: 0,
  };

  private constructor(opts: WorkSceneOptions) {
    this.canvas = opts.canvas;
    this.wrapper = opts.wrapper;
    this.stage = opts.stage;
    this.onFail = opts.onFail;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: false,
        alpha: false,
        stencil: false,
        depth: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      this.failed = true;
      this.canvas.dataset.webgl = 'failed';
      this.onFail?.();
      throw err;
    }

    this.reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.q = getQualityConfig();
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setClearColor(0x05080b, 1);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#05080b');
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);

    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    const key = new THREE.DirectionalLight(0xfff2e2, 2.3);
    key.position.set(4, 6, 7);
    const fill = new THREE.DirectionalLight(0x9fc0ff, 0.9);
    fill.position.set(-5, -2, 4);
    this.lightRim = new THREE.PointLight(0x7fe9ff, 26, 18, 1.7);
    this.lightRim.position.set(-2.9, 1.6, 3.8);
    this.scene.add(ambient, key, fill, this.lightRim);

    // placeholders only — exhibits are loaded + built on demand (see ensureExhibit)
    projects.forEach(() => {
      const holder = new THREE.Group();
      holder.visible = false;
      holder.position.y = -0.42;
      this.scene.add(holder);
      this.slots.push({ holder, exhibit: null, loading: false });
    });

    this.computeLayout();

    // listeners
    this.wrapper.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerup', this.onUp, { passive: true });
    window.addEventListener('pointercancel', this.onUp, { passive: true });
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.canvas.addEventListener('webglcontextlost', this.onContextLost, false);

    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.onResize());
      this.ro.observe(this.stage);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver(
        (entries) => {
          const e = entries[0];
          if (!e) return;
          this.setInView(e.isIntersecting);
        },
        { threshold: 0.02 }
      );
      this.io.observe(this.stage);
    } else {
      this.setInView(true);
    }
    if (typeof window.matchMedia === 'function') {
      this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.mq.addEventListener?.('change', this.onReducedChange);
    }
  }

  /** Async factory: renderer/lights/listeners are built synchronously, then the post-processing
      chunk is loaded only on high/balanced tiers. Low tier never downloads or parses it. */
  static async create(opts: WorkSceneOptions): Promise<WorkScene> {
    const instance = new WorkScene(opts);
    const q = instance.q;
    let fx: typeof import('./postfx') | null = null;
    if (q.postfx) {
      try {
        fx = await import('./postfx');
      } catch (err) {
        console.warn('[WorkScene] post-processing chunk unavailable; using direct rendering.', err);
      }
    }
    try {
      instance.env = fx ? fx.createEnvironment(instance.renderer, q.tier) : createGradientEnvironment(instance.renderer);
      instance.scene.environment = instance.env;
      instance.scene.environmentIntensity = 0.9;
    } catch (err) {
      console.warn('[WorkScene] environment unavailable; continuing without an env map.', err);
    }
    if (fx) {
      try {
        instance.postfx = fx.createPostFX(instance.renderer, instance.scene, instance.camera, {
          bloom: 0.9,
          radius: 0.55,
          threshold: 0.55,
          grain: 0.032,
          vignette: 0.42,
          aberration: 0.0014,
          samples: q.msaa,
        });
        instance.usePost = true;
      } catch (err) {
        console.warn('[WorkScene] post-processing init failed; using direct rendering.', err);
        instance.postfx = null;
        instance.usePost = false;
      }
    }
    if (instance.postfx) instance.postfx.resize(instance.w, instance.h);
    return instance;
  }

  /** Called by Work.tsx as the scroll position changes. */
  setView(active: number, local: number, progress: number) {
    if (this.failed || this.disposed) return;
    const a = Math.max(0, Math.min(5, active));
    this.viewLocal = clamp(local, 0, 1);
    this.state.local = this.viewLocal;
    this.state.progress = clamp(progress, 0, 1);
    if (a !== this.active) {
      this.setActive(a);
    }
    this.dirty = true;
  }

  private async ensureExhibit(index: number) {
    const slot = this.slots[index];
    if (!slot || slot.exhibit || slot.loading || this.disposed) return;
    const project = projects[index];
    const loader = EXHIBIT_LOADERS[project.exhibit];
    if (!loader) return;
    slot.loading = true;
    try {
      const factory = await loader();
      if (this.disposed || slot.exhibit) return;
      let exhibit: Exhibit;
      try {
        exhibit = factory(project.accent);
      } catch (err) {
        console.error('[WorkScene] exhibit failed to build:', project.id, err);
        return;
      }
      slot.holder.add(exhibit.root);
      try {
        exhibit.mount?.(this.scene);
      } catch (err) {
        console.warn('[WorkScene] exhibit mount failed:', project.id, err);
      }
      slot.exhibit = exhibit;
      if (this.active === index) {
        this.exhibit = exhibit;
        this.dirty = true;
        this.reveal = this.reduced ? 1 : 0;
      }
      if (this.q.prefetch && this.inView) this.prefetchAround(index);
    } catch (err) {
      console.warn('[WorkScene] exhibit failed to load:', project.id, err);
    } finally {
      slot.loading = false;
    }
  }

  private prefetchAround(index: number) {
    if (this.prefetchTimer) window.clearTimeout(this.prefetchTimer);
    this.prefetchTimer = window.setTimeout(() => {
      if (this.disposed || !this.inView || !this.q.prefetch) return;
      if (index + 1 < this.slots.length) void this.ensureExhibit(index + 1);
      if (index - 1 >= 0) void this.ensureExhibit(index - 1);
    }, 1500);
  }

  private setActive(index: number) {
    const changed = index !== this.active;
    this.active = index;
    const slot = this.slots[index];
    for (let i = 0; i < this.slots.length; i++) {
      this.slots[i].holder.visible = i === index;
    }
    this.exhibit = slot ? slot.exhibit : null;
    if (slot && !slot.exhibit) void this.ensureExhibit(index);
    if (changed) {
      this.t = 0;
      this.reveal = this.reduced ? 1 : 0;
      this.last = 0;
      this.pointerX = 0;
      this.pointerY = 0;
      this.pointerTargetX = 0;
      this.pointerTargetY = 0;
      this.dragY = 0;
      this.dragX = 0;
      this.dragTargetY = 0;
      this.dragTargetX = 0;
      this.lightRim.color.set(projects[index]?.accent ?? '#7fe9ff');
      this.lightRim.intensity = 26;
      this.scene.environmentIntensity = ENV_INTENSITY[index] ?? 0.9;
    }
    this.dirty = true;
  }

  private setInView(visible: boolean) {
    if (this.disposed || this.failed) return;
    this.inView = visible;
    if (visible && !this.running) {
      this.start();
    } else if (!visible && this.running) {
      this.stop();
    }
  }

  private start() {
    if (this.running || this.disposed || this.failed) return;
    this.running = true;
    this.last = 0;
    if (!this.reduced) {
      this.t = 0;
      this.reveal = 0;
    }
    this.dirty = true;
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
    this.t = 0;
    this.dragging = false;
    delete this.stage.dataset.dragging;
  }

  private frame = (now: number) => {
    if (!this.running || this.disposed || this.failed) return;
    this.raf = requestAnimationFrame(this.frame);
    if (this.reduced) {
      if (!this.dirty) return;
      this.dirty = false;
      // fixed, composed moment for the quiet version (after Phoenix's audit sweep)
      this.step(0, 0.016, false);
      if (this.usePost && this.postfx) this.postfx.render(5.2, 0.016);
      else this.renderer.render(this.scene, this.camera);
      return;
    }
    const minInterval = this.q.fpsCap ? 1000 / this.q.fpsCap : 0;
    if (minInterval && this.lastRender && now - this.lastRender < minInterval - 1.5) return;
    const rawDt = this.last ? (now - this.last) / 1000 : 0.016;
    this.last = now;
    this.lastRender = now;
    const dt = clamp(rawDt, 0.001, 0.08);
    getGovernor().tick(rawDt * 1000);

    this.dirty = false;
    this.step(dt, dt, true);
    if (this.usePost && this.postfx) this.postfx.render(this.t, dt);
    else this.renderer.render(this.scene, this.camera);
  };

  private step(tIncrement: number, dt: number, animate: boolean) {
    this.t += tIncrement;

    const revealTarget = this.reduced ? 1 : smoothstep(0, 0.3, this.viewLocal);
    this.reveal = animate ? damp(this.reveal, revealTarget, 7.5, dt) : 1;

    if (animate) {
      const ptx = this.mobile ? 0 : this.pointerTargetX;
      const pty = this.mobile ? 0 : this.pointerTargetY;
      this.pointerX = damp(this.pointerX, ptx, 4.2, dt);
      this.pointerY = damp(this.pointerY, pty, 4.2, dt);
      this.dragY = damp(this.dragY, this.dragTargetY, 7, dt);
      this.dragX = damp(this.dragX, this.dragTargetX, 7, dt);
    }

    const st = this.state;
    st.reveal = this.reveal;
    st.local = this.viewLocal;
    st.pointerX = this.pointerX;
    st.pointerY = this.pointerY;

    const r = this.reveal;
    const s = this.baseScale * (0.88 + 0.12 * r);
    const rotY = this.dragY + (this.mobile ? 0 : (this.viewLocal - 0.5) * 0.26);
    for (let i = 0; i < this.slots.length; i++) {
      const holder = this.slots[i].holder;
      holder.visible = i === this.active;
      if (i === this.active) {
        holder.scale.setScalar(s);
        holder.position.y = -0.42 * (1 - r);
        holder.rotation.y = rotY;
        holder.rotation.x = this.dragX;
      }
    }
    if (this.exhibit) {
      this.exhibit.update(this.reduced ? 5.2 : this.t, this.reduced ? 0 : dt, st);
    }

    // camera: shifted via setViewOffset in computeLayout; pointer nudges the vantage
    const cam = this.camera;
    if (this.mobile) {
      cam.position.set(0, 0.7, 19.5);
      cam.lookAt(0, 0.7, 0);
    } else {
      const px = this.pointerX * 0.34;
      const py = -this.pointerY * 0.2;
      cam.position.set(px, 0.55 + py, cam.position.z);
      cam.lookAt(px, 0.55 + py, 0);
    }
  }

  private computeLayout = () => {
    if (this.failed || this.disposed) return;
    const w = Math.max(1, this.stage.clientWidth || window.innerWidth);
    const h = Math.max(1, this.stage.clientHeight || window.innerHeight);
    this.w = w;
    this.h = h;
    const aspect = w / h;
    const mobile = w < 860;
    this.mobile = mobile;
    const cap = mobile ? Math.min(this.q.dpr, this.q.tier === 'high' ? 1.5 : 1.0) : this.q.dpr;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    if (this.postfx) this.postfx.resize(w, h);

    const cam = this.camera;
    cam.aspect = aspect;
    cam.fov = 32;
    if (mobile) {
      cam.position.set(0, 0.7, 19.5);
      cam.lookAt(0, 0.7, 0);
      const baseFy = 0.5 + 0.7 / (2 * 19.5 * TAN16);
      const targetFy = 0.29;
      cam.setViewOffset(w, h, 0, (baseFy - targetFy) * h, w, h);
      this.baseScale = 0.84;
      this.cameraBaseY = 0.7;
    } else {
      const z = 9.8 * clamp(1.6 / aspect, 1, 1.22);
      cam.position.set(0, 0.55, z);
      cam.lookAt(0, 0.55, 0);
      const baseFy = 0.5 + 0.55 / (2 * z * TAN16);
      const targetFy = 0.515;
      const mirror = document.documentElement.dir === 'rtl' ? 1 : -1;
      cam.setViewOffset(w, h, mirror * 0.21 * w, (baseFy - targetFy) * h, w, h);
      this.baseScale = clamp((0.9 * aspect) / 1.6, 0.7, 0.9);
      this.cameraBaseY = 0.55;
    }
    cam.updateProjectionMatrix();
    this.dirty = true;
  };

  /** Re-run layout when the page direction (LTR/RTL) or locale changes. */
  refreshDirection() {
    this.computeLayout();
  }

  private onResize = () => {
    this.computeLayout();
  };

  private onQuality = () => {
    this.q = getQualityConfig();
    this.usePost = this.q.postfx && !!this.postfx;
    getGovernor().reset();
    this.computeLayout();
    this.dirty = true;
    if (this.running) this.start();
  };

  private onReducedChange = (e: MediaQueryListEvent) => {
    this.reduced = e.matches;
    this.dirty = true;
    if (this.reduced) {
      this.reveal = 1;
      this.dragY = 0;
      this.dragX = 0;
      this.dragTargetY = 0;
      this.dragTargetX = 0;
    }
  };

  private onDown = (e: PointerEvent) => {
    if (this.failed || this.disposed) return;
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const target = e.target as Element | null;
    if (target && typeof target.closest === 'function') {
      if (target.closest('a, button, article, nav, [data-no-drag]')) return;
    }
    this.dragging = true;
    this.lastDX = e.clientX;
    this.lastDY = e.clientY;
    this.stage.dataset.dragging = 'true';
    this.dirty = true;
  };

  private onMove = (e: PointerEvent) => {
    if (this.failed || this.disposed) return;
    if (e.pointerType !== 'touch') {
      const r = this.stage.getBoundingClientRect();
      this.pointerTargetX = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1);
      this.pointerTargetY = clamp(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1, -1, 1);
    }
    if (!this.dragging) return;
    const dx = e.clientX - this.lastDX;
    const dy = e.clientY - this.lastDY;
    this.lastDX = e.clientX;
    this.lastDY = e.clientY;
    this.dragTargetY = clamp(this.dragTargetY + dx * 0.0065, -0.72, 0.72);
    this.dragTargetX = clamp(this.dragTargetX + dy * 0.0042, -0.3, 0.3);
    this.dirty = true;
  };

  private onUp = () => {
    if (!this.dragging) return;
    this.dragging = false;
    delete this.stage.dataset.dragging;
  };

  private onBlur = () => {
    this.onUp();
    this.pointerTargetX = 0;
    this.pointerTargetY = 0;
  };

  private onVisibility = () => {
    if (document.hidden) {
      if (this.running) this.stop();
      this.inView = false;
    } else if (!this.inView && this.isStageInView()) {
      this.setInView(true);
    }
  };

  private isStageInView() {
    const r = this.stage.getBoundingClientRect();
    const vh = window.innerHeight || this.h;
    return r.bottom > 0 && r.top < vh;
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    if (this.failed) return;
    this.failed = true;
    this.stop();
    this.canvas.dataset.webgl = 'failed';
    this.onFail?.();
  };

  /** Recompute scroll view if the stage is visible but Work's observer missed an update. */
  refresh() {
    if (!this.inView && this.isStageInView() && !document.hidden) this.setInView(true);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.inView = false;
    if (this.io) {
      this.io.disconnect();
      this.io = null;
    }
    if (this.ro) {
      this.ro.disconnect();
      this.ro = null;
    }
    this.mq?.removeEventListener?.('change', this.onReducedChange);
    window.removeEventListener('bm-quality-change', this.onQuality as EventListener);
    if (this.prefetchTimer) window.clearTimeout(this.prefetchTimer);
    this.wrapper.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost);

    for (const slot of this.slots) {
      try {
        slot.exhibit?.dispose?.();
      } catch {
        /* noop */
      }
      try {
        disposeTree(slot.holder);
      } catch {
        /* noop */
      }
    }
    this.slots = [];
    this.exhibit = null;
    try {
      this.postfx?.dispose();
    } catch {
      /* noop */
    }
    try {
      this.env?.dispose();
    } catch {
      /* noop */
    }
    try {
      this.renderer?.dispose();
    } catch {
      /* noop */
    }
    if (typeof this.onFail === 'function') {
      /* keep reference */
    }
  }
}
