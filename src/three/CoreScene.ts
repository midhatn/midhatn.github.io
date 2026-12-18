import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getGovernor, getQualityConfig } from '../perf/quality';
import {
  clamp,
  createGradientEnvironment,
  damp,
  disposeTree,
  easeOutCubic,
  hexToColor,
  hexToRgb,
  makeDust,
  makeGlow,
  mulberry32,
  radialTexture,
  smoothstep,
} from './kit';
import type { PostFX } from './postfx';

export interface CoreSceneHandle {
  toggleLid: () => boolean;
  dispose: () => void;
}

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function drawTraceField(ctx: CanvasRenderingContext2D, S: number, opts: { dense?: boolean } = {}) {
  const rand = mulberry32(415);
  ctx.clearRect(0, 0, S, S);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const step = S / 22;
  // Manhattan routed traces
  for (let i = 0; i < 58; i++) {
    let x = Math.floor(rand() * 20 + 1) * step;
    let y = Math.floor(rand() * 20 + 1) * step;
    const gold = i % 3 === 0;
    ctx.strokeStyle = gold ? 'rgba(232,186,112,.62)' : 'rgba(92,220,255,.55)';
    ctx.lineWidth = i % 5 === 0 ? 3.2 : 1.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      if (rand() > 0.5) x += (rand() > 0.5 ? 1 : -1) * step * (2 + Math.floor(rand() * 4));
      else y += (rand() > 0.5 ? 1 : -1) * step * (2 + Math.floor(rand() * 4));
      x = clamp(x, step, S - step);
      y = clamp(y, step, S - step);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = gold ? '#f4cf8b' : '#8feaff';
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 6 : 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pads around edge
  for (let i = 0; i < 24; i++) {
    const t = (i + 0.5) / 24;
    const p = t * S;
    ctx.fillStyle = i % 2 ? 'rgba(244,205,140,.8)' : 'rgba(120,232,255,.7)';
    const m = S * 0.055;
    ctx.fillRect(p - 5, m, 10, 18);
    ctx.fillRect(p - 5, S - m - 18, 10, 18);
    ctx.fillRect(m, p - 5, 18, 10);
    ctx.fillRect(S - m - 18, p - 5, 18, 10);
  }
  if (opts.dense) {
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = 'rgba(95,180,205,.16)';
      ctx.lineWidth = 1;
      const x = rand() * S;
      const y = rand() * S;
      const len = 20 + rand() * 80;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() > 0.5 ? len : 0), y + (rand() > 0.5 ? len : 0));
      ctx.stroke();
    }
  }
}

function makeDieTexture(size = 1024): THREE.CanvasTexture {
  return canvasTexture(size, (ctx, S) => {
    ctx.fillStyle = '#071018';
    ctx.fillRect(0, 0, S, S);
    // subtle inner glow
    const g = ctx.createRadialGradient(S * 0.5, S * 0.5, 0, S * 0.5, S * 0.5, S * 0.62);
    g.addColorStop(0, 'rgba(44,120,150,.5)');
    g.addColorStop(0.55, 'rgba(14,44,60,.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // die seal ring
    ctx.strokeStyle = 'rgba(244,199,123,.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, S - 84, S - 84);
    ctx.strokeStyle = 'rgba(127,233,255,.3)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(58, 58, S - 116, S - 116);
    // circuit blocks around edges
    const rand = mulberry32(88);
    for (let i = 0; i < 26; i++) {
      const bx = 100 + Math.floor(rand() * 10) * 82;
      const by = 100 + Math.floor(rand() * 10) * 82;
      if (bx > 300 && bx < 720 && by > 300 && by < 720) continue;
      ctx.strokeStyle = i % 3 ? 'rgba(127,233,255,.38)' : 'rgba(244,199,123,.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, 44 + rand() * 28, 44 + rand() * 28);
      ctx.fillStyle = i % 3 ? 'rgba(127,233,255,.45)' : 'rgba(244,199,123,.55)';
      ctx.fillRect(bx + 8, by + 8, 10, 10);
    }
    // corner markers
    for (const [cx, cy] of [[112, 112], [S - 112, 112], [112, S - 112], [S - 112, S - 112]]) {
      ctx.strokeStyle = 'rgba(244,199,123,.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#0a0f14';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // Monogram etched in the middle
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(127,233,255,.8)';
    ctx.shadowBlur = 42;
    const grad = ctx.createLinearGradient(0, 330, 0, 690);
    grad.addColorStop(0, '#f7f2e5');
    grad.addColorStop(0.55, '#9ff1ff');
    grad.addColorStop(1, '#f4c77b');
    ctx.fillStyle = grad;
    ctx.font = '800 330px "Archivo", "Arial Black", sans-serif';
    ctx.fillText('MN', S / 2, S / 2 - 8);
    ctx.restore();
    ctx.font = '500 28px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(244,199,123,.9)';
    ctx.textAlign = 'center';
    ctx.fillText('B A R E   M E T A L   /   2 0 2 6', S / 2, S - 132);
    ctx.fillStyle = 'rgba(241,237,228,.6)';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('FIG. 01  —  THE CORE', S / 2, 142);
    // fine grid
    ctx.strokeStyle = 'rgba(127,233,255,.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 16; i++) {
      const p = (S / 16) * i;
      ctx.beginPath(); ctx.moveTo(p, 80); ctx.lineTo(p, S - 80); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(80, p); ctx.lineTo(S - 80, p); ctx.stroke();
    }
  });
}

function makeLidTexture(size = 1024): THREE.CanvasTexture {
  return canvasTexture(size, (ctx, S) => {
    const g = ctx.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#1a2831');
    g.addColorStop(0.45, '#0e171d');
    g.addColorStop(1, '#1d2c36');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    // brushed metal streaks
    const rand = mulberry32(51);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.012 + rand() * 0.035) + ')';
      ctx.lineWidth = 1;
      const y = rand() * S;
      const x = rand() * S;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 80 + rand() * 260, y + (rand() - 0.5) * 2); ctx.stroke();
    }
    // chamfered frame
    ctx.strokeStyle = 'rgba(244,199,123,.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(52, 52, S - 104, S - 104);
    ctx.strokeStyle = 'rgba(127,233,255,.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(70, 70, S - 140, S - 140);
    // corner registration ticks
    ctx.strokeStyle = 'rgba(244,199,123,.9)';
    ctx.lineWidth = 4;
    for (const [x, y, dx, dy] of [[52, 52, 1, 1], [S - 52, 52, -1, 1], [52, S - 52, 1, -1], [S - 52, S - 52, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(x + 34 * dx, y); ctx.lineTo(x, y); ctx.lineTo(x, y + 34 * dy); ctx.stroke();
    }
    // etched monogram
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,.8)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    const gold = ctx.createLinearGradient(0, 300, 0, 720);
    gold.addColorStop(0, '#f8e4b9');
    gold.addColorStop(0.5, '#d3a55c');
    gold.addColorStop(1, '#9a7238');
    ctx.fillStyle = gold;
    ctx.font = '800 390px "Archivo", "Arial Black", sans-serif';
    ctx.fillText('MN', S / 2, S / 2 - 12);
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.32)';
    ctx.lineWidth = 1.5;
    ctx.font = '500 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(241,237,228,.72)';
    ctx.fillText('B A R E   M E T A L   ·   2 6', S / 2, S - 126);
    ctx.fillStyle = 'rgba(244,199,123,.85)';
    ctx.font = '500 24px "JetBrains Mono", monospace';
    ctx.fillText('MN-26  /  ENGINEERED BELOW THE STACK', S / 2, 150);
    // fine microchannels
    ctx.strokeStyle = 'rgba(127,233,255,.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const x = 120 + i * 68;
      ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x, 265); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, S - 200); ctx.lineTo(x, S - 265); ctx.stroke();
    }
  });
}

export async function createCoreScene(canvas: HTMLCanvasElement): Promise<CoreSceneHandle | null> {
  const cfg0 = getQualityConfig();
  const TEX = cfg0.textureSize;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setClearColor('#05080b', 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg0.dpr));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05080b');
  scene.fog = new THREE.FogExp2('#05080b', 0.036);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0.35, 9.3);

  // Only high/balanced tiers download the post-processing chunk; low renders directly with the cheap gradient env.
  let fx: typeof import('./postfx') | null = null;
  if (cfg0.postfx) {
    try {
      fx = await import('./postfx');
    } catch (err) {
      console.warn('[hero] post-processing chunk unavailable; using direct rendering.', err);
    }
  }
  const env = fx ? fx.createEnvironment(renderer, cfg0.tier) : createGradientEnvironment(renderer);
  scene.environment = env;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const px = { x: 0, y: 0 };
  const current = { x: 0, y: 0 };

  // RTL: the hero stage is mirrored horizontally while the chip counter-mirrors its own x scale,
  // so its engraved textures (MN / BARE METAL / die markings) still read correctly.
  let rtl = document.documentElement.dir === 'rtl';

  // ---------- lights ----------
  scene.add(new THREE.AmbientLight('#9cc9dc', 0.2));
  const key = new THREE.DirectionalLight('#fff1dc', 1.15);
  key.position.set(4.5, 7, 5.5);
  const rim = new THREE.DirectionalLight('#58c9ff', 0.85);
  rim.position.set(-6, 2.5, -4);
  const cyanLight = new THREE.PointLight('#7fe9ff', 9, 8, 2);
  cyanLight.position.set(0, 1.1, 0.7);
  const goldLight = new THREE.PointLight('#ffc16b', 5, 9, 2);
  goldLight.position.set(2.7, 1.7, 2.4);

  // ---------- world ----------
  const world = new THREE.Group();
  world.scale.x = rtl ? -1 : 1;
  scene.add(world);
  // Lights live inside the mirrored world so key/rim/point lights mirror consistently with the chip.
  world.add(key, rim, cyanLight, goldLight);

  // background glows (facing camera)
  const bgGlow = makeGlow('#2f9fc4', 13, 0.26);
  bgGlow.position.set(2.4, 0.35, -5.2);
  world.add(bgGlow);
  const bgGold = makeGlow('#f4c77b', 6.5, 0.15);
  bgGold.position.set(4.2, 2.4, -4.2);
  world.add(bgGold);
  const bgCyan = makeGlow('#5bd8ff', 7, 0.16);
  bgCyan.position.set(-0.8, -1.8, -4.0);
  world.add(bgCyan);

  const dust = makeDust(260, 15, '#9deeff', 17, 0.045);
  dust.position.set(1.7, 0.2, -0.8);
  world.add(dust);
  const dust2 = makeDust(90, 12, '#f4c77b', 29, 0.035);
  dust2.position.set(2.0, 0.3, 0.6);
  world.add(dust2);

  // ---------- chip rig ----------
  const chip = new THREE.Group();
  world.add(chip);

  const darkMetal = new THREE.MeshStandardMaterial({ color: '#0b141a', metalness: 0.86, roughness: 0.34 });
  const darkMetal2 = new THREE.MeshStandardMaterial({ color: '#111d26', metalness: 0.9, roughness: 0.3 });
  const gold = new THREE.MeshStandardMaterial({ color: '#e8b96b', metalness: 1, roughness: 0.24, emissive: '#5a3b12', emissiveIntensity: 0.35 });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: '#8fefff', toneMapped: false });

  // substrate
  const substrate = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.26, 3.5, 8, 0.14), darkMetal);
  substrate.position.y = 0;
  chip.add(substrate);

  // trace plane
  const tracePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.38, 3.38),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(TEX, (ctx, S) => drawTraceField(ctx, S, { dense: true })),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      opacity: 0.58,
    })
  );
  tracePlane.rotation.x = -Math.PI / 2;
  tracePlane.position.y = 0.138;
  chip.add(tracePlane);

  // top gold rim / bevel line
  const rimShape = new THREE.Shape();
  const rw = 3.52, rr = 0.17;
  rimShape.moveTo(-rw / 2 + rr, -rw / 2);
  rimShape.lineTo(rw / 2 - rr, -rw / 2);
  rimShape.quadraticCurveTo(rw / 2, -rw / 2, rw / 2, -rw / 2 + rr);
  rimShape.lineTo(rw / 2, rw / 2 - rr);
  rimShape.quadraticCurveTo(rw / 2, rw / 2, rw / 2 - rr, rw / 2);
  rimShape.lineTo(-rw / 2 + rr, rw / 2);
  rimShape.quadraticCurveTo(-rw / 2, rw / 2, -rw / 2, rw / 2 - rr);
  rimShape.lineTo(-rw / 2, -rw / 2 + rr);
  rimShape.quadraticCurveTo(-rw / 2, -rw / 2, -rw / 2 + rr, -rw / 2);
  const rimPts = rimShape.getPoints(64).map((p) => new THREE.Vector3(p.x, 0.141, p.y));
  const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
  const rimLine = new THREE.Line(rimGeo, new THREE.LineBasicMaterial({ color: '#e8b96b', transparent: true, opacity: 0.8, toneMapped: false }));
  chip.add(rimLine);

  // die (iridescent silicon)
  const dieMat = new THREE.MeshPhysicalMaterial({
    color: '#0b1a27',
    metalness: 0.92,
    roughness: 0.16,
    iridescence: 1,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [120, 640],
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.85,
  });
  const die = new THREE.Mesh(new RoundedBoxGeometry(1.72, 0.16, 1.72, 6, 0.07), dieMat);
  die.position.y = 0.23;
  chip.add(die);

  const dieTex = makeDieTexture(TEX);
  const dieFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.6),
    new THREE.MeshBasicMaterial({ map: dieTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.98 })
  );
  dieFace.rotation.x = -Math.PI / 2;
  dieFace.position.y = 0.316;
  chip.add(dieFace);
  // emissive under-die glow
  const dieGlow = makeGlow('#51d9ff', 3.2, 0.55);
  dieGlow.rotation.x = -Math.PI / 2;
  dieGlow.position.y = 0.19;
  chip.add(dieGlow);

  // gold bond pads around die
  const padGeo = new RoundedBoxGeometry(0.12, 0.045, 0.08, 2, 0.02);
  const pads = new THREE.InstancedMesh(padGeo, gold, 40);
  let pi = 0;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 10; i++) {
    const t = -0.63 + (i / 9) * 1.26;
    for (const s of [-1, 1]) {
      dummy.position.set(t, 0.15, s * 0.9);
      dummy.updateMatrix(); pads.setMatrixAt(pi++, dummy.matrix);
      dummy.position.set(s * 0.9, 0.15, t);
      dummy.updateMatrix(); pads.setMatrixAt(pi++, dummy.matrix);
    }
  }
  pads.instanceMatrix.needsUpdate = true;
  chip.add(pads);

  // perimeter pins (gull-wing-ish)
  const pinGeo = new RoundedBoxGeometry(0.075, 0.055, 0.2, 2, 0.02);
  const pins = new THREE.InstancedMesh(pinGeo, gold, 128);
  let pinIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const t = -1.32 + (i / 15) * 2.64;
      dummy.position.set(t, 0.02, side * 1.83);
      dummy.updateMatrix(); pins.setMatrixAt(pinIdx++, dummy.matrix);
      dummy.position.set(side * 1.83, 0.02, t);
      dummy.updateMatrix(); pins.setMatrixAt(pinIdx++, dummy.matrix);
      // top-side pads
      dummy.position.set(t, 0.135, side * 1.655);
      dummy.updateMatrix(); pins.setMatrixAt(pinIdx++, dummy.matrix);
      dummy.position.set(side * 1.655, 0.135, t);
      dummy.updateMatrix(); pins.setMatrixAt(pinIdx++, dummy.matrix);
    }
  }
  pins.count = pinIdx;
  pins.instanceMatrix.needsUpdate = true;
  chip.add(pins);

  // four gold mounting posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.3, 12), gold);
      post.position.set(sx * 1.5, 0.26, sz * 1.5);
      chip.add(post);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), gold);
      ball.position.set(sx * 1.5, 0.42, sz * 1.5);
      chip.add(ball);
    }
  }

  // ---------- lid ----------
  const lidRig = new THREE.Group();
  chip.add(lidRig);
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: '#1b2a34',
    metalness: 0.96,
    roughness: 0.26,
    clearcoat: 0.9,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.8,
  });
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.16, 2.9, 8, 0.08), lidMat);
  lidRig.add(lid);
  const lidTex = makeLidTexture(TEX);
  const lidTop = new THREE.Mesh(
    new THREE.PlaneGeometry(2.78, 2.78),
    new THREE.MeshStandardMaterial({
      map: lidTex,
      metalness: 0.86,
      roughness: 0.34,
      emissive: '#f4c77b',
      emissiveMap: lidTex,
      emissiveIntensity: 0.05,
      envMapIntensity: 0.9,
    })
  );
  lidTop.rotation.x = -Math.PI / 2;
  lidTop.position.y = 0.084;
  lidRig.add(lidTop);
  // lid edge glow line
  const lidEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new RoundedBoxGeometry(2.92, 0.17, 2.92, 4, 0.08)),
    new THREE.LineBasicMaterial({ color: '#f4c77b', transparent: true, opacity: 0.55, toneMapped: false })
  );
  lidRig.add(lidEdge);
  // corner standoffs on lid underside
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), gold);
    foot.position.set(sx * 1.15, -0.13, sz * 1.15);
    lidRig.add(foot);
  }

  // ---------- wafer / orbit rings ----------
  const ringRig = new THREE.Group();
  ringRig.position.y = 0.05;
  chip.add(ringRig);
  const ringMatCyan = new THREE.MeshBasicMaterial({ color: '#7fe9ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ringMatGold = new THREE.MeshBasicMaterial({ color: '#f4c77b', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.008, 6, 180), ringMatCyan);
  ring1.rotation.x = Math.PI / 2;
  ringRig.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.006, 6, 180), ringMatGold);
  ring2.rotation.x = Math.PI / 2;
  ringRig.add(ring2);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.004, 6, 200), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  ring3.rotation.x = Math.PI / 2;
  ringRig.add(ring3);
  const tickGeo = new THREE.BoxGeometry(0.018, 0.006, 0.11);
  const ticks = new THREE.InstancedMesh(tickGeo, new THREE.MeshBasicMaterial({ color: '#f4c77b', transparent: true, opacity: 0.6, toneMapped: false }), 72);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 2.86, 0, Math.sin(a) * 2.86);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    ticks.setMatrixAt(i, dummy.matrix);
  }
  ticks.instanceMatrix.needsUpdate = true;
  ringRig.add(ticks);
  ringRig.rotation.set(0.26, 0.0, -0.16);

  // orbiting glints
  const glintA = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), cyanGlow);
  const glintB = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshBasicMaterial({ color: '#f4c77b', toneMapped: false }));
  chip.add(glintA, glintB);

  // floor glow below chip
  const floorGlow = makeGlow('#34b7dd', 9.5, 0.34);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.set(1.8, -0.72, 0.4);
  world.add(floorGlow);
  // thin holographic floor rings
  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(2.62, 2.9, 160, 1),
    new THREE.MeshBasicMaterial({ color: '#3ec9ea', transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.set(2.6, -0.66, 0.4);
  world.add(floorRing);

  const post: PostFX | null = fx
    ? fx.createPostFX(renderer, scene, camera, { bloom: 0.52, radius: 0.48, threshold: 0.74, grain: 0.04, vignette: 0.54, aberration: 0.0011, samples: cfg0.msaa })
    : null;

  // ---------- state ----------
  let cfg = cfg0;
  let width = 1;
  let height = 1;
  let raf = 0;
  let running = false;
  let inView = true;
  let docVisible = !document.hidden;
  let dirty = true;
  let lastTick = 0;
  let lastRender = 0;
  let start = performance.now();
  let lidOpen = true;
  let lidValue = 1;
  let disposed = false;
  let intro = reduced ? 1 : 0;
  let usePost = cfg.postfx && !!post;

  function dprNow() {
    const base = Math.min(window.devicePixelRatio || 1, cfg.dpr);
    // Phones/tablets rarely benefit from >1.5x and fill-rate is the bottleneck.
    return width < 820 ? Math.min(base, 1.5) : base;
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    renderer.setPixelRatio(dprNow());
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    if (width < 820) {
      camera.fov = 34;
      camera.position.set(0, 0.35, 11.8);
      chip.position.set(0.62, 0.15, 0);
      chip.scale.set(0.6 * (rtl ? -1 : 1), 0.6, 0.6);
    } else {
      camera.fov = 30;
      camera.position.set(0, 0.42, 11.7);
      chip.position.set(1.84, 0.06, 0);
      chip.scale.set(rtl ? -1 : 1, 1, 1);
    }
    camera.updateProjectionMatrix();
    if (usePost && post) post.resize(width, height);
    dirty = true;
    if (reduced) syncLoop();
  }
  function onPointer(e: PointerEvent) {
    px.x = (e.clientX / window.innerWidth) * 2 - 1;
    px.y = (e.clientY / window.innerHeight) * 2 - 1;
  }
  function onDown(e: PointerEvent) {
    // clicking the right/empty canvas region toggles the lid; ignore text/buttons
    const target = e.target as HTMLElement | null;
    if (target && target.closest('a, button, input, [data-no-delid]')) return;
    lidOpen = !lidOpen;
    dirty = true;
    if (reduced) syncLoop();
  }

  function renderMotion(now: number) {
    const dt = 1 / 60;
    const t = (now - start) / 1000;
    if (!reduced) intro = Math.min(1, intro + dt / 1.7);
    const easeIntro = easeOutCubic(intro);

    current.x = damp(current.x, px.x, 2.4, dt);
    current.y = damp(current.y, px.y, 2.4, dt);

    // global float + pointer tilt
    const bob = reduced ? 0 : Math.sin(t * 0.55) * 0.07;
    chip.rotation.y = -0.42 + current.x * 0.26 + (1 - easeIntro) * 1.25 + (reduced ? 0 : Math.sin(t * 0.22) * 0.07);
    chip.rotation.x = 0.1 + current.y * 0.18 + (reduced ? 0 : Math.sin(t * 0.36 + 1) * 0.03);
    chip.rotation.z = -0.06 + current.x * 0.05;
    chip.position.y = (width < 820 ? 0.15 : 0.02) + bob + (1 - easeIntro) * -0.7;
    const cs = (width < 820 ? 0.6 : 1) * (0.82 + 0.18 * easeIntro);
    chip.scale.set(rtl ? -cs : cs, cs, cs);

    // lid: open = floating above; closed = resting
    lidValue = damp(lidValue, lidOpen ? 1 : 0, reduced ? 20 : 3.2, dt);
    const lift = lidValue;
    lidRig.position.set(-0.2 * lift, 0.58 + lift * 0.56 + (reduced ? 0 : Math.sin(t * 0.7) * 0.025 * lift), 0.26 * lift);
    lidRig.rotation.x = 0.58 * lift + current.y * 0.08;
    lidRig.rotation.y = 0.14 * lift + current.x * 0.1;
    lidRig.rotation.z = -0.09 * lift;
    (lidEdge.material as THREE.LineBasicMaterial).opacity = 0.35 + 0.35 * lift;
    cyanLight.intensity = 20 + 10 * lift;
    (dieGlow.material as THREE.MeshBasicMaterial).opacity = 0.42 + 0.3 * lift;

    // rings: counter-rotate, breathe
    ringRig.rotation.y = t * 0.09 + current.x * 0.16;
    ringRig.rotation.x = 0.26 + current.y * 0.08;
    (ring1.material as THREE.MeshBasicMaterial).opacity = 0.38 + 0.22 * Math.sin(t * 0.8) + 0.16;
    (ring2.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.14 * Math.sin(t * 0.6 + 2) + 0.08;

    const a = t * 0.36;
    glintA.position.set(Math.cos(a) * 2.5, 0.24 + Math.sin(a * 2.1) * 0.22, Math.sin(a) * 2.5);
    glintB.position.set(Math.cos(-a * 0.7 + 2) * 2.9, 0.18, Math.sin(-a * 0.7 + 2) * 2.9);

    // dust drift
    dust.rotation.y = t * 0.025;
    dust2.rotation.y = -t * 0.02;
    dust.position.y = 0.2 + Math.sin(t * 0.3) * 0.12;

    // subtle canvas exposure on scroll
    const scroll = clamp(window.scrollY / Math.max(1, window.innerHeight));
    camera.position.z = (width < 820 ? 11.8 : 11.7) + scroll * 0.8;
    camera.position.y = (width < 820 ? 0.35 : 0.42) + scroll * 0.2;
    camera.lookAt(rtl ? -0.15 : 0.15, 0.06, 0);
    camera.updateProjectionMatrix();

    if (usePost && post) post.render(reduced ? 5.2 : t, dt);
    else renderer.render(scene, camera);
  }

  function frame(now: number) {
    if (!running || disposed) return;
    if (!inView || !docVisible) { stopLoop(); return; }
    raf = requestAnimationFrame(frame);
    const rawDt = lastTick ? now - lastTick : 0;
    const minInterval = cfg.fpsCap ? 1000 / cfg.fpsCap : 0;
    if (minInterval && lastRender && now - lastRender < minInterval - 1.5) return;
    lastTick = now;
    lastRender = now;
    if (!reduced && rawDt > 0) getGovernor().tick(rawDt);
    renderMotion(now);
    if (reduced) {
      dirty = false;
      stopLoop();
    }
  }

  function startLoop() {
    if (running || disposed) return;
    if (!inView || !docVisible) return;
    if (reduced && !dirty) return;
    running = true;
    lastTick = 0;
    raf = requestAnimationFrame(frame);
  }
  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function syncLoop() {
    if (disposed) return;
    if (inView && docVisible && (!reduced || dirty)) startLoop();
    else stopLoop();
  }

  window.addEventListener('pointermove', onPointer, { passive: true });
  canvas.addEventListener('pointerdown', onDown);

  const ro = new ResizeObserver(layout);
  ro.observe(canvas);

  const io = new IntersectionObserver((entries) => {
    inView = entries[0]?.isIntersecting ?? true;
    if (inView) getGovernor().reset();
    syncLoop();
  }, { threshold: 0.01 });
  io.observe(canvas);
  const onVis = () => {
    docVisible = !document.hidden;
    getGovernor().reset();
    syncLoop();
  };
  document.addEventListener('visibilitychange', onVis);
  const onQuality = () => {
    cfg = getQualityConfig();
    usePost = cfg.postfx && !!post;
    getGovernor().reset();
    layout();
    dirty = true;
  };
  window.addEventListener('bm-quality-change', onQuality as EventListener);

  function applyDirection() {
    const next = document.documentElement.dir === 'rtl';
    if (next === rtl) return;
    rtl = next;
    world.scale.x = rtl ? -1 : 1;
    // Recompute chip counter-mirror scale and camera framing immediately (also redraws when reduced-motion paused).
    layout();
  }
  const dirObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver(applyDirection) : null;
  dirObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'lang'] });

  layout();
  start = performance.now();
  syncLoop();

  return {
    toggleLid() {
      lidOpen = !lidOpen;
      dirty = true;
      if (reduced) syncLoop();
      return lidOpen;
    },
    dispose() {
      disposed = true;
      stopLoop();
      dirObserver?.disconnect();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('bm-quality-change', onQuality as EventListener);
      canvas.removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', onVis);
      disposeTree(scene);
      env.dispose();
      post?.dispose();
      renderer.dispose();
    },
  };
}
