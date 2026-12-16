import * as THREE from 'three';
import type { Exhibit, ExhibitFactory } from './types';
import { disposeTree, hexToColor, hexToRgb, makeDust, makeGlow, makeRing, mulberry32, radialTexture, roundedRectShape } from '../kit';

/* ------------------------------------------------------------------ *
 * VOLTASM — twin Volta monoliths joined by a luminous NVLink bridge.
 * A 204-tile kernel dial orbits behind them; packets stream across the
 * link; a small faceted "Diamond" crystal floats over the apex.
 * ------------------------------------------------------------------ */

const TILE_COUNT = 204;
const RING_R = 1.74;

function makeTileRing(): THREE.BufferGeometry {
  const rand = mulberry32(204);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const rnd: number[] = [];
  const hot: number[] = [];
  const halfLen = 0.062;
  const halfWid = 0.024;
  for (let i = 0; i < TILE_COUNT; i++) {
    const a = (i / TILE_COUNT) * Math.PI * 2;
    const cx = Math.cos(a) * RING_R;
    const cy = Math.sin(a) * RING_R;
    const rx = Math.cos(a);
    const ry = Math.sin(a);
    const tx = -Math.sin(a);
    const ty = Math.cos(a);
    const base = pos.length / 3;
    const corners: [number, number][] = [
      [-halfWid, -halfLen],
      [halfWid, -halfLen],
      [halfWid, halfLen],
      [-halfWid, halfLen],
    ];
    for (const [u, v] of corners) {
      pos.push(cx + tx * u + rx * v, cy + ty * u + ry * v, 0);
      uv.push(u / halfWid * 0.5 + 0.5, v / halfLen * 0.5 + 0.5);
      rnd.push(rand());
      hot.push(i % 17 === 0 ? 1 : 0);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 1));
  g.setAttribute('aHot', new THREE.Float32BufferAttribute(hot, 1));
  g.setAttribute('aIndex', new THREE.Float32BufferAttribute(Array.from({ length: TILE_COUNT * 4 }, (_, k) => Math.floor(k / 4)), 1));
  g.setIndex(idx);
  return g;
}

const TILE_VERT = /* glsl */ `
  attribute vec2 aUv;
  attribute float aRand;
  attribute float aHot;
  attribute float aIndex;
  varying vec2 vUv;
  varying float vRand;
  varying float vHot;
  varying float vIndex;
  void main() {
    vUv = aUv;
    vRand = aRand;
    vHot = aHot;
    vIndex = aIndex;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TILE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uAccent;
  uniform vec3 uWarm;
  varying vec2 vUv;
  varying float vRand;
  varying float vHot;
  varying float vIndex;
  void main() {
    float wave = 0.5 + 0.5 * sin(vIndex * 0.62 - uTime * 2.1);
    float glow = 0.12 + 0.5 * smoothstep(0.12, 0.95, wave) + 0.16 * vRand;
    glow += vHot * (0.36 + 0.2 * sin(uTime * 3.0 + vRand * 12.0));
    vec3 col = mix(uAccent, uWarm, 0.1 + 0.28 * smoothstep(0.5, 1.0, wave + vHot * 0.45));
    col *= 0.15 + 0.74 * glow;
    float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(1.0, 0.7, vUv.y);
    col *= 0.45 + 0.55 * edge;
    col *= 0.25 + 0.75 * uReveal;
    gl_FragColor = vec4(col, 0.95);
  }
`;

const BRIDGE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BRIDGE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uAccent;
  uniform vec3 uWarm;
  varying vec2 vUv;
  void main() {
    float flow = pow(0.5 + 0.5 * sin(vUv.x * 26.0 - uTime * 7.5 + uPhase * 6.2831), 6.0);
    float flow2 = pow(0.5 + 0.5 * sin(vUv.x * 9.0 - uTime * 2.6 + uPhase * 3.0), 2.0);
    vec3 col = mix(uAccent * 0.5, uWarm * 1.0, flow);
    col *= 0.1 + 0.52 * flow + 0.12 * flow2;
    gl_FragColor = vec4(col, 0.84);
  }
`;

function makeSlabTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(709);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // fine etched traces
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = 'rgba(255,190,120,' + (0.12 + rand() * 0.24) + ')';
    const x0 = 42 + rand() * (W - 84);
    const y0 = 40 + rand() * (H - 80);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    let x = x0;
    let y = y0;
    for (let k = 0; k < 4; k++) {
      if (k % 2 === 0) {
        x += (rand() > 0.5 ? 1 : -1) * (18 + rand() * 46);
      } else {
        y += (rand() > 0.5 ? 1 : -1) * (18 + rand() * 46);
      }
      x = Math.max(44, Math.min(W - 44, x));
      y = Math.max(46, Math.min(H - 46, y));
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,205,150,.55)';
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // registration frame
  ctx.strokeStyle = 'rgba(255,205,150,.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, W - 76, H - 76);

  // top label
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255,212,164,.82)';
  ctx.fillText('V O L T A S M', W / 2, 94);
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255,205,150,.62)';
  ctx.fillText('BARE-METAL INFERENCE', W / 2, 126);

  // big V100
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,90,.7)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = 'rgba(255,214,168,.88)';
  ctx.font = '800 128px Archivo, "Arial Narrow", Arial, sans-serif';
  ctx.fillText('V100', W / 2, 704);
  ctx.restore();
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255,205,150,.9)';
  ctx.fillText('VOLTA · SM70 · 32 GB HBM2', W / 2, 778);

  // ruler ticks
  ctx.strokeStyle = 'rgba(255,205,150,.42)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 33; i++) {
    const x = 96 + i * ((W - 192) / 32);
    const h = i % 4 === 0 ? 15 : 8;
    ctx.beginPath();
    ctx.moveTo(x, 850);
    ctx.lineTo(x, 850 + h);
    ctx.stroke();
  }
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255,205,150,.55)';
  ctx.fillText('NVLink 2.0   ·   2× V100-SXM2   ·   204 SASS KERNELS', W / 2, 906);
  ctx.fillText('2.06 MiB  /  0 C  /  0 CUDA  /  0 LIBC', W / 2, 938);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function bridgeCurve(f: number): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.62, 0.6 + 0.09 * f, 0.23 + 0.05 * f),
    new THREE.Vector3(-0.4, 0.8 + 0.12 * f, 0.42 + 0.1 * f),
    new THREE.Vector3(0, 0.98 + 0.14 * f, 0.6 + 0.12 * f),
    new THREE.Vector3(0.4, 0.8 + 0.12 * f, 0.42 + 0.1 * f),
    new THREE.Vector3(0.62, 0.6 + 0.09 * f, 0.23 + 0.05 * f),
  ]);
}

export const createVoltasmExhibit: ExhibitFactory = (accent: string): Exhibit => {
  const root = new THREE.Group();
  const accentC = hexToColor(accent);
  const warmC = hexToColor('#ffe6bd');
  const rand = mulberry32(204);

  // ---------- atmosphere ----------
  const glowBack = makeGlow('#ff9d4a', 7.8, 0.045);
  glowBack.position.set(0, 0.05, -1.6);
  const glowCore = makeGlow('#ffd9a0', 3.4, 0.06);
  glowCore.position.set(0, 0.5, 0.5);
  root.add(glowBack, glowCore);

  // ---------- 204-tile kernel dial ----------
  const ringGroup = new THREE.Group();
  const tileGeo = makeTileRing();
  const tileMat = new THREE.ShaderMaterial({
    vertexShader: TILE_VERT,
    fragmentShader: TILE_FRAG,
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
  const tiles = new THREE.Mesh(tileGeo, tileMat);
  tiles.frustumCulled = false;
  ringGroup.add(tiles);
  const dialRingA = makeRing(1.59, 0.0045, '#ffcf95', 0.24, 180);
  dialRingA.rotation.x = 0;
  dialRingA.position.z = -0.02;
  const dialRingB = makeRing(1.91, 0.004, '#ffb45c', 0.16, 180);
  dialRingB.rotation.x = 0;
  dialRingB.position.z = -0.02;
  // 4 bearing markers on the dial
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.052, 0.02),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.0, 0.48), toneMapped: false })
    );
    m.position.set(Math.cos(a) * 1.84, Math.sin(a) * 1.84, 0);
    m.rotation.z = a + Math.PI / 4;
    ringGroup.add(m);
  }
  ringGroup.add(dialRingA, dialRingB);
  ringGroup.position.set(0, 0.02, -0.94);
  root.add(ringGroup);

  // ---------- GPU slabs ----------
  const slabMat = new THREE.MeshStandardMaterial({
    color: 0x14181f,
    metalness: 0.96,
    roughness: 0.3,
    envMapIntensity: 1.45,
  });
  const shroudMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e13,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.1,
  });
  const ringMetal = new THREE.MeshStandardMaterial({
    color: 0x4d3c29,
    metalness: 1,
    roughness: 0.26,
    envMapIntensity: 1.7,
    emissive: 0x3a1d08,
    emissiveIntensity: 0.6,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x33373d,
    metalness: 0.95,
    roughness: 0.32,
    envMapIntensity: 1.3,
    emissive: 0x2a1608,
    emissiveIntensity: 0.55,
  });
  const fingerMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 0.9, 0.44), toneMapped: false });
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 0.95, 0.4), toneMapped: false });

  const slabTex = makeSlabTexture();
  const overlayMat = new THREE.MeshBasicMaterial({
    map: slabTex,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const overlayGeo = new THREE.PlaneGeometry(0.92, 1.84);

  // shared geometry across both slabs
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.06, 2.08, 0.09), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 6,
  });
  bodyGeo.translate(0, 0, -0.1);
  const shroudGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.9, 1.8, 0.065), {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 5,
  });
  shroudGeo.translate(0, 0, 0.1);
  const finGeo = new THREE.BoxGeometry(0.06, 0.17, 0.27);
  const fingerGeo = new THREE.BoxGeometry(0.036, 0.095, 0.02);
  const stripGeo = new THREE.BoxGeometry(0.7, 0.011, 0.012);
  const connGeo = new THREE.BoxGeometry(0.16, 0.125, 0.17);
  const fanOuterGeo = new THREE.TorusGeometry(0.305, 0.023, 8, 44);
  const fanInnerGeo = new THREE.TorusGeometry(0.155, 0.014, 8, 36);
  const hubGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.045, 24);
  const bladeGeo = new THREE.BoxGeometry(0.052, 0.235, 0.014);
  const barGeo = new THREE.BoxGeometry(0.62, 0.018, 0.014);

  interface SlabRefs {
    group: THREE.Group;
    rotor: THREE.Group;
    side: number;
    phase: number;
  }
  const slabs: SlabRefs[] = [];
  for (const side of [-1, 1] as const) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, slabMat);
    g.add(body);
    const shroud = new THREE.Mesh(shroudGeo, shroudMat);
    g.add(shroud);
    const overlay = new THREE.Mesh(overlayGeo, overlayMat);
    overlay.position.set(0, -0.015, 0.151);
    g.add(overlay);
    // cooling fins on the outer flank
    for (let i = 0; i < 7; i++) {
      const fin = new THREE.Mesh(finGeo, slabMat);
      fin.position.set(side * 0.555, -0.72 + i * 0.24, -0.02);
      g.add(fin);
    }
    // gold contact fingers on the bottom edge
    for (let i = 0; i < 11; i++) {
      const f = new THREE.Mesh(fingerGeo, fingerMat);
      f.position.set(-0.3 + i * 0.06, -1.0, 0.128);
      g.add(f);
    }
    // emissive accent strips
    for (const yy of [0.9, -0.86]) {
      const s = new THREE.Mesh(stripGeo, stripMat);
      s.position.set(0, yy, 0.145);
      g.add(s);
    }
    // fan assembly
    const fan = new THREE.Group();
    fan.position.set(0, 0.44, 0.142);
    const outer = new THREE.Mesh(fanOuterGeo, ringMetal);
    const inner = new THREE.Mesh(fanInnerGeo, ringMetal);
    fan.add(outer, inner);
    const hub = new THREE.Mesh(hubGeo, ringMetal);
    hub.rotation.x = Math.PI / 2;
    fan.add(hub);
    const rotor = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.z = (i / 7) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(0, 0.165, 0.006);
      blade.rotation.z = 0.42;
      blade.rotation.y = 0.25;
      pivot.add(blade);
      rotor.add(pivot);
    }
    fan.add(rotor);
    g.add(fan);
    // small amber status LED bar under fan
    const led = new THREE.Mesh(barGeo, stripMat);
    led.scale.set(0.42, 1, 1);
    led.position.set(0, 0.03, 0.148);
    g.add(led);
    // NVLink connector on the inner top edge
    const conn = new THREE.Mesh(connGeo, ringMetal);
    conn.position.set(side * -0.385, 0.61, 0.15);
    g.add(conn);
    const connStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.015), stripMat);
    connStrip.position.set(side * -0.385, 0.675, 0.235);
    g.add(connStrip);

    g.position.set(side * 0.98, 0, 0);
    g.rotation.set(0, side * 0.22, side * -0.028);
    root.add(g);
    slabs.push({ group: g, rotor, side, phase: side < 0 ? 0 : 1.7 });
  }

  // ---------- NVLink bridge ----------
  const bridgeGroup = new THREE.Group();
  const bridgeTubes: THREE.Mesh[] = [];
  const bridgeMats: THREE.ShaderMaterial[] = [];
  for (let k = 0; k < 5; k++) {
    const f = (k - 2) / 2;
    const curve = bridgeCurve(f * 0.95);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 42, 0.013, 5, false),
      new THREE.ShaderMaterial({
        vertexShader: BRIDGE_VERT,
        fragmentShader: BRIDGE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: k / 5 },
          uAccent: { value: accentC.clone() },
          uWarm: { value: warmC.clone() },
        },
      })
    );
    bridgeTubes.push(tube);
    bridgeMats.push(tube.material as THREE.ShaderMaterial);
    bridgeGroup.add(tube);
  }
  // connector bloom anchors at each end of the link
  for (const sx of [-1, 1]) {
    const gl = makeGlow('#ffd9a6', 0.8, 0.05);
    gl.position.set(sx * 0.61, 0.63, 0.32);
    bridgeGroup.add(gl);
  }
  const apexGlow = makeGlow('#ffe9c4', 1.0, 0.03);
  apexGlow.position.set(0, 1.0, 0.66);
  bridgeGroup.add(apexGlow);
  root.add(bridgeGroup);

  // ---------- packets on the bridge ----------
  const PACKETS = 9;
  const pktGeo = new THREE.BoxGeometry(0.095, 0.044, 0.036);
  const pktMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.98, 0.52), toneMapped: false });
  const sparkTex = radialTexture('rgba(255,240,210,1)', 'rgba(255,190,110,.34)');
  interface Packet {
    mesh: THREE.Mesh;
    sprite: THREE.Sprite;
    curve: THREE.CatmullRomCurve3;
    phase: number;
    speed: number;
  }
  const packets: Packet[] = [];
  for (let i = 0; i < PACKETS; i++) {
    const f = ((i % 3) - 1) * 0.62;
    const curve = bridgeCurve(f);
    const mesh = new THREE.Mesh(pktGeo, pktMat);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sparkTex,
        color: new THREE.Color(1.05, 0.76, 0.4),
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sprite.scale.setScalar(0.2);
    root.add(mesh, sprite);
    packets.push({ mesh, sprite, curve, phase: i / PACKETS + rand() * 0.05, speed: 0.15 + rand() * 0.09 });
  }

  // a second, higher pair of return lanes (small bright comets flying back right to left)
  const RET = 6;
  const retCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.72, -0.72, 0.55),
    new THREE.Vector3(0.32, -0.34, 0.92),
    new THREE.Vector3(0, -0.2, 1.0),
    new THREE.Vector3(-0.32, -0.34, 0.92),
    new THREE.Vector3(-0.72, -0.72, 0.55),
  ]);
  const retMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 0.7, 0.34), toneMapped: false });
  const retGeo = new THREE.BoxGeometry(0.07, 0.03, 0.028);
  const rets: THREE.Mesh[] = [];
  for (let i = 0; i < RET; i++) {
    const m = new THREE.Mesh(retGeo, retMat);
    root.add(m);
    rets.push(m);
  }

  // ---------- Diamond crystal ----------
  const diamond = new THREE.Group();
  const diaGeo = new THREE.OctahedronGeometry(0.27, 0);
  const diaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffc27a,
    metalness: 0.92,
    roughness: 0.13,
    flatShading: true,
    emissive: 0x8a4a18,
    emissiveIntensity: 0.55,
    envMapIntensity: 2.6,
    transparent: true,
    opacity: 0.97,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
  const gem = new THREE.Mesh(diaGeo, diaMat);
  diamond.add(gem);
  const gemEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(diaGeo),
    new THREE.LineBasicMaterial({
      color: new THREE.Color(1.0, 0.82, 0.48),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  gemEdges.scale.setScalar(1.015);
  diamond.add(gemEdges);
  const gemGlow = makeGlow('#ffd7a2', 0.8, 0.045);
  gemGlow.position.z = -0.06;
  diamond.add(gemGlow);
  const gemHalo = makeRing(0.47, 0.0055, '#ffd9a6', 0.22, 64);
  gemHalo.rotation.x = 0.25;
  gemHalo.rotation.z = 0.3;
  diamond.add(gemHalo);
  diamond.position.set(0, 1.42, 0.54);
  root.add(diamond);

  // ---------- dust ----------
  const dust = makeDust(140, 8.6, '#ffc27a', 21, 0.036);
  root.add(dust);
  const dustMat = dust.material as THREE.ShaderMaterial;

  // ---------- motion ----------
  const update = (t: number, _dt: number, s: { reveal: number; pointerX: number; pointerY: number }) => {
    tileMat.uniforms.uTime.value = t;
    tileMat.uniforms.uReveal.value = 0.2 + 0.8 * s.reveal;
    dustMat.uniforms.uTime.value = t;

    // dial sway
    ringGroup.position.z = -0.94;
    ringGroup.rotation.set(
      -0.1 + Math.sin(t * 0.22) * 0.025 + s.pointerY * 0.035,
      -0.22 + Math.sin(t * 0.26 + 0.6) * 0.075 + s.pointerX * 0.085,
      0.07 + Math.sin(t * 0.16) * 0.03
    );
    ringGroup.position.y = 0.02 + Math.sin(t * 0.42 + 0.4) * 0.03;

    // slabs breathe & sway
    for (const sl of slabs) {
      const ph = sl.phase;
      sl.group.position.y = Math.sin(t * 0.62 + ph) * 0.038;
      sl.group.rotation.y = sl.side * 0.22 + Math.sin(t * 0.34 + ph) * 0.036 + s.pointerX * 0.055;
      sl.group.rotation.x = Math.sin(t * 0.41 + ph * 0.6) * 0.024 + s.pointerY * 0.032;
      sl.group.rotation.z = sl.side * -0.028 + Math.sin(t * 0.5 + ph * 1.3) * 0.012;
      sl.rotor.rotation.z = t * 1.55 * sl.side + ph;
    }

    // bridge flow
    for (let k = 0; k < bridgeMats.length; k++) {
      bridgeMats[k].uniforms.uTime.value = t;
    }
    for (const p of packets) {
      const u = ((t * p.speed + p.phase) % 1 + 1) % 1;
      const pt = p.curve.getPointAt(u);
      p.mesh.position.copy(pt);
      p.mesh.rotation.set(t * 2.0, t * 1.3, u * 6.28);
      const edge = Math.min(1, Math.min(u, 1 - u) * 10);
      p.mesh.scale.setScalar(0.3 + 0.7 * edge);
      p.sprite.position.copy(pt);
      (p.sprite.material as any).opacity = 0.32 + 0.22 * edge;
      p.sprite.scale.setScalar(0.17 + 0.08 * edge);
    }
    for (let i = 0; i < rets.length; i++) {
      const u = ((t * 0.21 + i / RET + 0.3) % 1 + 1) % 1;
      const p = retCurve.getPointAt(u);
      rets[i].position.copy(p);
      rets[i].rotation.set(t * 1.7, t * 1.1, u * 5);
      const edge = Math.min(1, Math.min(u, 1 - u) * 8);
      rets[i].scale.setScalar(0.25 + 0.75 * edge);
    }

    // diamond
    diamond.position.y = 1.42 + Math.sin(t * 0.72 + 0.3) * 0.045;
    diamond.rotation.y = t * 0.52 + s.pointerX * 0.25;
    diamond.rotation.x = 0.22 + Math.sin(t * 0.45) * 0.14 + s.pointerY * 0.1;
    gemHalo.rotation.z = t * 0.35;
    gemHalo.rotation.x = 0.25 + Math.sin(t * 0.3) * 0.1;
    (gemGlow.material as THREE.MeshBasicMaterial).opacity = 0.04 + 0.015 * Math.sin(t * 1.3);

    (glowBack.material as THREE.MeshBasicMaterial).opacity = 0.042 + 0.015 * Math.sin(t * 0.8);
    (glowCore.material as THREE.MeshBasicMaterial).opacity = 0.05 + 0.018 * Math.sin(t * 0.9 + 2.0);
    (apexGlow.material as THREE.MeshBasicMaterial).opacity = 0.03 + 0.012 * Math.sin(t * 1.6);
  };

  const dispose = () => {
    disposeTree(root);
    bodyGeo.dispose();
    shroudGeo.dispose();
    finGeo.dispose();
    fingerGeo.dispose();
    stripGeo.dispose();
    connGeo.dispose();
    fanOuterGeo.dispose();
    fanInnerGeo.dispose();
    hubGeo.dispose();
    bladeGeo.dispose();
    barGeo.dispose();
    overlayGeo.dispose();
    tileGeo.dispose();
    tileMat.dispose();
    slabMat.dispose();
    shroudMat.dispose();
    ringMetal.dispose();
    bladeMat.dispose();
    fingerMat.dispose();
    stripMat.dispose();
    overlayMat.dispose();
    slabTex.dispose();
    pktGeo.dispose();
    pktMat.dispose();
    retGeo.dispose();
    retMat.dispose();
    diaGeo.dispose();
    diaMat.dispose();
    dustMat.dispose();
    (gemGlow.material as THREE.MeshBasicMaterial).dispose();
  };

  return { root, update, dispose };
};
