import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  clamp,
  disposeTree,
  easeOutCubic,
  hexToColor,
  lerp,
  makeDust,
  makeGlow,
  mulberry32,
  roundedRectShape,
  smoothstep,
} from '../kit';
import type { Exhibit, ExhibitFactory } from './types';

const TAU = Math.PI * 2;
const GOLD = '#f4c77b';

type Ctx2D = CanvasRenderingContext2D & { letterSpacing?: string };

function font(ctx: CanvasRenderingContext2D, f: string, ls = '0px') {
  ctx.font = f;
  (ctx as Ctx2D).letterSpacing = ls;
}

function hairline(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number, color: string, w = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function checkMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string, w = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.5, cy + s * 0.02);
  ctx.lineTo(cx - s * 0.12, cy + s * 0.4);
  ctx.lineTo(cx + s * 0.55, cy - s * 0.42);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** 4096 × 256 band texture: n → φ(n) pairs 823..826, gold rules, tick marks. */
function paintRibbon(canvas: HTMLCanvasElement) {
  const W = 4096;
  const H = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b2f27');
  bg.addColorStop(0.46, '#0a2a23');
  bg.addColorStop(1, '#041511');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // periodic satin sheen
  for (let i = 0; i < 4; i++) {
    const x0 = i * 1024;
    const g = ctx.createLinearGradient(x0, 0, x0 + 1024, 0);
    g.addColorStop(0, 'rgba(169,247,201,0)');
    g.addColorStop(0.16, 'rgba(169,247,201,0.12)');
    g.addColorStop(0.5, 'rgba(244,199,123,0.07)');
    g.addColorStop(0.84, 'rgba(169,247,201,0.1)');
    g.addColorStop(1, 'rgba(169,247,201,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, 1024, H);
  }
  const pairs: [string, string][] = [
    ['823', '822'],
    ['824', '408'],
    ['825', '400'],
    ['826', '348'],
  ];
  // continuous top / bottom gold rules + ticks
  for (let x = 0; x <= W; x += 32) {
    const long = x % 128 === 0;
    ctx.fillStyle = long ? 'rgba(255,224,168,0.55)' : 'rgba(255,224,168,0.26)';
    ctx.fillRect(x, long ? 22 : 30, 2, long ? 12 : 6);
    ctx.fillRect(x, H - (long ? 34 : 36), 2, long ? 12 : 6);
  }
  ctx.fillStyle = 'rgba(255,224,168,0.9)';
  ctx.fillRect(0, 15, W, 3);
  ctx.fillRect(0, H - 18, W, 3);

  pairs.forEach(([n, phi], i) => {
    const x0 = i * 1024;
    // faint section divider
    if (i > 0) {
      ctx.fillStyle = 'rgba(255,224,168,0.28)';
      ctx.fillRect(x0 - 1, 44, 2, H - 88);
    }
    // tiny column captions
    font(ctx, '500 21px "JetBrains Mono Variable", "JetBrains Mono", monospace', '5px');
    ctx.fillStyle = 'rgba(169,247,201,0.72)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('n', x0 + 58, 64);
    ctx.fillText('\u03c6(n)', x0 + 760, 64);
    ctx.fillStyle = 'rgba(244,199,123,0.7)';
    ctx.textAlign = 'right';
    ctx.fillText('ERD\u0150S #415', x0 + 994, 64);

    // big n
    font(ctx, '800 190px "Archivo Variable", "Archivo", "Helvetica Neue", sans-serif', '-5px');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(169,247,201,0.7)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#f6fff9';
    ctx.fillText(n, x0 + 46, 198);
    const nw = ctx.measureText(n).width;
    ctx.shadowBlur = 0;

    // gold arrow
    const ax0 = x0 + 46 + nw + 30;
    const ax1 = ax0 + 58;
    const ay = 144;
    ctx.strokeStyle = '#ffd79a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(ax0, ay);
    ctx.lineTo(ax1, ay);
    ctx.stroke();
    ctx.fillStyle = '#ffd79a';
    ctx.beginPath();
    ctx.moveTo(ax1 + 20, ay);
    ctx.lineTo(ax1 - 8, ay - 17);
    ctx.lineTo(ax1 - 8, ay + 17);
    ctx.closePath();
    ctx.fill();

    // φ(n) in gold serif
    font(ctx, 'italic 400 112px "Instrument Serif", Georgia, serif', '0px');
    ctx.fillStyle = '#ffdca4';
    ctx.shadowColor = 'rgba(244,199,123,0.65)';
    ctx.shadowBlur = 16;
    const px = ax1 + 46;
    ctx.fillText('\u03c6', px, 168);
    const pw = ctx.measureText('\u03c6').width;
    font(ctx, 'italic 400 176px "Instrument Serif", Georgia, serif', '0px');
    ctx.fillStyle = '#ffe5b8';
    ctx.fillText(phi, px + pw + 14, 202);
    ctx.shadowBlur = 0;
  });
  ctx.textAlign = 'left';
}

/** 900 × 1188 front plaque: the proof certificate. */
function paintPlaque(canvas: HTMLCanvasElement) {
  const W = 900;
  const H = 1188;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#051a14');
  bg.addColorStop(0.5, '#03110d');
  bg.addColorStop(1, '#041510');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // faint radial glow behind QED
  const rg = ctx.createRadialGradient(W / 2, 330, 20, W / 2, 330, 430);
  rg.addColorStop(0, 'rgba(169,247,201,0.10)');
  rg.addColorStop(1, 'rgba(169,247,201,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);
  // inner hairline frame
  ctx.strokeStyle = 'rgba(244,199,123,0.3)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  // corner ticks
  ctx.strokeStyle = 'rgba(244,199,123,0.75)';
  ctx.lineWidth = 3;
  for (const [cx, cy, sx, sy] of [
    [20, 20, 1, 1],
    [W - 20, 20, -1, 1],
    [20, H - 20, 1, -1],
    [W - 20, H - 20, -1, -1],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * 26, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * 26);
    ctx.stroke();
  }
  ctx.textBaseline = 'alphabetic';

  // header
  font(ctx, '500 25px "JetBrains Mono Variable", "JetBrains Mono", monospace', '9px');
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(169,247,201,0.9)';
  ctx.shadowColor = 'rgba(169,247,201,0.55)';
  ctx.shadowBlur = 10;
  ctx.fillText('ERD\u0150S PROBLEM #415', W / 2, 92);
  ctx.shadowBlur = 0;
  hairline(ctx, 72, 122, W - 72, 'rgba(244,199,123,0.6)', 2);
  ctx.fillStyle = '#ffdca4';
  ctx.beginPath();
  ctx.moveTo(W / 2, 113);
  ctx.lineTo(W / 2 + 10, 122);
  ctx.lineTo(W / 2, 131);
  ctx.lineTo(W / 2 - 10, 122);
  ctx.closePath();
  ctx.fill();

  // giant QED with the QED block
  font(ctx, 'italic 400 306px "Instrument Serif", Georgia, serif', '-2px');
  const qw = ctx.measureText('QED').width;
  const block = 82;
  const gap = 26;
  const total = block + gap + qw;
  const sx = (W - total) / 2;
  const baseY = 432;
  const blockY = baseY - 196 - block / 2 + 4;
  // glowing block
  ctx.save();
  ctx.shadowColor = 'rgba(169,247,201,0.95)';
  ctx.shadowBlur = 34;
  const bgq = ctx.createLinearGradient(0, blockY, 0, blockY + block);
  bgq.addColorStop(0, '#eafff3');
  bgq.addColorStop(1, '#9ff6c8');
  ctx.fillStyle = bgq;
  ctx.fillRect(sx, blockY, block, block);
  ctx.restore();
  // inner cut of the QED block
  ctx.fillStyle = '#04130f';
  ctx.fillRect(sx + 22, blockY + 22, block - 44, block - 44);
  // QED in gold
  ctx.save();
  ctx.shadowColor = 'rgba(244,199,123,0.6)';
  ctx.shadowBlur = 30;
  const qg = ctx.createLinearGradient(0, 230, 0, 420);
  qg.addColorStop(0, '#fff0d2');
  qg.addColorStop(0.55, '#ffd694');
  qg.addColorStop(1, '#eab35f');
  ctx.fillStyle = qg;
  ctx.textAlign = 'left';
  ctx.fillText('QED', sx + block + gap, baseY);
  ctx.restore();

  hairline(ctx, W / 2 - 96, 512, W / 2 + 96, 'rgba(244,199,123,0.7)', 2);
  ctx.fillStyle = '#ffdca4';
  ctx.beginPath();
  ctx.moveTo(W / 2, 503);
  ctx.lineTo(W / 2 + 9, 512);
  ctx.lineTo(W / 2, 521);
  ctx.lineTo(W / 2 - 9, 512);
  ctx.closePath();
  ctx.fill();

  // kernel-checked · n = 826
  font(ctx, '500 24px "JetBrains Mono Variable", "JetBrains Mono", monospace', '8px');
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(169,247,201,0.82)';
  ctx.fillText('KERNEL-CHECKED AT', W / 2, 592);
  font(ctx, '800 74px "Archivo Variable", "Archivo", "Helvetica Neue", sans-serif', '1px');
  ctx.fillStyle = '#f4fff8';
  ctx.shadowColor = 'rgba(169,247,201,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillText('n = 826', W / 2, 678);
  ctx.shadowBlur = 0;
  hairline(ctx, 72, 728, W - 72, 'rgba(244,199,123,0.32)', 2);

  // certificate rows
  const rows = ['0 sorry \u00b7 0 native_decide', '7,778 lines \u00b7 9 modules', 'standard axioms only'];
  rows.forEach((row, i) => {
    const y = 800 + i * 62;
    ctx.fillStyle = '#a9f7c9';
    ctx.shadowColor = 'rgba(169,247,201,0.8)';
    ctx.shadowBlur = 8;
    ctx.fillRect(76, y - 20, 11, 11);
    ctx.shadowBlur = 0;
    font(ctx, '500 27px "JetBrains Mono Variable", "JetBrains Mono", monospace', '1px');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2f7ec';
    ctx.fillText(row, 108, y);
    checkMark(ctx, W - 82, y - 9, 26, '#ffd79a', 5);
  });

  // three resolved question seals
  const seals: [string, string][] = [
    ['Q1', 'NEGATIVE'],
    ['Q2', 'n = 826'],
    ['Q3', 'DENSITY'],
  ];
  seals.forEach(([q, tag], i) => {
    const cx = 186 + i * 264;
    const cy = 1022;
    const r = 44;
    ctx.save();
    ctx.shadowColor = 'rgba(169,247,201,0.65)';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(255,220,164,0.92)';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(169,247,201,0.08)';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    checkMark(ctx, cx, cy, 34, '#c9ffe4', 6);
    font(ctx, '500 21px "JetBrains Mono Variable", "JetBrains Mono", monospace', '5px');
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(238,255,247,0.92)';
    ctx.fillText(q + ' \u00b7 ' + tag, cx, cy + 84);
  });
  // footer
  font(ctx, '500 19px "JetBrains Mono Variable", "JetBrains Mono", monospace', '8px');
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(169,247,201,0.55)';
  ctx.fillText('LEAN 4 \u00b7 MATHLIB', W / 2, 1152);
  ctx.textAlign = 'left';
  (ctx as Ctx2D).letterSpacing = '0px';
}

/** Möbius band in the XZ plane; returns geometry + edge curve (one closed boundary of length 2 loops). */
function buildMobius(R: number, w: number, segU: number, segV: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const du = new THREE.Vector3();
  const dv = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i <= segU; i++) {
    const u = (i / segU) * TAU;
    const c = Math.cos(u / 2);
    const s = Math.sin(u / 2);
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j <= segV; j++) {
      const v = ((j / segV) * 2 - 1) * w;
      const r = R + v * c;
      pos.push(r * cu, v * s, r * su);
      du.set(-v * 0.5 * s * cu - r * su, v * 0.5 * c, -v * 0.5 * s * su + r * cu);
      dv.set(c * cu, s, c * su);
      n.copy(du).cross(dv).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(1 - i / segU, j / segV);
    }
  }
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j;
      const b = (i + 1) * (segV + 1) + j;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

function buildMobiusEdge(R: number, w: number, seg: number): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = (i / seg) * TAU * 2;
    const c = Math.cos(u / 2);
    const s = Math.sin(u / 2);
    const r = R + w * c;
    pts.push(new THREE.Vector3(r * Math.cos(u), w * s, r * Math.sin(u)));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  return new THREE.TubeGeometry(curve, 520, 0.017, 6, false);
}

/** Dashed "verified" halo behind the tablet. */
function buildHalo(accent: THREE.Color, gold: THREE.Color): THREE.LineSegments {
  const pos: number[] = [];
  const col: number[] = [];
  const push = (r: number, a0: number, a1: number, c: THREE.Color, k: number, steps: number) => {
    for (let i = 0; i < steps; i++) {
      const t0 = a0 + ((a1 - a0) * i) / steps;
      const t1 = a0 + ((a1 - a0) * (i + 1)) / steps;
      pos.push(Math.cos(t0) * r, Math.sin(t0) * r, 0, Math.cos(t1) * r, Math.sin(t1) * r, 0);
      col.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k);
    }
  };
  // broken outer ring — 72 ticks
  for (let i = 0; i < 72; i++) {
    const a0 = (i / 72) * TAU + 0.012;
    const a1 = ((i + 0.62) / 72) * TAU;
    push(2.4, a0, a1, i % 6 === 0 ? gold : accent, i % 6 === 0 ? 0.85 : 0.42, 3);
  }
  // thin full ring + inner arcs
  push(2.52, 0, TAU, accent, 0.28, 180);
  push(1.86, 0.18, Math.PI * 0.86, accent, 0.4, 40);
  push(1.86, Math.PI + 0.18, Math.PI * 1.86, accent, 0.4, 40);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.26;
    push(2.32, a, a + 0.16, gold, 0.7, 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  return new THREE.LineSegments(geo, mat);
}

export const createErdosExhibit: ExhibitFactory = (accent: string): Exhibit => {
  const root = new THREE.Group();
  root.name = 'exhibit-erdos';

  const mint = new THREE.Color(accent);
  const gold = new THREE.Color(GOLD);
  const mintRaw = hexToColor(accent);
  const goldRaw = hexToColor(GOLD);

  // ---------- ribbon textures ----------
  let dead = false;
  const ribbonCanvas = document.createElement('canvas');
  ribbonCanvas.width = 4096;
  ribbonCanvas.height = 256;
  paintRibbon(ribbonCanvas);
  const ribbonTex = new THREE.CanvasTexture(ribbonCanvas);
  ribbonTex.colorSpace = THREE.SRGBColorSpace;
  ribbonTex.wrapS = THREE.RepeatWrapping;
  ribbonTex.anisotropy = 4;

  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 900;
  plaqueCanvas.height = 1188;
  paintPlaque(plaqueCanvas);
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  plaqueTex.anisotropy = 4;

  if (document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        if (dead) return;
        paintRibbon(ribbonCanvas);
        ribbonTex.needsUpdate = true;
        paintPlaque(plaqueCanvas);
        plaqueTex.needsUpdate = true;
      })
      .catch(() => {});
  }

  // ---------- materials ----------
  // RoomEnvironment radiance is huge: keep env reflection near zero on large
  // metal surfaces, use warm brass diffuse + restrained emissive instead.
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b58a4c'),
    metalness: 0.94,
    roughness: 0.44,
    clearcoat: 0.3,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.0,
    emissive: gold.clone(),
    emissiveIntensity: 0.05,
  });
  const glassBody = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#04140f'),
    metalness: 0.82,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.03,
    emissive: new THREE.Color('#0d4032'),
    emissiveIntensity: 0.25,
  });
  const darkMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#07130f'),
    metalness: 0.88,
    roughness: 0.38,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.0,
  });

  // ---------- backdrop ----------
  const haloGold = makeGlow(GOLD, 6.4, 0.035);
  haloGold.position.set(0.4, 0.35, -2.35);
  root.add(haloGold);
  const haloMint = makeGlow(accent, 5.4, 0.045);
  haloMint.position.set(0, 0.1, -2.2);
  root.add(haloMint);

  // ---------- Möbius proof ribbon ----------
  const R = 1.74;
  const W = 0.33;
  const tilt = new THREE.Group();
  tilt.position.set(0, 0.14, 0);
  root.add(tilt);
  const spin = new THREE.Group();
  tilt.add(spin);

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e8f2ec'),
    map: ribbonTex,
    emissive: new THREE.Color('#c8ffe0'),
    emissiveMap: ribbonTex,
    emissiveIntensity: 0.5,
    metalness: 0.82,
    roughness: 0.36,
    clearcoat: 0.6,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.02,
    side: THREE.DoubleSide,
  });
  const ribbon = new THREE.Mesh(buildMobius(R, W, 280, 7), ribbonMat);
  ribbon.frustumCulled = false;
  spin.add(ribbon);

  const edgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(1.1, 0.8, 0.38),
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const edge = new THREE.Mesh(buildMobiusEdge(R, W, 520), edgeMat);
  edge.frustumCulled = false;
  spin.add(edge);

  // ---------- proof tablet ----------
  const tablet = new THREE.Group();
  tablet.position.set(0, 0.03, 0.34);
  root.add(tablet);

  const body = new THREE.Mesh(new RoundedBoxGeometry(1.66, 2.08, 0.16, 5, 0.075), glassBody);
  tablet.add(body);

  // gold bezel — rounded-rectangle frame
  const bezelShape = roundedRectShape(1.9, 2.32, 0.22);
  bezelShape.holes.push(roundedRectShape(1.66, 2.08, 0.17));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 10,
  });
  bezelGeo.translate(0, 0, -0.0425);
  const bezel = new THREE.Mesh(bezelGeo, goldMat);
  bezel.position.z = 0.112;
  tablet.add(bezel);

  // luminous certificate plaque
  const plaqueMat = new THREE.MeshBasicMaterial({
    map: plaqueTex,
    transparent: false,
    toneMapped: false,
  });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.98), plaqueMat);
  plaque.position.z = 0.094;
  tablet.add(plaque);

  // soft backlight + moving scanline
  const tabletGlow = makeGlow(accent, 3.2, 0.08);
  tabletGlow.position.set(0, 0.05, 0.12);
  root.add(tabletGlow);
  const scanTexCanvas = document.createElement('canvas');
  scanTexCanvas.width = 16;
  scanTexCanvas.height = 64;
  {
    const c = scanTexCanvas.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 64);
  }
  const scanTex = new THREE.CanvasTexture(scanTexCanvas);
  scanTex.colorSpace = THREE.SRGBColorSpace;
  const scanMat = new THREE.MeshBasicMaterial({
    map: scanTex,
    color: new THREE.Color().setRGB(0.75, 1.15, 0.92),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.13), scanMat);
  scan.position.set(0, 0, 0.113);
  tablet.add(scan);

  // ---------- nine-module proof skyline ----------
  const moduleLines = [121, 194, 298, 622, 737, 1199, 1391, 1475, 1741];
  const maxLines = Math.max(...moduleLines);
  const rail = new THREE.Mesh(new RoundedBoxGeometry(4.38, 0.085, 0.56, 3, 0.03), darkMetal);
  rail.position.set(0, -2.02, -0.56);
  root.add(rail);
  const railTrim = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.02, 0.016), goldMat);
  railTrim.position.set(0, -1.985, -0.283);
  root.add(railTrim);

  const barUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uMint: { value: mintRaw.clone() },
    uGold: { value: goldRaw.clone() },
  };
  const barGeo = new THREE.CylinderGeometry(0.083, 0.083, 1, 6, 1, false);
  barGeo.translate(0, 0.5, 0);
  const barMatBase = new THREE.ShaderMaterial({
    uniforms: barUniforms,
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec3 vN;',
      'varying vec3 vV;',
      'void main() {',
      '  vUv = uv;',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vN = normalize(mat3(modelMatrix) * normal);',
      '  vV = normalize(cameraPosition - wp.xyz);',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uReveal;',
      'uniform float uGlow;',
      'uniform float uPhase;',
      'uniform vec3 uMint;',
      'uniform vec3 uGold;',
      'varying vec2 vUv;',
      'varying vec3 vN;',
      'varying vec3 vV;',
      'void main() {',
      '  vec3 N = normalize(vN);',
      '  vec3 V = normalize(vV);',
      '  float fres = pow(1.0 - abs(dot(N, V)), 2.4);',
      '  float grad = smoothstep(0.0, 1.0, vUv.y);',
      '  float facet = 0.5 + 0.5 * abs(dot(N, normalize(vec3(0.35, 0.55, 0.75))));',
      '  vec3 col = vec3(0.006, 0.045, 0.034) * facet * 1.6;',
      '  float wave = 0.62 + 0.38 * sin(uTime * 1.7 - uPhase);',
      '  col += uMint * uGlow * (0.05 + 0.5 * grad * grad) * (0.5 + 0.5 * facet) * wave;',
      '  col += uMint * fres * (0.2 + 0.7 * grad) * 0.5;',
      '  float seam = smoothstep(0.78, 0.99, dot(N, normalize(vec3(0.0, 0.08, 1.0))));',
      '  col += uGold * seam * 0.12 * grad;',
      '  float scan = pow(max(0.0, sin(vUv.y * 20.0 - uTime * 2.4 + uPhase)), 12.0);',
      '  col += uMint * scan * 0.1 * uGlow;',
      '  gl_FragColor = vec4(col * (0.12 + 0.88 * uReveal), 1.0);',
      '}',
    ].join('\n'),
  });
  const bars: THREE.Mesh[] = [];
  const barTops: THREE.Mesh[] = [];
  const barBaseY = -1.975;
  const barZ = -0.56;
  for (let i = 0; i < moduleLines.length; i++) {
    const h = 0.3 + 2.45 * (moduleLines[i] / maxLines);
    const x = -1.9 + i * 0.475;
    const mat = barMatBase.clone();
    mat.uniforms = {
      ...barUniforms,
      uPhase: { value: i * 0.62 },
      uGlow: { value: 1 },
    };
    const m = new THREE.Mesh(barGeo, mat);
    m.position.set(x, barBaseY, barZ);
    m.scale.y = h;
    root.add(m);
    bars.push(m);
    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), goldMat);
    jewel.position.set(x, barBaseY + h + 0.075, barZ);
    jewel.rotation.y = i * 0.7;
    root.add(jewel);
    barTops.push(jewel);
  }

  // ---------- halo seal behind ----------
  const halo = buildHalo(mint, gold);
  halo.position.set(0, 0.16, -0.95);
  root.add(halo);

  // ---------- dust ----------
  const dustMint = makeDust(120, 8.6, accent, 31, 0.028);
  dustMint.position.set(0, 0.15, -0.5);
  root.add(dustMint);
  const dustGold = makeDust(55, 8.2, GOLD, 43, 0.024);
  dustGold.position.set(0, 0.15, -0.4);
  root.add(dustGold);

  // ---------- lights ----------
  const mintLight = new THREE.PointLight(0xb9ffe0, 2.4, 9, 2);
  mintLight.position.set(1.7, 1.1, 2.8);
  root.add(mintLight);
  const warmLight = new THREE.PointLight(0xffd9a0, 2.0, 9, 2);
  warmLight.position.set(-2.1, 0.4, 2.6);
  root.add(warmLight);

  // ---------- animation ----------
  const ease = (x: number) => easeOutCubic(clamp(x));
  const update = (t: number, dt: number, state: { reveal: number; local: number; pointerX: number; pointerY: number }) => {
    const e = ease(state.reveal);
    const rv = 0.12 + 0.88 * e;

    root.position.y = Math.sin(t * 0.55) * 0.03;
    const tRotY = state.pointerX * 0.12 + Math.sin(t * 0.19) * 0.035 + (state.local - 0.5) * 0.12;
    const tRotX = state.pointerY * 0.05;
    root.rotation.y += (tRotY - root.rotation.y) * Math.min(1, dt * 3);
    root.rotation.x += (tRotX - root.rotation.x) * Math.min(1, dt * 3);

    // ribbon: flows around the tablet, slowly precessing
    spin.rotation.y = -0.42 + t * 0.21 + (state.local - 0.5) * 0.5;
    tilt.rotation.x = 0.8 + Math.sin(t * 0.31) * 0.035 + state.pointerY * 0.045 - (1 - e) * 0.1;
    tilt.rotation.z = -0.26 + Math.sin(t * 0.24) * 0.035 + state.pointerX * 0.035;
    tilt.position.y = 0.14 + Math.sin(t * 0.7 + 0.6) * 0.05;
    ribbonMat.emissiveIntensity = (0.3 + 0.34 * e) * (0.92 + 0.12 * Math.sin(t * 1.1));
    edgeMat.opacity = (0.25 + 0.22 * e);

    // tablet levitation + scan sweep
    tablet.position.y = 0.03 + Math.sin(t * 0.82 + 0.4) * 0.05;
    tablet.rotation.y = state.pointerX * 0.16 + Math.sin(t * 0.33) * 0.028;
    tablet.rotation.x = -0.05 + state.pointerY * 0.055 + Math.sin(t * 0.41) * 0.012;
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.35 - 0.6);
    const qed = 0.5 + 0.5 * Math.sin(t * 0.9 + 0.8);
    const b = 0.92 + 0.22 * qed;
    plaqueMat.color.setRGB(0.62 * b + 0.05 * e, 0.64 * b + 0.05 * e, 0.58 * b + 0.04 * e);
    const su = (t * 0.17 + 0.18) % 1;
    scan.position.y = -0.98 + su * 1.96;
    scanMat.opacity = 0.2 * Math.sin(Math.PI * su) * e;
    (tabletGlow.material as any).opacity = (0.045 + 0.03 * qed) * e;

    // proof skyline: a check-wave travels from the short left modules to the tall right ones
    barUniforms.uTime.value = t;
    barUniforms.uReveal.value = e;
    bars.forEach((m, i) => {
      const wave = 0.5 + 0.5 * Math.sin(t * 1.7 - i * 0.62);
      (m.material as THREE.ShaderMaterial).uniforms.uGlow.value = (0.5 + 0.5 * wave) * (0.25 + 0.75 * e) * (0.7 + 0.3 * wave);
      m.scale.y = 0.3 + 2.45 * (moduleLines[i] / maxLines);
      const top = barBaseY + m.scale.y;
      barTops[i].position.y = top + 0.075 + Math.sin(t * 1.5 + i * 0.62) * 0.02;
      barTops[i].rotation.y = t * 0.55 + i * 0.7;
    });

    halo.rotation.z = t * 0.045;
    (halo.material as any).opacity = (0.1 + 0.04 * Math.sin(t * 0.8)) * (0.25 + 0.75 * e);

    (haloGold.material as any).opacity = 0.03 * (0.5 + 0.5 * e) * (0.8 + 0.2 * qed);
    (haloMint.material as any).opacity = 0.04 * (0.45 + 0.55 * e) * (0.82 + 0.18 * pulse);

    ((dustMint.material as THREE.ShaderMaterial).uniforms.uTime as { value: number }).value = t;
    ((dustGold.material as THREE.ShaderMaterial).uniforms.uTime as { value: number }).value = t * 0.8 + 2.0;
    mintLight.intensity = 2.4 * (0.5 + 0.5 * e) * (0.85 + 0.15 * pulse);
    warmLight.intensity = 2.0 * (0.5 + 0.5 * e);
    void rv;
  };

  const dispose = () => {
    dead = true;
    disposeTree(root);
    ribbonTex.dispose();
    plaqueTex.dispose();
    scanTex.dispose();
  };

  return { root, update, dispose };
};
