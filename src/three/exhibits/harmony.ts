import * as THREE from 'three';
import type { Exhibit, ExhibitFactory } from './types';
import { disposeTree, hexToColor, hexToRgb, makeDust, makeGlow, makeRing, mulberry32 } from '../kit';

/* ------------------------------------------------------------------ *
 * HARMONY — 55.48B parameters folded into a phone.
 * A dark glass monolith; a 61-cell honeycomb core bursts from its face;
 * eight expert cells burn warm gold-white while an activation wave
 * crosses the field; token streams arc in and out of the glass.
 * ------------------------------------------------------------------ */

const SPACING = 0.4;
const HEX_R = 0.183;
const RINGS = 4;

interface Cell {
  x: number;
  y: number;
  expert: boolean;
  seed: number;
}

function buildCells(): Cell[] {
  const rand = mulberry32(415);
  const experts = new Set(['1,0', '-1,0', '0,1', '0,-1', '1,-1', '-1,1', '2,-1', '-2,1']);
  const cells: Cell[] = [];
  for (let q = -RINGS; q <= RINGS; q++) {
    for (let r = -RINGS; r <= RINGS; r++) {
      if (Math.abs(q + r) > RINGS) continue;
      cells.push({
        x: SPACING * (q + r * 0.5),
        y: SPACING * r * 0.8660254,
        expert: experts.has(q + ',' + r),
        seed: rand(),
      });
    }
  }
  return cells;
}

/** Hexagonal prism: pointy along z, radius 1, height 1 centred at origin. */
function makeHexPrism(): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const kind: number[] = [];
  const uv: number[] = [];
  const corners: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    corners.push([Math.cos(a), Math.sin(a)]);
  }
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, k: number, u: number, v: number) => {
    pos.push(x, y, z);
    nor.push(nx, ny, nz);
    kind.push(k);
    uv.push(u, v);
  };
  // top cap (+z)
  for (let i = 0; i < 6; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[(i + 1) % 6];
    push(0, 0, 0.5, 0, 0, 1, 0, 0, 0);
    push(ax, ay, 0.5, 0, 0, 1, 0, ax, ay);
    push(bx, by, 0.5, 0, 0, 1, 0, bx, by);
  }
  // sides
  for (let i = 0; i < 6; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[(i + 1) % 6];
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    const n = Math.hypot(mx, my) || 1;
    const nx = mx / n;
    const ny = my / n;
    const ua = i / 6;
    const ub = (i + 1) / 6;
    push(ax, ay, -0.5, nx, ny, 0, 1, ua, 0);
    push(bx, by, -0.5, nx, ny, 0, 1, ub, 0);
    push(bx, by, 0.5, nx, ny, 0, 1, ub, 1);
    push(ax, ay, -0.5, nx, ny, 0, 1, ua, 0);
    push(bx, by, 0.5, nx, ny, 0, 1, ub, 1);
    push(ax, ay, 0.5, nx, ny, 0, 1, ua, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

const HEX_VERT = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aScale;
  attribute float aExpert;
  attribute float aSeed;
  attribute float aKind;
  attribute vec2 aUv;
  varying vec3 vWorld;
  varying vec3 vWorldNormal;
  varying vec2 vHex;
  varying float vExpert;
  varying float vSeed;
  varying float vKind;
  varying float vSide;
  varying vec2 vLoc;
  void main() {
    vec3 p = position * aScale + aOffset;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorld = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vHex = position.xy;
    vLoc = p.xy;
    vExpert = aExpert;
    vSeed = aSeed;
    vKind = aKind;
    vSide = aUv.y;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HEX_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uAccent;
  uniform vec3 uWarm;
  varying vec3 vWorld;
  varying vec3 vWorldNormal;
  varying vec2 vHex;
  varying float vExpert;
  varying float vSeed;
  varying float vKind;
  varying float vSide;
  varying vec2 vLoc;
  void main() {
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = pow(1.0 - max(dot(normalize(vWorldNormal), V), 0.0), 2.4);
    float wave = 0.5 + 0.5 * sin(vLoc.x * 3.2 + vLoc.y * 2.6 - uTime * 1.55 + vSeed * 5.0);
    float heat = smoothstep(0.34, 1.0, wave);
    float edgeFade = smoothstep(0.0, 0.12, uReveal);
    vec3 col;
    if (vKind < 0.5) {
      float hd = max(abs(vHex.x), abs(vHex.x) * 0.5 + abs(vHex.y) * 0.8660254);
      float rim = smoothstep(0.70, 0.97, hd);
      float core = 1.0 - smoothstep(0.0, 0.68, hd);
      float ring = smoothstep(0.30, 0.37, hd) * (1.0 - smoothstep(0.43, 0.50, hd));
      vec3 baseC = mix(uAccent * 0.05, uAccent * 0.28, heat);
      vec3 rimC = mix(uAccent * 0.2, uAccent * 0.9, heat);
      col = baseC * (0.22 + 0.55 * core) + rimC * rim * 0.95 + uAccent * ring * (0.05 + 0.22 * heat);
      col *= 0.72 + 0.4 * fres;
      if (vExpert > 0.5) {
        float pulse = 0.8 + 0.2 * sin(uTime * 2.35 + vSeed * 9.0);
        vec3 hot = mix(uWarm, vec3(1.0, 0.86, 0.62), core * 0.4);
        float ringE = smoothstep(0.52, 0.66, hd) * (1.0 - smoothstep(0.76, 0.90, hd));
        col = hot * (0.16 + 0.56 * core) * pulse + uWarm * rim * 0.72 + uWarm * ringE * 0.4 + col * 0.22;
      }
    } else {
      float grad = smoothstep(0.0, 1.0, vSide);
      col = mix(uAccent * 0.03, uAccent * (0.2 + 0.32 * heat), grad);
      col += fres * uAccent * 0.38 + uAccent * grad * 0.08;
      if (vExpert > 0.5) {
        col = mix(col, uWarm * (0.16 + 0.55 * grad) + fres * uWarm * 0.35, 0.86);
      }
    }
    col *= edgeFade;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function makeScreenTexture(accent: string): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const acc = hexToRgb(accent);
  const a = (al: number) => 'rgba(' + Math.round(acc[0] * 255) + ',' + Math.round(acc[1] * 255) + ',' + Math.round(acc[2] * 255) + ',' + al + ')';
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  // top micro header
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(241,237,228,.82)';
  ctx.fillText('H A R M O N Y', W / 2, 72);
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillStyle = a(0.78);
  ctx.fillText('ON-DEVICE RUNTIME', W / 2, 102);

  // hairline
  ctx.strokeStyle = 'rgba(241,237,228,.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(84, 132);
  ctx.lineTo(W - 84, 132);
  ctx.stroke();

  // hex emblem
  const cx = W / 2;
  const cy = 356;
  ctx.save();
  ctx.shadowColor = a(0.9);
  ctx.shadowBlur = 26;
  ctx.strokeStyle = a(0.95);
  ctx.lineWidth = 3;
  const hex = (r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  };
  hex(118);
  ctx.strokeStyle = a(0.45);
  ctx.lineWidth = 1.5;
  hex(140);
  ctx.strokeStyle = 'rgba(241,237,228,.22)';
  hex(88);
  ctx.restore();
  // 8 experts around a ring
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(ang) * 106;
    const y = cy + Math.sin(ang) * 106;
    ctx.save();
    ctx.shadowColor = 'rgba(255,222,170,.95)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = i < 8 ? 'rgba(255,236,205,.98)' : a(1);
    ctx.beginPath();
    ctx.arc(x, y, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(241,237,228,.9)';
  ctx.fillText('8', cx, cy - 6);
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillStyle = a(0.85);
  ctx.fillText('EXPERTS', cx, cy + 16);

  // Big parameter count
  ctx.save();
  ctx.shadowColor = 'rgba(255,226,186,.55)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#f1ede4';
  ctx.font = '800 112px Archivo, "Arial Narrow", Arial, sans-serif';
  ctx.fillText('55.48B', cx, 604);
  ctx.restore();
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillStyle = a(0.9);
  ctx.fillText('P A R A M E T E R S  ·  O N  A  P H O N E', cx, 678);

  // waveform bars
  const rand = mulberry32(88);
  const bars = 30;
  for (let i = 0; i < bars; i++) {
    const t = i / (bars - 1);
    const env = Math.sin(t * Math.PI);
    const h = 10 + (0.35 + 0.65 * rand()) * 62 * env;
    const x = 92 + i * ((W - 184) / (bars - 1));
    ctx.fillStyle = i % 5 === 0 ? 'rgba(255,232,196,.95)' : a(0.82);
    ctx.fillRect(x - 2, 744 - h / 2, 4, h);
  }
  ctx.strokeStyle = 'rgba(241,237,228,.16)';
  ctx.beginPath();
  ctx.moveTo(84, 806);
  ctx.lineTo(W - 84, 806);
  ctx.stroke();

  // bottom readout
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(241,237,228,.92)';
  ctx.fillText('151.9 tok/s', W / 2, 852);
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(241,237,228,.5)';
  ctx.fillText('WARM PREFILL · SOLO NPU · SELF-MEASURED', W / 2, 884);
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillStyle = a(0.75);
  ctx.fillText('HEXAGON v81  ·  8 MiB VTCM  ·  FITQ', W / 2, 946);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const createHarmonyExhibit: ExhibitFactory = (accent: string): Exhibit => {
  const root = new THREE.Group();
  const accentC = hexToColor(accent);
  const warmC = hexToColor('#ffc47a');
  const rand = mulberry32(51);

  // ---------- atmosphere ----------
  const glowBack = makeGlow(accent, 7.6, 0.08);
  glowBack.position.set(0.05, 0.0, -1.7);
  const glowWarm = makeGlow('#ffe1b0', 2.8, 0.055);
  glowWarm.position.set(0.0, 0.05, -0.55);
  root.add(glowBack, glowWarm);

  // ---------- honeycomb core ----------
  const cells = buildCells();
  const baseGeo = makeHexPrism();
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = baseGeo.index;
  geo.setAttribute('position', baseGeo.getAttribute('position'));
  geo.setAttribute('normal', baseGeo.getAttribute('normal'));
  geo.setAttribute('aKind', baseGeo.getAttribute('aKind'));
  geo.setAttribute('aUv', baseGeo.getAttribute('aUv'));

  const n = cells.length;
  const aOffset = new Float32Array(n * 3);
  const aScale = new Float32Array(n * 3);
  const aExpert = new Float32Array(n);
  const aSeed = new Float32Array(n);
  cells.forEach((c, i) => {
    aExpert[i] = c.expert ? 1 : 0;
    aSeed[i] = c.seed;
    aOffset[i * 3] = c.x;
    aOffset[i * 3 + 1] = c.y;
    aOffset[i * 3 + 2] = 0.1;
    aScale[i * 3] = HEX_R;
    aScale[i * 3 + 1] = HEX_R;
    aScale[i * 3 + 2] = 0.1;
  });
  const offAttr = new THREE.InstancedBufferAttribute(aOffset, 3);
  const sclAttr = new THREE.InstancedBufferAttribute(aScale, 3);
  offAttr.setUsage(THREE.DynamicDrawUsage);
  sclAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aOffset', offAttr);
  geo.setAttribute('aScale', sclAttr);
  geo.setAttribute('aExpert', new THREE.InstancedBufferAttribute(aExpert, 1));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
  geo.instanceCount = n;

  const hexMat = new THREE.ShaderMaterial({
    vertexShader: HEX_VERT,
    fragmentShader: HEX_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 1 },
      uAccent: { value: accentC.clone() },
      uWarm: { value: warmC.clone() },
    },
  });
  const hexMesh = new THREE.Mesh(geo, hexMat);
  hexMesh.frustumCulled = false;

  const field = new THREE.Group();
  field.add(hexMesh);

  // orbital index rings around the honeycomb
  const ringA = makeRing(2.06, 0.0065, accent, 0.42, 180);
  ringA.rotation.x = 0;
  ringA.position.z = -0.16;
  const ringB = makeRing(2.24, 0.005, '#ffe1b0', 0.24, 180);
  ringB.rotation.x = 0;
  ringB.position.z = -0.22;
  field.add(ringA, ringB);
  // little orbit markers on ring A
  const dotMat = new THREE.MeshBasicMaterial({ color: accentC.clone().multiplyScalar(2.2), toneMapped: false });
  const dots: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), dotMat);
    dots.push(d);
    field.add(d);
  }
  field.position.set(-0.08, 0.16, -0.2);
  root.add(field);

  // ---------- phone monolith ----------
  const phone = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b2026,
    metalness: 1,
    roughness: 0.24,
    envMapIntensity: 1.8,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x070c12,
    metalness: 0.72,
    roughness: 0.085,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.6,
  });
  const PW = 0.9;
  const PH = 1.86;
  // titanium frame
  const frameShape = new THREE.Shape();
  {
    const w = PW + 0.055;
    const h = PH + 0.055;
    const r = 0.215;
    const x = -w / 2;
    const y = -h / 2;
    frameShape.moveTo(x + r, y);
    frameShape.lineTo(x + w - r, y);
    frameShape.quadraticCurveTo(x + w, y, x + w, y + r);
    frameShape.lineTo(x + w, y + h - r);
    frameShape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    frameShape.lineTo(x + r, y + h);
    frameShape.quadraticCurveTo(x, y + h, x, y + h - r);
    frameShape.lineTo(x, y + r);
    frameShape.quadraticCurveTo(x, y, x + r, y);
  }
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 8,
  });
  frameGeo.translate(0, 0, -0.038);
  const frame = new THREE.Mesh(frameGeo, frameMat);
  phone.add(frame);

  // glass front slab
  const glassShape = new THREE.Shape();
  {
    const w = PW;
    const h = PH;
    const r = 0.185;
    const x = -w / 2;
    const y = -h / 2;
    glassShape.moveTo(x + r, y);
    glassShape.lineTo(x + w - r, y);
    glassShape.quadraticCurveTo(x + w, y, x + w, y + r);
    glassShape.lineTo(x + w, y + h - r);
    glassShape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    glassShape.lineTo(x + r, y + h);
    glassShape.quadraticCurveTo(x, y + h, x, y + h - r);
    glassShape.lineTo(x, y + r);
    glassShape.quadraticCurveTo(x, y, x + r, y);
  }
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  glassGeo.translate(0, 0, 0.012);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  phone.add(glass);

  // glowing screen overlay
  const screenTex = makeScreenTexture(accent);
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.56), screenMat);
  screen.position.set(0, 0.0, 0.088);
  phone.add(screen);

  // glowing rim seam around the slab
  const seamMat = new THREE.MeshBasicMaterial({
    color: accentC.clone().multiplyScalar(1.5),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.005, 5, 64), seamMat);
  seam.scale.set(1.28, 2.5, 1);
  seam.position.z = 0.085;
  // (rectangular-ish seam is approximated by a thin ring behind the glass; kept subtle)
  seam.visible = false;
  phone.add(seam);

  // small speaker/camera pill at the top, in front
  const pill = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.017, 0.1, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0x04070a, toneMapped: false })
  );
  pill.rotation.z = Math.PI / 2;
  pill.position.set(0, PH / 2 - 0.075, 0.092);
  phone.add(pill);

  phone.position.set(0.58, -0.52, 1.04);
  phone.rotation.set(0.04, -0.34, -0.06);
  root.add(phone);

  // ---------- token streams ----------
  const curveIn = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.08, 0.42, 0.3),
    new THREE.Vector3(-1.62, 0.82, 0.82),
    new THREE.Vector3(-1.02, 0.82, 1.14),
    new THREE.Vector3(-0.38, 0.62, 1.22),
    new THREE.Vector3(0.12, 0.52, 1.22),
    new THREE.Vector3(0.54, 0.34, 1.18),
  ]);
  const curveOut = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.7, -1.34, 1.14),
    new THREE.Vector3(1.16, -1.46, 1.0),
    new THREE.Vector3(1.7, -1.36, 0.72),
    new THREE.Vector3(2.08, -1.08, 0.38),
    new THREE.Vector3(2.26, -0.72, 0.06),
  ]);
  const tokenRails: THREE.Mesh[] = [];
  for (const [curve, col] of [
    [curveIn, '#ffe2b8'],
    [curveOut, accent],
  ] as [THREE.CatmullRomCurve3, string][]) {
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 56, 0.0055, 4, false),
      new THREE.MeshBasicMaterial({
        color: hexToColor(col).multiplyScalar(1.25),
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    tokenRails.push(tube);
  }
  root.add(...tokenRails);

  const TOK_IN = 11;
  const TOK_OUT = 10;
  const tokenGeo = new THREE.BoxGeometry(0.072, 0.036, 0.036);
  tokenGeo.translate(0, 0, 0);
  const tokInMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.18, 0.78), toneMapped: false });
  const tokOutMat = new THREE.MeshBasicMaterial({ color: accentC.clone().multiplyScalar(1.6), toneMapped: false });
  const tokens: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; phase: number; speed: number; spin: number }[] = [];
  for (let i = 0; i < TOK_IN; i++) {
    const m = new THREE.Mesh(tokenGeo, tokInMat);
    root.add(m);
    tokens.push({ mesh: m, curve: curveIn, phase: i / TOK_IN + rand() * 0.03, speed: 0.085 + rand() * 0.03, spin: 1.4 + rand() * 2 });
  }
  for (let i = 0; i < TOK_OUT; i++) {
    const m = new THREE.Mesh(tokenGeo, tokOutMat);
    root.add(m);
    tokens.push({ mesh: m, curve: curveOut, phase: i / TOK_OUT + rand() * 0.03, speed: 0.1 + rand() * 0.035, spin: 1.6 + rand() * 2 });
  }

  // token comet glows at the mouth of the phone
  const mouthGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: (makeGlow('#ffe9c8', 1).material as THREE.MeshBasicMaterial).map ?? undefined,
      color: warmC.clone().multiplyScalar(1.1),
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  mouthGlow.scale.setScalar(0.56);
  mouthGlow.position.set(0.54, 0.34, 1.26);
  root.add(mouthGlow);

  // ---------- dust ----------
  const dust = makeDust(150, 8.2, '#9feaff', 11, 0.036);
  root.add(dust);
  const dustMat = dust.material as THREE.ShaderMaterial;

  const state = {
    t: 0,
    reveal: 1,
    px: 0,
    py: 0,
  };

  const update = (t: number, _dt: number, s: { reveal: number; pointerX: number; pointerY: number; local: number }) => {
    state.t = t;
    state.reveal = s.reveal;
    state.px = s.pointerX;
    state.py = s.pointerY;

    // honeycomb wave: heights + hot experts
    for (let i = 0; i < n; i++) {
      const c = cells[i];
      const wave = 0.5 + 0.5 * Math.sin(c.x * 3.2 + c.y * 2.6 - t * 1.55 + c.seed * 5.0);
      const heat = Math.min(1, Math.max(0, (wave - 0.34) / 0.66));
      const sh = heat * heat * (3 - 2 * heat);
      if (c.expert) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.35 + c.seed * 9.0);
        const th = 0.4 + 0.07 * pulse;
        aScale[i * 3 + 2] = th;
        aOffset[i * 3 + 2] = 0.1 + th * 0.5 + 0.07 + 0.035 * pulse;
      } else {
        const th = 0.085 + 0.07 * sh;
        aScale[i * 3 + 2] = th;
        aOffset[i * 3 + 2] = 0.1 + th * 0.5 + 0.02 * sh;
      }
    }
    offAttr.needsUpdate = true;
    sclAttr.needsUpdate = true;
    hexMat.uniforms.uTime.value = t;
    hexMat.uniforms.uReveal.value = 0.25 + 0.75 * s.reveal;
    dustMat.uniforms.uTime.value = t;

    field.rotation.set(0.1 + Math.sin(t * 0.2) * 0.025 + s.pointerY * 0.035, -0.34 + Math.sin(t * 0.25) * 0.055 + s.pointerX * 0.07, -0.05);
    field.position.y = 0.16 + Math.sin(t * 0.5) * 0.035;

    phone.position.y = -0.52 + Math.sin(t * 0.55 + 0.8) * 0.045;
    phone.rotation.y = -0.34 + Math.sin(t * 0.32 + 1.2) * 0.07 + s.pointerX * 0.1;
    phone.rotation.x = 0.04 + Math.sin(t * 0.26) * 0.025 + s.pointerY * 0.05;
    phone.rotation.z = -0.06 + Math.sin(t * 0.38) * 0.018;

    // orbit markers on the index ring
    for (let i = 0; i < dots.length; i++) {
      const a = t * 0.32 + (i / dots.length) * Math.PI * 2;
      dots[i].position.set(Math.cos(a) * 2.06, Math.sin(a) * 2.06, -0.12);
    }

    // tokens travel the rails
    for (const tk of tokens) {
      const u = ((t * tk.speed + tk.phase) % 1 + 1) % 1;
      const p = tk.curve.getPointAt(u);
      tk.mesh.position.copy(p);
      tk.mesh.rotation.set(t * tk.spin, t * tk.spin * 0.7 + u * 6, t * tk.spin * 0.4);
      const edge = Math.min(1, Math.min(u, 1 - u) * 8);
      tk.mesh.scale.setScalar(0.35 + 0.65 * edge);
    }
    (mouthGlow.material as THREE.SpriteMaterial).opacity = 0.36 + 0.16 * Math.sin(t * 2.1);
    seamMat.opacity = 0.5;
    (glowBack.material as THREE.MeshBasicMaterial).opacity = 0.07 + 0.022 * Math.sin(t * 0.7);
    (glowWarm.material as THREE.MeshBasicMaterial).opacity = 0.05 + 0.018 * Math.sin(t * 1.1 + 1.0);
    ringA.rotation.z = t * 0.06;
    ringB.rotation.z = -t * 0.04;
  };

  const dispose = () => {
    disposeTree(root);
    hexMat.dispose();
    geo.dispose();
    baseGeo.dispose();
    screenTex.dispose();
    dustMat.dispose();
    dotMat.dispose();
    tokInMat.dispose();
    tokOutMat.dispose();
    const mgm = mouthGlow.material as THREE.SpriteMaterial;
    mgm.map?.dispose();
    mgm.dispose();
    tokenGeo.dispose();
    frameMat.dispose();
    glassMat.dispose();
    seamMat.dispose();
    screenMat.dispose();
  };

  return { root, update, dispose };
};
