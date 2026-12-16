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
  radialTexture,
  smoothstep,
} from '../kit';
import type { Exhibit, ExhibitFactory } from './types';

const TAU = Math.PI * 2;

/** Inverted-U arch band: outer radius R, band thickness t, legs down to baseY, arc centred at springY. */
function archShape(R: number, t: number, baseY: number, springY: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-R, baseY);
  s.lineTo(-R, springY);
  s.absarc(0, springY, R, Math.PI, 0, true);
  s.lineTo(R, baseY);
  s.lineTo(R - t, baseY);
  s.lineTo(R - t, springY);
  s.absarc(0, springY, R - t, 0, Math.PI, false);
  s.lineTo(-(R - t), baseY);
  s.closePath();
  return s;
}

/** Centre-line of the arch band, for the glowing inlay. */
function archInlayPoints(R: number, t: number, baseY: number, springY: number, z: number): THREE.Vector3[] {
  const rc = R - t / 2;
  const y0 = baseY + 0.05;
  const pts: THREE.Vector3[] = [new THREE.Vector3(-rc, y0, z), new THREE.Vector3(-rc, springY - 0.12, z)];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI - (i / N) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(a) * rc, springY + Math.sin(a) * rc, z));
  }
  pts.push(new THREE.Vector3(rc, springY - 0.12, z), new THREE.Vector3(rc, y0, z));
  return pts;
}

function spiralPoints(arm: number, turns: number, r0: number, r1: number, z: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const N = 200;
  for (let i = 0; i <= N; i++) {
    const f = i / N;
    const th = f * turns * TAU + arm * Math.PI;
    const r = r0 + (r1 - r0) * f;
    pts.push(new THREE.Vector3(Math.cos(th) * r, Math.sin(th) * r, z));
  }
  return pts;
}

/** Rose-window lattice of hairline spokes behind the arches. */
function buildRose(accent: THREE.Color, cyan: THREE.Color): THREE.LineSegments {
  const pos: number[] = [];
  const col: number[] = [];
  const seg = (x1: number, y1: number, x2: number, y2: number, c: THREE.Color, k: number) => {
    pos.push(x1, y1, 0, x2, y2, 0);
    col.push(c.r * k, c.g * k, c.b * k, c.r * k, c.g * k, c.b * k);
  };
  const ring = (r: number, n: number, c: THREE.Color, k: number) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU;
      const a1 = ((i + 1) / n) * TAU;
      seg(Math.cos(a0) * r, Math.sin(a0) * r, Math.cos(a1) * r, Math.sin(a1) * r, c, k);
    }
  };
  ring(2.46, 120, accent, 1.15);
  ring(2.24, 108, accent, 0.62);
  ring(1.64, 96, accent, 0.42);
  ring(1.06, 80, accent, 0.36);
  ring(0.56, 64, cyan, 0.62);
  // 24 long rays
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const long = i % 2 === 0;
    const r0 = long ? 0.6 : 1.08;
    const r1 = long ? 2.22 : 1.62;
    seg(Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1, long ? accent : cyan, long ? 0.82 : 0.5);
  }
  // 12-point star between the inner rings
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * TAU + 0.13;
    const a1 = ((i + 1) / 12) * TAU + 0.13;
    seg(Math.cos(a0) * 1.06, Math.sin(a0) * 1.06, Math.cos(a1) * 1.64, Math.sin(a1) * 1.64, accent, 0.62);
    seg(Math.cos(a0) * 0.56, Math.sin(a0) * 0.56, Math.cos(a1) * 1.06, Math.sin(a1) * 1.06, cyan, 0.42);
  }
  // little finials at the outer ring
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + TAU / 48;
    const r = 2.46;
    seg(Math.cos(a) * (r - 0.09), Math.sin(a) * (r - 0.09), Math.cos(a) * (r + 0.07), Math.sin(a) * (r + 0.07), cyan, 0.7);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  return lines;
}

export const createQuantumExhibit: ExhibitFactory = (accent: string): Exhibit => {
  const root = new THREE.Group();
  root.name = 'exhibit-quantum';

  const gold = new THREE.Color(accent);
  const cyan = new THREE.Color('#7fe9ff');
  const goldRaw = hexToColor(accent);
  const cyanRaw = hexToColor('#7fe9ff');

  // ---------- materials ----------
  // NOTE: RoomEnvironment radiance is huge; any envMapIntensity on a large
  // metal surface reflects >1 HDR and explodes under bloom. Keep env at 0,
  // use warm dark-gold diffuse + a restrained emissive, and let small inlays glow.
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b58a4c'),
    metalness: 0.86,
    roughness: 0.46,
    clearcoat: 0.15,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.0,
    emissive: new THREE.Color('#f7cd80'),
    emissiveIntensity: 0.045,
  });
  const darkMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c1319'),
    metalness: 0.7,
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.0,
  });
  const darkerMetal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#070c10'),
    metalness: 0.6,
    roughness: 0.52,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.0,
  });

  // ---------- rig ----------
  const archGroup = new THREE.Group();
  archGroup.rotation.x = -0.045;
  root.add(archGroup);

  // ---------- rose window (backdrop) ----------
  const rose = buildRose(gold, cyan);
  rose.position.set(0, 0.18, -2.06);
  archGroup.add(rose);

  const haloGold = makeGlow(accent, 7.2, 0.055);
  haloGold.position.set(0, 0.3, -2.3);
  archGroup.add(haloGold);
  const haloCyan = makeGlow('#7fe9ff', 4.4, 0.03);
  haloCyan.position.set(0, 0.15, -2.15);
  archGroup.add(haloCyan);

  // ---------- palace arches ----------
  const archDefs = [
    { R: 2.34, t: 0.085, spring: 0.06, z: -1.52 },
    { R: 2.02, t: 0.08, spring: 0.16, z: -1.14 },
    { R: 1.74, t: 0.074, spring: 0.26, z: -0.77 },
    { R: 1.5, t: 0.068, spring: 0.35, z: -0.4 },
    { R: 1.3, t: 0.062, spring: 0.42, z: -0.05 },
  ];
  const baseY = -1.7;
  const archGlowZ = 1.28;
  const archMats: THREE.MeshPhysicalMaterial[] = [];
  const inlayMats: THREE.MeshBasicMaterial[] = [];
  const archGlows: THREE.Mesh[] = [];
  const finials: THREE.Mesh[] = [];
  archDefs.forEach((d, i) => {
    const geo = new THREE.ExtrudeGeometry(archShape(d.R, d.t, baseY, d.spring), {
      depth: 0.15,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 22,
      steps: 1,
    });
    geo.translate(0, 0, -0.075);
    const mat = goldMat.clone();
    mat.color = new THREE.Color('#b58a4c').multiplyScalar(0.78 + i * 0.045);
    mat.roughness = 0.46 + i * 0.02;
    mat.envMapIntensity = 0.0;
    mat.emissiveIntensity = 0.05;
    archMats.push(mat);
    const arch = new THREE.Mesh(geo, mat);
    arch.position.z = d.z;
    archGroup.add(arch);

    // luminous inlay along the arch crown
    const inlayCurve = new THREE.CatmullRomCurve3(archInlayPoints(d.R, d.t, baseY, d.spring, 0), false, 'centripetal');
    const inlayGeo = new THREE.TubeGeometry(inlayCurve, 90, 0.011, 4, false);
    const inlayMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.95, 0.68, 0.3),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    inlayMats.push(inlayMat);
    const inlay = new THREE.Mesh(inlayGeo, inlayMat);
    inlay.position.z = d.z + 0.088;
    archGroup.add(inlay);

    // finial — a small jewelled gold octahedron at the apex
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), goldMat);
    finial.position.set(0, d.spring + d.R + 0.075, d.z + 0.02);
    finial.rotation.z = Math.PI / 4;
    archGroup.add(finial);
    finials.push(finial);

    const glow = makeGlow(accent, 0.62, 0.08);
    glow.position.set(0, d.spring + d.R + 0.08, archGlowZ + i * 0.01);
    archGroup.add(glow);
    archGlows.push(glow);
  });

  // stepped plinth under the palace
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(5.04, 0.2, 2.62, 4, 0.07), darkMetal);
  plinth.position.set(0, -1.8, -0.72);
  archGroup.add(plinth);
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.03, 0.035), goldMat);
  plinthTrim.position.set(0, -1.705, 0.588);
  archGroup.add(plinthTrim);
  const plinthTrim2 = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.022, 0.03), goldMat);
  plinthTrim2.position.set(0, -1.85, 0.6);
  archGroup.add(plinthTrim2);
  const plinthGlow = makeGlow(accent, 5.2, 0.014);
  plinthGlow.position.set(0, -1.72, 0.52);
  plinthGlow.rotation.x = -0.5;
  archGroup.add(plinthGlow);

  // ---------- wafer medallion ----------
  const medallion = new THREE.Group();
  medallion.position.set(0, -0.1, 0.62);
  medallion.rotation.x = -0.38;
  root.add(medallion);

  const waferBody = new THREE.Mesh(
    (() => {
      const g = new THREE.CylinderGeometry(1.74, 1.74, 0.13, 112, 1, false);
      g.rotateX(Math.PI / 2);
      return g;
    })(),
    darkMetal
  );
  medallion.add(waferBody);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.046, 12, 160), goldMat);
  rim.position.z = 0.055;
  medallion.add(rim);
  const rimInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.63, 0.013, 8, 140),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.9, 0.62, 0.28),
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  rimInner.position.z = 0.075;
  medallion.add(rimInner);

  // eigenmode wafer surface
  const surfaceUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uGold: { value: goldRaw.clone() },
    uCyan: { value: cyanRaw.clone() },
  };
  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: surfaceUniforms,
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uReveal;',
      'uniform vec3 uGold;',
      'uniform vec3 uCyan;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float a = atan(p.y, p.x);',
      '  vec3 col = mix(vec3(0.006, 0.011, 0.018), vec3(0.024, 0.044, 0.062), smoothstep(0.0, 0.95, r));',
      '  float sweep = pow(0.5 + 0.5 * cos(a - 2.35 + r * 0.6), 5.0);',
      '  col += uGold * sweep * 0.04 * smoothstep(0.12, 0.9, r);',
      '  float groove = smoothstep(0.86, 1.0, 0.5 + 0.5 * sin(r * 88.0));',
      '  col *= 1.0 - groove * 0.4;',
      '  float fineRings = smoothstep(0.95, 1.0, 0.5 + 0.5 * sin(r * 31.0));',
      '  col += uGold * fineRings * 0.055;',
      '  float m1 = sin(r * 30.0 - uTime * 2.1) * exp(-r * r * 2.7);',
      '  float m2 = sin(r * 15.0 - uTime * 1.15 + 1.2) * smoothstep(0.12, 0.55, r) * smoothstep(1.0, 0.6, r);',
      '  float ang = 0.6 + 0.4 * cos(a * 5.0 + uTime * 0.32);',
      '  float eigen = max(0.0, m1 * 0.55 + m2 * 0.8) * ang;',
      '  col += uGold * eigen * 0.28;',
      '  float cm = pow(max(0.0, sin(r * 11.0 - uTime * 1.7 + 0.6)), 6.0) * smoothstep(0.92, 0.25, r);',
      '  col += uCyan * cm * 0.18;',
      '  float sp = smoothstep(0.994, 1.0, cos(a * 48.0));',
      '  col += uGold * sp * 0.09 * smoothstep(0.2, 0.86, r);',
      '  float edge = smoothstep(1.0, 0.86, r);',
      '  col *= 0.35 + 0.65 * edge;',
      '  col *= 0.18 + 0.82 * uReveal;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}',
    ].join('\n'),
  });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(1.68, 128), surfaceMat);
  surface.position.z = 0.069;
  medallion.add(surface);

  // outer gold ring segments sitting on the wafer
  for (const r of [1.56, 1.61]) {
    const g = new THREE.Mesh(
      new THREE.TorusGeometry(r, r === 1.56 ? 0.014 : 0.007, 8, 150),
      r === 1.56 ? goldMat : new THREE.MeshBasicMaterial({
        color: new THREE.Color().setRGB(1.05, 0.72, 0.32),
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    g.position.z = 0.085;
    medallion.add(g);
  }

  // ---------- superconducting meander (twin interleaved spirals) ----------
  const spiralGroup = new THREE.Group();
  spiralGroup.position.z = 0.0;
  medallion.add(spiralGroup);
  const armCurves: THREE.CatmullRomCurve3[] = [];
  const spiralMats: THREE.MeshPhysicalMaterial[] = [];
  for (let arm = 0; arm < 2; arm++) {
    const pts = spiralPoints(arm, 3.0, 0.66, 1.48, 0.105);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    armCurves.push(curve);
    const geo = new THREE.TubeGeometry(curve, 190, 0.037, 6, false);
    const mat = goldMat.clone();
    mat.color = new THREE.Color('#c99a55');
    mat.roughness = 0.42;
    mat.metalness = 0.82;
    mat.emissiveIntensity = 0.07;
    mat.envMapIntensity = 0.0;
    spiralMats.push(mat);
    spiralGroup.add(new THREE.Mesh(geo, mat));
  }

  // flux beads racing around the meander
  type Bead = { group: THREE.Group; curve: THREE.CatmullRomCurve3; speed: number; offset: number };
  const beads: Bead[] = [];
  const beadGlowTex = radialTexture('rgba(255,246,225,1)', 'rgba(255,214,150,.35)');
  for (let i = 0; i < 4; i++) {
    const grp = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.15, 0.86, 0.45), toneMapped: false })
    );
    grp.add(core);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: beadGlowTex,
        color: new THREE.Color().setRGB(1.0, 0.72, 0.34),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.scale.setScalar(0.4);
    grp.add(sprite);
    spiralGroup.add(grp);
    beads.push({ group: grp, curve: armCurves[i % 2], speed: i < 2 ? 0.1 : 0.135, offset: [0.05, 0.55, 0.2, 0.72][i] });
  }

  // ---------- pedestal + transmon qubit ----------
  const pedestal = new THREE.Group();
  medallion.add(pedestal);
  const pCyl = (r: number, h: number, z: number, mat: THREE.Material) => {
    const g = new THREE.CylinderGeometry(r, r, h, 48);
    g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.z = z;
    return m;
  };
  pedestal.add(pCyl(0.5, 0.09, 0.115, darkMetal));
  pedestal.add(pCyl(0.34, 0.1, 0.2, darkMetal));
  for (const [r, z, tube] of [
    [0.47, 0.165, 0.022],
    [0.31, 0.255, 0.017],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 48), goldMat);
    ring.position.z = z;
    pedestal.add(ring);
  }
  const pedestalGlow = makeGlow('#7fe9ff', 0.82, 0.09);
  pedestalGlow.position.set(0, 0, 0.292);
  medallion.add(pedestalGlow);

  const qubit = new THREE.Group();
  qubit.position.set(0, 0, 0.76);
  medallion.add(qubit);
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.44, 0.075, 2, 0.07), goldMat);
    pad.position.set(side * 0.215, 0.015, 0);
    pad.rotation.z = side * -0.08;
    qubit.add(pad);
    // tuning lead — a tiny gold pin entering each pad
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), goldMat);
    lead.rotation.z = Math.PI / 2;
    lead.position.set(side * 0.44, 0.015, 0);
    qubit.add(lead);
  }
  const junctionMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0d3038'),
    emissive: new THREE.Color('#9ff4ff'),
    emissiveIntensity: 1.0,
    metalness: 0.3,
    roughness: 0.3,
  });
  const junction = new THREE.Mesh(new RoundedBoxGeometry(0.115, 0.15, 0.06, 3, 0.025), junctionMat);
  junction.position.set(0, 0.015, 0.005);
  qubit.add(junction);
  const coreGlow = makeGlow('#9ff4ff', 0.95, 0.11);
  coreGlow.position.set(0, 0.015, 0.3);
  qubit.add(coreGlow);
  const warmGlow = makeGlow(accent, 1.0, 0.055);
  warmGlow.position.set(0, 0.015, 0.12);
  qubit.add(warmGlow);

  // orbital rings around the junction — the two-level system
  const orbGold = new THREE.Mesh(
    new THREE.TorusGeometry(0.43, 0.012, 6, 64),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(1.0, 0.74, 0.36),
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  orbGold.position.z = 0.03;
  qubit.add(orbGold);
  const orbCyan = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.01, 6, 72),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.3, 0.85, 1.0),
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  orbCyan.position.z = 0.035;
  orbCyan.rotation.x = 0.62;
  qubit.add(orbCyan);

  // ---------- field arcs from qubit out to the palace ----------
  const arcGroup = new THREE.Group();
  root.add(arcGroup);
  const arcGlowTex = radialTexture('rgba(210,250,255,1)', 'rgba(127,233,255,.32)');
  type Arc = { curve: THREE.CatmullRomCurve3; speed: number; offset: number; bead: THREE.Mesh; glow: THREE.Sprite; mat: THREE.MeshBasicMaterial };
  const arcs: Arc[] = [];
  const arcDefs: { start: [number, number, number]; m1: [number, number, number]; m2: [number, number, number]; end: [number, number, number]; cyan: boolean }[] = [
    { start: [0.06, 0.62, 1.26], m1: [0.28, 1.7, 0.7], m2: [0.12, 2.36, -0.2], end: [0, 2.46, -1.62], cyan: false },
    { start: [0.3, 0.46, 1.3], m1: [0.8, 1.32, 0.78], m2: [1.02, 2.14, -0.15], end: [1.12, 2.2, -1.58], cyan: true },
    { start: [0.38, 0.2, 1.3], m1: [1.08, 0.94, 0.74], m2: [1.9, 1.64, -0.12], end: [2.0, 1.68, -1.52], cyan: true },
    { start: [0.34, -0.02, 1.28], m1: [1.18, 0.3, 0.8], m2: [2.32, 0.72, 0.02], end: [2.39, 0.74, -1.26], cyan: false },
  ];
  arcDefs.forEach((def, k) => {
    for (const side of k === 0 ? [1] : [-1, 1]) {
      const mirror = (p: [number, number, number]): [number, number, number] => [p[0] * side, p[1], p[2]];
      const curve = new THREE.CatmullRomCurve3(
        [mirror(def.start), mirror(def.m1), mirror(def.m2), mirror(def.end)].map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        'centripetal'
      );
      const mat = new THREE.MeshBasicMaterial({
        color: def.cyan ? new THREE.Color().setRGB(0.24, 0.68, 0.86) : new THREE.Color().setRGB(0.85, 0.6, 0.28),
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 34, 0.011, 4, false), mat);
      arcGroup.add(tube);
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 8, 6),
        new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.15, 0.9, 0.55), toneMapped: false })
      );
      arcGroup.add(bead);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: arcGlowTex,
          color: def.cyan ? new THREE.Color().setRGB(0.42, 0.85, 1.0) : new THREE.Color().setRGB(0.95, 0.68, 0.32),
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      glow.scale.setScalar(0.27);
      arcGroup.add(glow);
      arcs.push({ curve, speed: 0.12 + k * 0.012, offset: (k * 0.37 + (side === 1 ? 0.0 : 0.43)) % 1, bead, glow, mat });
    }
  });
  const qubitGlow = makeGlow('#86f0ff', 1.5, 0.09);
  qubitGlow.position.set(0, 0.17, 1.34);
  root.add(qubitGlow);

  // ---------- dust ----------
  const dustWarm = makeDust(110, 9.5, accent, 13, 0.026);
  dustWarm.position.set(0, 0.1, -0.6);
  root.add(dustWarm);
  const dustCool = makeDust(55, 8.5, '#8fefff', 29, 0.022);
  dustCool.position.set(0, 0.1, -0.4);
  root.add(dustCool);

  // ---------- lights ----------
  const warmLight = new THREE.PointLight(0xffd7a0, 0.55, 10, 2);
  warmLight.position.set(2.1, 1.4, 3.0);
  root.add(warmLight);
  const cyanLight = new THREE.PointLight(0x7fe9ff, 0.35, 8, 2);
  cyanLight.position.set(-2.2, -0.4, 2.8);
  root.add(cyanLight);

  // ---------- animation state ----------
  const clock = { t: 0 };
  const tmp = new THREE.Vector3();
  const beadPositions: [number, number][] = [
    [0.04, 0.56],
    [0.3, 0.82],
  ];

  const update = (t: number, dt: number, state: { reveal: number; local: number; pointerX: number; pointerY: number }) => {
    clock.t += dt;
    const reveal = clamp(state.reveal);
    const e = easeOutCubic(reveal);
    const tt = t;

    // whole-object presence: gentle float, scroll + pointer parallax
    root.position.y = Math.sin(tt * 0.52) * 0.035;
    const targetRotY = state.pointerX * 0.13 + Math.sin(tt * 0.17) * 0.035 + (state.local - 0.5) * 0.11;
    const targetRotX = state.pointerY * 0.055;
    root.rotation.y += (targetRotY - root.rotation.y) * Math.min(1, dt * 3.2);
    root.rotation.x += (targetRotX - root.rotation.x) * Math.min(1, dt * 3.2);

    // arches breathe in sequence; the palace "wakes" from the inside out
    archMats.forEach((m, i) => {
      const wave = 0.5 + 0.5 * Math.sin(tt * 1.05 - i * 0.72 + 0.4);
      m.emissiveIntensity = (0.04 + 0.07 * wave * wave) * (0.25 + 0.75 * e);
      (archGlows[i].material as THREE.MeshBasicMaterial).opacity = (0.025 + 0.03 * wave) * e;
      finials[i].rotation.y = tt * 0.6 * (i % 2 === 0 ? 1 : -1);
      inlayMats[i].opacity = (0.08 + 0.22 * wave * wave) * e;
    });
    rose.rotation.z = tt * 0.035;
    (rose.material as THREE.LineBasicMaterial).opacity = (0.2 + 0.06 * Math.sin(tt * 0.7)) * (0.15 + 0.85 * e);
    (haloGold.material as THREE.MeshBasicMaterial).opacity = 0.028 * (0.55 + 0.45 * e) * (0.82 + 0.18 * Math.sin(tt * 0.63));
    (haloCyan.material as THREE.MeshBasicMaterial).opacity = 0.016 * (0.5 + 0.5 * e);

    // eigenmode ripples on the wafer
    surfaceUniforms.uTime.value = tt;
    surfaceUniforms.uReveal.value = 0.15 + 0.85 * e;

    // meander slowly precesses; beads race along both arms
    spiralGroup.rotation.z = tt * 0.055 + (state.local - 0.5) * 0.12;
    spiralMats.forEach((m, i) => {
      m.emissiveIntensity = (0.04 + 0.03 * Math.sin(tt * 1.7 + i * 1.4)) * (0.2 + 0.8 * e);
    });
    beads.forEach((b, i) => {
      const u = (b.offset + tt * b.speed) % 1;
      const [a, z] = beadPositions[i % 2];
      // each bead traverses the entire arm: ease in, dwell near the centre coil, race out
      const uu = Math.pow(u, 0.86);
      b.curve.getPointAt(clamp(uu, 0.002, 0.998), tmp);
      b.group.position.set(tmp.x, tmp.y, 0.105);
      const fade = smoothstep(0, 0.06, u) * smoothstep(1, 0.9, u) * (0.25 + 0.75 * e);
      b.group.scale.setScalar(0.55 + 0.45 * fade);
      ((b.group.children[1] as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.3 * fade;
      void a;
      void z;
    });

    // qubit: gentle levitation, junction pulse, orbital rings
    qubit.position.y = Math.sin(tt * 1.25) * 0.04;
    qubit.position.z = 0.76 + Math.sin(tt * 0.9 + 0.6) * 0.03;
    qubit.rotation.z = Math.sin(tt * 0.62) * 0.06;
    const pulse = 0.5 + 0.5 * Math.sin(tt * 2.1);
    junctionMat.emissiveIntensity = (0.35 + 0.75 * pulse) * (0.3 + 0.7 * e);
    (coreGlow.material as THREE.MeshBasicMaterial).opacity = (0.06 + 0.05 * pulse) * e;
    (warmGlow.material as THREE.MeshBasicMaterial).opacity = 0.05 * (0.6 + 0.4 * Math.sin(tt * 1.1 + 1.2)) * e;
    (qubitGlow.material as THREE.MeshBasicMaterial).opacity = (0.055 + 0.035 * pulse) * e;
    (pedestalGlow.material as THREE.MeshBasicMaterial).opacity = (0.045 + 0.025 * pulse) * e;
    orbGold.rotation.z = tt * 0.55;
    orbGold.scale.setScalar(1 + 0.03 * Math.sin(tt * 2.1));
    orbCyan.rotation.y = tt * 0.4;
    orbCyan.rotation.z = tt * 0.22;
    (orbGold.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.16 * pulse;

    // field arcs: beads coast outward, arcs shimmer
    arcs.forEach((a, i) => {
      const u = (a.offset + tt * a.speed + (state.local - 0.5) * 0.06) % 1;
      a.curve.getPointAt(clamp(u, 0.002, 0.998), tmp);
      a.bead.position.copy(tmp);
      a.glow.position.copy(tmp);
      const fade = smoothstep(0, 0.08, u) * smoothstep(1, 0.86, u) * e;
      (a.glow.material as THREE.SpriteMaterial).opacity = 0.26 * fade;
      a.bead.scale.setScalar(0.55 + 0.6 * fade);
      a.mat.opacity = (0.1 + 0.12 * Math.sin(tt * 0.9 + i * 0.7) ** 2) * e;
    });

    ((dustWarm.material as THREE.ShaderMaterial).uniforms.uTime as { value: number }).value = tt;
    ((dustCool.material as THREE.ShaderMaterial).uniforms.uTime as { value: number }).value = tt * 0.8 + 3.0;
    warmLight.intensity = 0.55 * (0.55 + 0.45 * e);
    cyanLight.intensity = 0.35 * (0.5 + 0.5 * e);
  };

  const dispose = () => {
    disposeTree(root);
  };

  return { root, update, dispose };
};
