import * as THREE from 'three';
import type { Exhibit, ExhibitFactory } from './types';
import { disposeTree, hexToColor, makeDust, makeGlow, makeRing, mulberry32, smoothstep } from '../kit';

/* ------------------------------------------------------------------ *
 * PHOENIX — 4×5 XDNA AIE2 tile lattice, NTT butterfly arcs, a faceted
 * crystal shield and a restrained audit scan. The 42-tick gauge below
 * the shield encodes the public audit: 36 clear, 4 amber, 2 quarantined.
 * No "100%" iconography: the scan is a check, not a certificate.
 * ------------------------------------------------------------------ */

const COLS = 5;
const ROWS = 4;
const SP = 0.52;

const TILE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TILE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uScan;
  uniform float uReveal;
  uniform vec3 uAccent;
  uniform vec3 uWarm;
  varying vec2 vUv;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  float seg(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = sdRoundBox(p, vec2(0.84), 0.2);
    float edge = 1.0 - smoothstep(0.0, 0.07, abs(d));
    // inner hairline frame
    float d2 = sdRoundBox(p, vec2(0.66), 0.14);
    float edge2 = 1.0 - smoothstep(0.0, 0.035, abs(d2));
    // NTT butterfly: 2 in -> 2 out, crossing
    vec2 a = vec2(-0.33, 0.24);
    vec2 b = vec2(-0.33, -0.24);
    vec2 c = vec2(0.33, 0.24);
    vec2 e = vec2(0.33, -0.24);
    float ln = min(min(seg(p, a, c), seg(p, b, e)), min(seg(p, a, e), seg(p, b, c)));
    float lines = 1.0 - smoothstep(0.0, 0.05, ln);
    float dots = 1.0 - smoothstep(0.025, 0.085, length(p - a));
    dots += 1.0 - smoothstep(0.025, 0.085, length(p - b));
    dots += 1.0 - smoothstep(0.025, 0.085, length(p - c));
    dots += 1.0 - smoothstep(0.025, 0.085, length(p - e));
    float pattern = lines * 0.7 + dots * 0.85;
    float shimmer = 0.78 + 0.22 * sin(uTime * 1.7 + p.x * 4.0 + p.y * 3.0);
    vec3 hot = mix(uAccent, uWarm, 0.04 + 0.34 * uScan);
    vec3 col = hot * (edge * (0.22 + 0.86 * uPulse) + edge2 * 0.12 * shimmer + pattern * (0.14 + 0.66 * uPulse) * shimmer + 0.02 * (0.2 + uPulse));
    col += vec3(1.0, 0.52, 0.3) * uScan * edge * 0.22;
    col *= uReveal;
    gl_FragColor = vec4(col, 0.95);
  }
`;

const ARC_VERT = /* glsl */ `
  attribute vec2 aUv;
  attribute float aPhase;
  attribute float aSeed;
  varying vec2 vUv;
  varying float vPhase;
  varying float vSeed;
  void main() {
    vUv = aUv;
    vPhase = aPhase;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ARC_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uAccent;
  uniform vec3 uWarm;
  varying vec2 vUv;
  varying float vPhase;
  varying float vSeed;
  void main() {
    float pulse = pow(0.5 + 0.5 * sin(vUv.x * 5.5 - uTime * 3.6 + vPhase * 6.2831), 6.0);
    float base = 0.055 + 0.05 * sin(vUv.x * 3.14159);
    vec3 col = mix(uAccent * 0.7, uWarm * 1.55, pulse * 0.8);
    col *= base + 1.05 * pulse * (0.5 + 0.5 * vSeed);
    col *= 0.25 + 0.75 * uReveal;
    gl_FragColor = vec4(col, 0.9);
  }
`;

function hexShape(radius: number, hole?: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  if (hole) {
    const h = new THREE.Path();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * hole;
      const y = Math.sin(a) * hole;
      if (i === 0) h.moveTo(x, y);
      else h.lineTo(x, y);
    }
    h.closePath();
    s.holes.push(h);
  }
  return s;
}

export const createPhoenixExhibit: ExhibitFactory = (accent: string): Exhibit => {
  const root = new THREE.Group();
  const accentC = hexToColor(accent);
  const warmC = hexToColor('#ffe8c2');
  const rand = mulberry32(2026);

  // ---------- atmosphere ----------
  const glowBack = makeGlow('#8f74ff', 7.4, 0.085);
  glowBack.position.set(0, 0.12, -1.6);
  const glowCore = makeGlow(accent, 3.6, 0.09);
  glowCore.position.set(0, 0.35, -0.3);
  root.add(glowBack, glowCore);

  // ---------- lattice layout ----------
  interface TilePos {
    c: number;
    r: number;
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
  }
  const tilePos: TilePos[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      tilePos.push({
        c,
        r,
        x: (c - (COLS - 1) / 2) * SP,
        y: (r - (ROWS - 1) / 2) * SP,
        z: 0.1 + 0.06 * Math.cos(c * 1.15 + r * 0.85),
        rx: -0.08 * Math.sin(c * 0.9 + 0.3) + 0.04,
        ry: 0.1 * Math.cos(r * 0.8 + c * 0.4),
        rz: 0.04 * Math.sin(c * 0.7 + r * 1.1),
      });
    }
  }

  const lattice = new THREE.Group();
  lattice.position.set(0, 0.62, 0.1);

  // tile bodies
  const bodyShape = new THREE.Shape();
  {
    const w = 0.41;
    const h = 0.41;
    const rr = 0.075;
    const x = -w / 2;
    const y = -h / 2;
    bodyShape.moveTo(x + rr, y);
    bodyShape.lineTo(x + w - rr, y);
    bodyShape.quadraticCurveTo(x + w, y, x + w, y + rr);
    bodyShape.lineTo(x + w, y + h - rr);
    bodyShape.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    bodyShape.lineTo(x + rr, y + h);
    bodyShape.quadraticCurveTo(x, y + h, x, y + h - rr);
    bodyShape.lineTo(x, y + rr);
    bodyShape.quadraticCurveTo(x, y, x + rr, y);
  }
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.013,
    bevelSegments: 2,
    curveSegments: 5,
  });
  bodyGeo.translate(0, 0, -0.048);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0918,
    metalness: 0.6,
    roughness: 0.13,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.65,
    emissive: 0x160f38,
    emissiveIntensity: 0.9,
  });

  const glowGeo = new THREE.PlaneGeometry(0.4, 0.4);
  const tileGlowMats: THREE.ShaderMaterial[] = [];
  const tileBodies: THREE.Mesh[] = [];
  for (const tp of tilePos) {
    const g = new THREE.Group();
    g.position.set(tp.x, tp.y, tp.z);
    g.rotation.set(tp.rx, tp.ry, tp.rz);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    g.add(body);
    const gm = new THREE.ShaderMaterial({
      vertexShader: TILE_VERT,
      fragmentShader: TILE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.5 },
        uScan: { value: 0 },
        uReveal: { value: 1 },
        uAccent: { value: accentC.clone() },
        uWarm: { value: warmC.clone() },
      },
    });
    const glow = new THREE.Mesh(glowGeo, gm);
    glow.position.z = 0.052;
    glow.renderOrder = 2;
    g.add(glow);
    lattice.add(g);
    tileBodies.push(body);
    tileGlowMats.push(gm);

    // tiny status LED block on the bottom edge (physical, not shader)
    if ((tp.c + tp.r * 3) % 4 === 0) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.02, 0.02),
        new THREE.MeshBasicMaterial({ color: accentC.clone().multiplyScalar(2.4), toneMapped: false })
      );
      led.position.set(tp.x + 0.12, tp.y - 0.235, tp.z + 0.02);
      led.rotation.z = tp.rz;
      lattice.add(led);
    }
  }

  // ---------- butterfly arcs (stride 1 & 2 across each row) ----------
  const arcPos: number[] = [];
  const arcUv: number[] = [];
  const arcPhase: number[] = [];
  const arcSeed: number[] = [];
  const arcIdx: number[] = [];
  const A_SEG = 18;
  const arcWidth = 0.017;
  const tileAt = (c: number, r: number) => tilePos.find((t) => t.c === c && t.r === r)!;
  let arcId = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let stride = 1; stride <= 2; stride++) {
      for (let c = 0; c + stride < COLS; c++) {
        const A = tileAt(c, r);
        const B = tileAt(c + stride, r);
        const p0 = new THREE.Vector3(A.x, A.y, A.z + 0.07);
        const p1 = new THREE.Vector3(B.x, B.y, B.z + 0.07);
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        mid.z += stride === 1 ? 0.24 : 0.4;
        mid.y += stride === 1 ? 0.07 : 0.12;
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
        const pts = curve.getPoints(A_SEG);
        const base = arcPos.length / 3;
        const phase = (c * 0.17 + r * 0.23 + (stride === 2 ? 0.42 : 0)) % 1;
        const seed = 0.55 + rand() * 0.45;
        for (let i = 0; i <= A_SEG; i++) {
          const p = pts[i];
          const t = pts[Math.min(A_SEG, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
          const perp = new THREE.Vector2(-t.y, t.x);
          if (perp.lengthSq() > 1e-8) perp.normalize();
          perp.multiplyScalar(arcWidth);
          const u = i / A_SEG;
          for (const sgn of [-1, 1]) {
            arcPos.push(p.x + perp.x * sgn, p.y + perp.y * sgn, p.z);
            arcUv.push(u, 0);
            arcPhase.push(phase);
            arcSeed.push(seed);
          }
          if (i < A_SEG) {
            const a = base + i * 2;
            arcIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          }
        }
        arcId++;
      }
    }
  }
  void arcId;
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPos, 3));
  arcGeo.setAttribute('aUv', new THREE.Float32BufferAttribute(arcUv, 2));
  arcGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(arcPhase, 1));
  arcGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(arcSeed, 1));
  arcGeo.setIndex(arcIdx);
  const arcMat = new THREE.ShaderMaterial({
    vertexShader: ARC_VERT,
    fragmentShader: ARC_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 1 },
      uAccent: { value: accentC.clone() },
      uWarm: { value: warmC.clone() },
    },
  });
  const arcs = new THREE.Mesh(arcGeo, arcMat);
  arcs.frustumCulled = false;
  arcs.renderOrder = 3;
  lattice.add(arcs);

  // ---------- audit scan sheet + line (sweeps across the lattice) ----------
  const scanLineMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uAlpha: { value: 0 },
      uAccent: { value: accentC.clone() },
      uWarm: { value: warmC.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      uniform vec3 uAccent;
      uniform vec3 uWarm;
      varying vec2 vUv;
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float core = exp(-x * x * 34.0);
        float halo = exp(-x * x * 3.4);
        float ends = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
        vec3 col = mix(uAccent * 0.8, uWarm * 1.0, core) * (0.16 * halo + 0.55 * core);
        col *= ends * uAlpha;
        gl_FragColor = vec4(col, 0.9);
      }
    `,
  });
  const scanLine = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 2.1), scanLineMat);
  scanLine.position.set(-1.6, 0, 0.56);
  scanLine.renderOrder = 4;
  const scanSheet = makeGlow(accent, 2.0, 0);
  scanSheet.scale.set(0.6, 0.86, 1);
  scanSheet.position.set(-1.6, 0, 0.5);
  lattice.add(scanLine, scanSheet);
  root.add(lattice);

  // ---------- crystal shield ----------
  const shield = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x221a48,
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
    emissive: 0x3b2d88,
    emissiveIntensity: 0.45,
  });
  const frameGeo = new THREE.ExtrudeGeometry(hexShape(0.64, 0.49), {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 3,
    curveSegments: 1,
  });
  frameGeo.translate(0, 0, -0.055);
  const hexFrame = new THREE.Mesh(frameGeo, frameMat);
  shield.add(hexFrame);
  const outlineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.1, 0.92, 1.85),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const outlineGeo = new THREE.ExtrudeGeometry(hexShape(0.74, 0.71), { depth: 0.02, bevelEnabled: false, curveSegments: 1 });
  outlineGeo.translate(0, 0, 0.02);
  const outline = new THREE.Mesh(outlineGeo, outlineMat);
  shield.add(outline);

  const crystalGeo = new THREE.OctahedronGeometry(0.34, 0);
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c68f0,
    metalness: 0.45,
    roughness: 0.04,
    flatShading: true,
    envMapIntensity: 1.9,
    emissive: 0x4a37c8,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.86,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  });
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.scale.set(0.82, 1.28, 0.78);
  crystal.position.z = 0.13;
  shield.add(crystal);
  const coreGeo = new THREE.IcosahedronGeometry(0.085, 0);
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.35, 2.4), toneMapped: false });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.z = 0.26;
  shield.add(core);
  const crystalEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(crystalGeo),
    new THREE.LineBasicMaterial({
      color: new THREE.Color(1.3, 1.1, 1.9),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  crystalEdges.scale.copy(crystal.scale).multiplyScalar(1.02);
  crystalEdges.position.z = 0.13;
  shield.add(crystalEdges);
  const shGlow = makeGlow('#b7a4ff', 2.2, 0.16);
  shGlow.position.set(0, 0, -0.12);
  shield.add(shGlow);
  const shRingA = makeRing(0.86, 0.0065, accent, 0.55, 90);
  shRingA.rotation.x = 0.5;
  shRingA.rotation.y = 0.25;
  const shRingB = makeRing(0.98, 0.0045, '#ffe8c2', 0.3, 90);
  shRingB.rotation.x = 1.05;
  shRingB.rotation.y = -0.3;
  shield.add(shRingA, shRingB);
  shield.position.set(0, -0.55, 0.82);
  root.add(shield);

  // ---------- 42-tick audit arc ----------
  const ticks = new THREE.Group();
  const tickGeo = new THREE.BoxGeometry(0.026, 0.074, 0.016);
  const tickPass = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.66, 0.55, 1.35), toneMapped: false });
  const tickAmber = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 0.92, 0.44), toneMapped: false });
  const emberMats: THREE.MeshBasicMaterial[] = [];
  const ARC_C = 1.5;
  const ARC_R = 3.0;
  const A0 = (226 * Math.PI) / 180;
  const A1 = (314 * Math.PI) / 180;
  for (let i = 0; i < 42; i++) {
    const a = A0 + (i / 41) * (A1 - A0);
    const x = Math.cos(a) * ARC_R;
    const y = ARC_C + Math.sin(a) * ARC_R;
    let mat: THREE.Material;
    if (i >= 40) {
      const m = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.75, 0.65, 0.36),
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      });
      emberMats.push(m);
      mat = m;
    } else if (i >= 36) {
      mat = tickAmber;
    } else {
      mat = tickPass;
    }
    const tick = new THREE.Mesh(tickGeo, mat);
    tick.position.set(x, y, 0);
    tick.rotation.z = a - Math.PI / 2;
    ticks.add(tick);
  }
  // faint guide arc behind the ticks
  const guideArcMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.4, 0.34, 0.9),
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  ticks.add(new THREE.Mesh(new THREE.TorusGeometry(ARC_R, 0.0035, 4, 96, A1 - A0), guideArcMat));
  // note: full torus; clipped visually by low opacity, repositioned as an arc ring
  const guide = ticks.children[ticks.children.length - 1] as THREE.Mesh;
  guide.rotation.z = 0;
  guide.rotation.x = 0;
  guide.rotation.y = 0;
  // rotate a full circle so the gap sits at the bottom
  guide.rotation.z = 0;
  guide.scale.set(1, 1, 1);
  guide.position.set(0, ARC_C, -0.1);
  guide.geometry.dispose();
  guide.geometry = new THREE.TorusGeometry(ARC_R, 0.0035, 4, 48, A1 - A0);
  guide.rotation.z = A0;
  guide.position.set(0, ARC_C, 0);
  // ^ a partial torus from angle A0 to A1, lying in XY; positioned at arc centre
  ticks.position.set(0, 0, -0.08);
  root.add(ticks);

  // ---------- dust ----------
  const dust = makeDust(150, 8.4, '#c0b2ff', 41, 0.034);
  root.add(dust);
  const dustMat = dust.material as THREE.ShaderMaterial;

  // ---------- motion ----------
  const update = (t: number, _dt: number, s: { reveal: number; pointerX: number; pointerY: number }) => {
    dustMat.uniforms.uTime.value = t;
    arcMat.uniforms.uTime.value = t;
    arcMat.uniforms.uReveal.value = 0.2 + 0.8 * s.reveal;

    lattice.position.y = 0.62 + Math.sin(t * 0.46) * 0.035;
    lattice.rotation.set(
      -0.42 + Math.sin(t * 0.22) * 0.03 + s.pointerY * 0.035,
      0.12 + Math.sin(t * 0.28) * 0.06 + s.pointerX * 0.08,
      -0.045 + Math.sin(t * 0.19) * 0.02
    );

    // audit sweep: one restrained pass every 6.4 s
    const cyc = 6.4;
    const ph = ((t % cyc) + cyc) % cyc;
    const p = ph / cyc;
    let scanEnv = 0;
    let scanX = -1.6;
    if (p < 0.66) {
      scanEnv = smoothstep(0, 0.06, p) * (1 - smoothstep(0.57, 0.66, p));
      scanX = -1.55 + 3.1 * Math.min(1, p / 0.63);
    }
    scanLine.position.x = scanX;
    scanSheet.position.x = scanX;
    scanLineMat.uniforms.uAlpha.value = 0.32 * scanEnv;
    (scanSheet.material as THREE.MeshBasicMaterial).opacity = 0.02 * scanEnv;

    // tiles
    for (let i = 0; i < tilePos.length; i++) {
      const tp = tilePos[i];
      const w = 0.5 + 0.5 * Math.sin(t * 1.15 - tp.c * 0.72 - tp.r * 0.92);
      const scanD = Math.exp(-Math.pow((tp.x - scanX) / 0.3, 2));
      const scan = scanEnv * scanD;
      const pulse = 0.15 + 0.3 * w + 0.1 * ((i * 0.618) % 1) + scan * 0.38;
      const gm = tileGlowMats[i];
      gm.uniforms.uTime.value = t;
      gm.uniforms.uPulse.value = pulse;
      gm.uniforms.uScan.value = scan * 0.95;
      gm.uniforms.uReveal.value = 0.2 + 0.8 * s.reveal;
      // physical tile gently lifts toward the scan
      tileBodies[i].position.z = 0.035 * scan;
    }

    // shield
    shield.position.y = -0.55 + Math.sin(t * 0.58 + 0.5) * 0.035;
    shield.rotation.set(
      -0.1 + Math.sin(t * 0.3) * 0.045 + s.pointerY * 0.09,
      0.26 + Math.sin(t * 0.26 + 1.1) * 0.14 + s.pointerX * 0.14,
      0.03 + Math.sin(t * 0.35) * 0.03
    );
    shRingA.rotation.z = t * 0.34;
    shRingB.rotation.z = -t * 0.22;
    crystal.rotation.y = t * 0.28;
    core.scale.setScalar(1 + 0.14 * Math.sin(t * 2.4));
    (shGlow.material as THREE.MeshBasicMaterial).opacity = 0.15 + 0.04 * Math.sin(t * 1.2) + 0.1 * scanEnv;

    // audit ticks
    ticks.position.y = Math.sin(t * 0.42 + 0.8) * 0.018;
    ticks.rotation.z = Math.sin(t * 0.22) * 0.012;
    for (let i = 0; i < emberMats.length; i++) {
      emberMats[i].opacity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.4));
    }
    (glowBack.material as THREE.MeshBasicMaterial).opacity = 0.07 + 0.02 * Math.sin(t * 0.74);
    (glowCore.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.025 * Math.sin(t * 0.9 + 1.2);
  };

  const dispose = () => {
    disposeTree(root);
    bodyGeo.dispose();
    bodyMat.dispose();
    glowGeo.dispose();
    tileGlowMats.forEach((m) => m.dispose());
    arcGeo.dispose();
    arcMat.dispose();
    frameGeo.dispose();
    frameMat.dispose();
    outlineGeo.dispose();
    outlineMat.dispose();
    crystalGeo.dispose();
    crystalMat.dispose();
    coreGeo.dispose();
    coreMat.dispose();
    scanLine.geometry.dispose();
    scanLineMat.dispose();
    (scanSheet.material as THREE.MeshBasicMaterial).dispose();
    tickGeo.dispose();
    tickPass.dispose();
    tickAmber.dispose();
    emberMats.forEach((m) => m.dispose());
    guideArcMat.dispose();
    guide.geometry.dispose();
    ticks.children.forEach((c) => {
      const m = c as THREE.Mesh;
      if (m.geometry && m !== guide) m.geometry.dispose?.();
    });
    dustMat.dispose();
    (shGlow.material as THREE.MeshBasicMaterial).dispose();
    (glowBack.material as THREE.MeshBasicMaterial).dispose();
    (glowCore.material as THREE.MeshBasicMaterial).dispose();
  };

  return { root, update, dispose };
};
