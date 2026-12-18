import * as THREE from 'three';
import { getQualityConfig } from '../perf/quality';

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOutCubic = (x: number) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export type RGB = [number, number, number];
export function hexToRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function hexToColor(hex: string, mul = 1): THREE.Color {
  const [r, g, b] = hexToRgb(hex);
  return new THREE.Color(r * mul, g * mul, b * mul);
}
export function rgba(hex: string, alpha: number) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
}

/** Soft radial glow sprite texture, cached per color. */
const glowCache = new Map<string, THREE.Texture>();
export function radialTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,.35)'): THREE.Texture {
  const key = inner + '|' + mid;
  const cached = glowCache.get(key);
  if (cached) return cached;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  glowCache.set(key, tex);
  return tex;
}

/** Soft additive glow plane. */
export function makeGlow(color: string, size: number, opacity = 0.6): THREE.Mesh {
  const [r, g, b] = hexToRgb(color).map((v) => Math.round(v * 255));
  const mat = new THREE.MeshBasicMaterial({
    map: radialTexture(`rgba(${r},${g},${b},1)`, `rgba(${r},${g},${b},.32)`),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.userData.baseOpacity = opacity;
  return mesh;
}

/** Cheap studio gradient environment (256×128 canvas → PMREM) for low tier (and balanced).
    Uses only THREE core PMREMGenerator — no post-processing addons. */
export function createGradientEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070c12';
  ctx.fillRect(0, 0, 256, 128);
  let g = ctx.createRadialGradient(190, 28, 0, 190, 28, 120);
  g.addColorStop(0, 'rgba(255,236,205,0.95)');
  g.addColorStop(0.45, 'rgba(244,199,123,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  g = ctx.createRadialGradient(42, 72, 0, 42, 72, 96);
  g.addColorStop(0, 'rgba(127,233,255,0.7)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(70, 38, 116, 9);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const target = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return target.texture;
}

/** Deterministic pseudo-random generator so every render is art-directable. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A rounded rectangle THREE.Shape centred on the origin. */
export function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A thin glowing ring (torus) lying on the XZ plane by default. */
export function makeRing(radius: number, tube: number, color: string, opacity = 1, segments = 128): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: hexToColor(color),
    transparent: opacity < 1,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, segments), mat);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

/** A tiny soft particle cloud; returns points + update for slow drift. */
export function makeDust(count: number, spread: number, color: string, seed = 7, size = 0.035): THREE.Points {
  const rand = mulberry32(seed);
  const n = Math.max(8, Math.round(count * getQualityConfig().particleScale));
  const pos = new Float32Array(n * 3);
  const seeds = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (rand() - 0.5) * spread;
    pos[i * 3 + 1] = (rand() - 0.5) * spread * 0.65;
    pos[i * 3 + 2] = (rand() - 0.5) * spread * 0.7;
    seeds[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: hexToColor(color) },
      uSize: { value: size },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uSize;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.22 + aSeed * 19.0) * 0.14;
        p.y += cos(uTime * 0.18 + aSeed * 31.0) * 0.12;
        p.z += sin(uTime * 0.15 + aSeed * 11.0) * 0.1;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * uPixelRatio * (0.6 + aSeed * 1.4) * (240.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
        vAlpha = 0.25 + 0.55 * (0.5 + 0.5 * sin(uTime * 0.9 + aSeed * 40.0));
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(uColor, a * vAlpha);
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = (mesh as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat?.dispose();
  });
}
