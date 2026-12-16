import * as THREE from 'three';
import type { Exhibit, ExhibitFactory } from './types';
import { clamp, disposeTree, hexToColor, makeDust, makeGlow, mulberry32, roundedRectShape, smoothstep } from '../kit';

/* ------------------------------------------------------------------ *
 * SUPERCHARGED SHORTEST PATHS — a layered 33-node graph.
 * Self-lit coral/cyan nodes, additive edge mesh, a shortest-path
 * pulse racing source -> target, distance-wave lighting, and a
 * restrained conflict-lane flash. Three dim lane frames hint at the
 * three-file surface area.
 * ------------------------------------------------------------------ */

const CORAL = '#ff9170';
const CYAN = '#7fe9ff';
const GOLD = '#ffd9a0';

interface GNode {
  ci: number;
  ri: number;
  x: number;
  y: number;
  z: number;
  path: boolean;
  source: boolean;
  target: boolean;
  seed: number;
  colorA: [number, number, number];
}

interface GEdge {
  a: GNode;
  b: GNode;
  cyan: boolean;
  seed: number;
  path: boolean;
  z: number;
}

const PATH_PAIRS: [number, number][] = [
  [0, 2],
  [1, 4],
  [2, 3],
  [3, 1],
  [4, 3],
];

const PATH_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform vec3 uCoral;
  uniform vec3 uGold;
  varying vec2 vUv;
  void main() {
    float flow = pow(0.5 + 0.5 * sin(vUv.x * 11.0 - uTime * 4.4), 3.0);
    float flow2 = pow(0.5 + 0.5 * sin(vUv.x * 5.0 - uTime * 2.2 + 1.4), 2.0);
    vec3 col = mix(uCoral * 0.95, uGold * 1.2, flow * 0.85 + flow2 * 0.15);
    col *= 0.22 + 0.6 * flow + 0.12 * flow2;
    col *= 0.25 + 0.75 * uReveal;
    gl_FragColor = vec4(col, 0.92);
  }
`;

const PATH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const createPathsExhibit: ExhibitFactory = (accent: string): Exhibit => {
  const root = new THREE.Group();
  root.name = 'exhibit-paths';
  const rand = mulberry32(7940);
  const coral = hexToColor(CORAL);
  const cyan = hexToColor(CYAN);
  const gold = hexToColor(GOLD);
  const accentC = hexToColor(accent);

  // ---------- layout: 5 columns, 33 nodes ----------
  const counts = [6, 7, 7, 7, 6];
  const cols: GNode[][] = [];
  const nodes: GNode[] = [];
  const inPath = (c: number, r: number) => PATH_PAIRS.some(([pc, pr]) => pc === c && pr === r);
  for (let c = 0; c < counts.length; c++) {
    const n = counts[c];
    const arr: GNode[] = [];
    for (let r = 0; r < n; r++) {
      const y = (r - (n - 1) / 2) * (3.05 / (n - 1));
      const x = -1.92 + c * 0.96 + (rand() - 0.5) * 0.16;
      const z = 0.34 * Math.sin(c * 1.15 + r * 1.7 + 0.5) + (rand() - 0.5) * 0.18;
      const path = inPath(c, r);
      const node: GNode = {
        ci: c,
        ri: r,
        x,
        y: y + (rand() - 0.5) * 0.12,
        z,
        path,
        source: c === 0 && r === 2,
        target: c === 4 && r === 3,
        seed: rand(),
        colorA: rand() < 0.34 ? [0.52, 1.02, 1.22] : [1.12, 0.52, 0.34],
      };
      arr.push(node);
      nodes.push(node);
    }
    cols.push(arr);
  }

  // edges: each node fans to 1-2 nodes in the next column, occasional skip-links
  const edges: GEdge[] = [];
  const seen = new Set<string>();
  const addEdge = (c1: number, r1: number, c2: number, r2: number) => {
    const a = cols[c1]?.[r1];
    const b = cols[c2]?.[r2];
    if (!a || !b) return;
    if (a.path && b.path && PATH_PAIRS.some(([pc, pr], i) => i < PATH_PAIRS.length - 1 && pc === c1 && pr === r1 && PATH_PAIRS[i + 1][0] === c2 && PATH_PAIRS[i + 1][1] === r2)) return;
    const key = Math.min(a.ci * 10 + a.ri, 100 + b.ci * 10 + b.ri) + '|' + Math.max(a.ci * 10 + a.ri, 100 + b.ci * 10 + b.ri);
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({
      a,
      b,
      cyan: rand() < 0.36,
      seed: rand(),
      path: false,
      z: (a.z + b.z) * 0.5,
    });
  };
  for (let c = 0; c < 4; c++) {
    const n1 = cols[c].length;
    const n2 = cols[c + 1].length;
    for (let i = 0; i < n1; i++) {
      const base = Math.round((i / (n1 - 1)) * (n2 - 1));
      const t1 = base + (rand() < 0.5 ? -1 : 1) * (rand() < 0.4 ? 1 : 0);
      addEdge(c, i, c + 1, clamp(t1, 0, n2 - 1));
      if (rand() < 0.42) {
        const t2 = base + (rand() < 0.5 ? 2 : -2);
        addEdge(c, i, c + 1, clamp(t2, 0, n2 - 1));
      }
      if (c < 3 && rand() < 0.2) {
        const t3 = base + (rand() < 0.5 ? 1 : -1);
        addEdge(c, i, c + 2, clamp(t3, 0, cols[c + 2].length - 1));
      }
    }
  }

  const graph = new THREE.Group();
  root.add(graph);

  // ---------- atmosphere ----------
  const glowBack = makeGlow(accent, 5.8, 0.04);
  glowBack.position.set(0.25, 0.1, -1.7);
  const glowCool = makeGlow(CYAN, 3.6, 0.022);
  glowCool.position.set(-1.0, 0.2, -1.55);
  root.add(glowBack, glowCool);

  // ---------- three dim lane frames (three files) ----------
  const laneGroup = new THREE.Group();
  const laneDefs: [number, number, number, number][] = [
    [-0.42, 0.06, 3.18, 2.42],
    [0.02, 0.0, 3.42, 2.62],
    [0.46, -0.06, 3.66, 2.82],
  ];
  laneDefs.forEach(([cx, cy, w, h], i) => {
    const shape = roundedRectShape(w, h, 0.26);
    const pts = shape.getPoints(10);
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)));
    const mat = new THREE.LineBasicMaterial({
      color: (i === 1 ? cyan : accentC).clone().multiplyScalar(0.32),
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const loop = new THREE.LineLoop(geo, mat);
    loop.position.set(cx, cy, -0.95 + i * 0.13);
    laneGroup.add(loop);
  });
  graph.add(laneGroup);

  // ---------- base edges ----------
  const edgePos = new Float32Array(edges.length * 6);
  const edgeCol = new Float32Array(edges.length * 6);
  const edgeBase = new Float32Array(edges.length * 6);
  edges.forEach((e, i) => {
    edgePos[i * 6] = e.a.x;
    edgePos[i * 6 + 1] = e.a.y;
    edgePos[i * 6 + 2] = e.a.z;
    edgePos[i * 6 + 3] = e.b.x;
    edgePos[i * 6 + 4] = e.b.y;
    edgePos[i * 6 + 5] = e.b.z;
    const c = e.cyan ? cyan : coral;
    edgeBase[i * 6] = c.r;
    edgeBase[i * 6 + 1] = c.g;
    edgeBase[i * 6 + 2] = c.b;
    edgeBase[i * 6 + 3] = c.r;
    edgeBase[i * 6 + 4] = c.g;
    edgeBase[i * 6 + 5] = c.b;
  });
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  const edgeColAttr = new THREE.BufferAttribute(edgeCol, 3);
  edgeColAttr.setUsage(THREE.DynamicDrawUsage);
  edgeGeo.setAttribute('color', edgeColAttr);
  const edgeMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  edgeLines.frustumCulled = false;
  edgeLines.renderOrder = 1;
  graph.add(edgeLines);

  // ---------- shortest path: flowing additive tubes ----------
  const pathMats: THREE.ShaderMaterial[] = [];
  const pathNodes: GNode[] = [];
  for (let i = 0; i < PATH_PAIRS.length; i++) {
    const [c, r] = PATH_PAIRS[i];
    pathNodes.push(cols[c][r]);
  }
  const pathCoral = coral.clone();
  for (let i = 0; i < PATH_PAIRS.length - 1; i++) {
    const a = pathNodes[i];
    const b = pathNodes[i + 1];
    const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2 + 0.16);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(a.x, a.y, a.z + 0.02),
      mid,
      new THREE.Vector3(b.x, b.y, b.z + 0.02)
    );
    const mat = new THREE.ShaderMaterial({
      vertexShader: PATH_VERT,
      fragmentShader: PATH_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 1 },
        uCoral: { value: pathCoral },
        uGold: { value: gold.clone() },
      },
    });
    pathMats.push(mat);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.013, 5, false), mat);
    tube.frustumCulled = false;
    tube.renderOrder = 3;
    graph.add(tube);
  }

  // conflict lanes — short ember links that flash briefly when lanes collide
  const conflictPairs: [GNode, GNode][] = [
    [cols[1][2], cols[1][3]],
    [cols[2][4], cols[2][5]],
    [cols[3][2], cols[3][3]],
  ];
  const conflictMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color().setRGB(1.35, 0.5, 0.28),
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  for (const [a, b] of conflictPairs) {
    const p0 = new THREE.Vector3(a.x + 0.075, a.y, a.z + 0.12);
    const p1 = new THREE.Vector3(b.x + 0.075, b.y, b.z + 0.12);
    const dir = p1.clone().sub(p0);
    const len = dir.length();
    const geo = new THREE.BoxGeometry(0.018, len * 0.82, 0.016);
    const bar = new THREE.Mesh(geo, conflictMat);
    bar.position.copy(p0).add(p1).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    graph.add(bar);
  }

  // ---------- self-lit nodes (instanced octahedra) ----------
  const nodeGeo = new THREE.OctahedronGeometry(0.052, 0);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const nodeMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodes.length);
  nodeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  nodeMesh.frustumCulled = false;
  nodeMesh.renderOrder = 2;
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  const nodeColor = nodes.map(() => new THREE.Color());
  nodes.forEach((n, i) => {
    const s = n.source ? 1.7 : n.target ? 1.6 : n.path ? 1.12 : 0.62 + n.seed * 0.24;
    dummy.position.set(n.x, n.y, n.z);
    dummy.rotation.set(n.seed * 3, n.seed * 5, 0.4);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    nodeMesh.setMatrixAt(i, dummy.matrix);
    nodeMesh.setColorAt(i, tmpCol.setRGB(1, 0.4, 0.25));
  });
  nodeMesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
  graph.add(nodeMesh);

  // glow sprites for the arrival / departure nodes and path joints
  const glowSource = makeGlow(CYAN, 0.78, 0.1);
  const sNode = pathNodes[0];
  glowSource.position.set(sNode.x, sNode.y, sNode.z + 0.1);
  const glowTarget = makeGlow(GOLD, 0.72, 0.09);
  const tNode = pathNodes[pathNodes.length - 1];
  glowTarget.position.set(tNode.x, tNode.y, tNode.z + 0.1);
  graph.add(glowSource, glowTarget);
  for (let i = 1; i < pathNodes.length - 1; i++) {
    const n = pathNodes[i];
    const g = makeGlow(accent, 0.5, 0.11);
    g.position.set(n.x, n.y, n.z + 0.1);
    graph.add(g);
  }

  // expanding distance-wave rings from the source
  const ringMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 2; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(1.05, 0.48, 0.28),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    ringMats.push(mat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.007, 6, 80), mat);
    ring.position.set(sNode.x, sNode.y, 0.62);
    graph.add(ring);
  }

  // arrival jewel at the target
  const arrival = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(1.3, 0.9, 0.46), toneMapped: false })
  );
  arrival.position.set(tNode.x, tNode.y, tNode.z + 0.04);
  graph.add(arrival);
  const arrivalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.006, 6, 48),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(1.2, 0.82, 0.4),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  arrivalRing.position.set(tNode.x, tNode.y, tNode.z + 0.05);
  graph.add(arrivalRing);

  // ---------- dust ----------
  const dustWarm = makeDust(80, 8.6, '#ffb09a', 17, 0.03);
  root.add(dustWarm);
  const dustCool = makeDust(40, 8.0, '#9feaff', 23, 0.026);
  root.add(dustCool);

  // ---------- motion ----------
  const source = pathNodes[0];
  const target = pathNodes[pathNodes.length - 1];
  const edgeMidX = new Float32Array(edges.length);
  const edgeD = new Float32Array(edges.length);
  edges.forEach((e, i) => {
    const mx = (e.a.x + e.b.x) * 0.5;
    edgeMidX[i] = mx;
    edgeD[i] = mx - source.x;
  });
  const nodeD = nodes.map((n) => Math.hypot(n.x - source.x, n.y - source.y) * 0.92 + (n.x - source.x) * 0.08);

  const update = (t: number, _dt: number, s: { reveal: number; local: number; pointerX: number; pointerY: number }) => {
    const e = clamp(s.reveal);
    const rv = 0.18 + 0.82 * e;

    // wavefront racing left -> right
    const span = 4.75;
    const front = (t * 1.15) % span;
    const front2 = (front + span * 0.5) % span;

    // edges: vertex colours, base + wave + persistent path shimmer
    for (let i = 0; i < edges.length; i++) {
      const ed = edges[i];
      const base = ed.path ? 0.8 : 0.42;
      const pulse = Math.exp(-Math.pow((edgeD[i] - front) / 0.42, 2)) + 0.45 * Math.exp(-Math.pow((edgeD[i] - front2) / 0.42, 2));
      const tw = 0.82 + 0.18 * Math.sin(t * 1.9 + ed.seed * 6.2831);
      const k = (base * (0.52 + 0.22 * ed.seed) + 0.82 * pulse) * tw * rv;
      const r = edgeBase[i * 6] * k;
      const g = edgeBase[i * 6 + 1] * k;
      const b = edgeBase[i * 6 + 2] * k;
      edgeCol[i * 6] = r;
      edgeCol[i * 6 + 1] = g;
      edgeCol[i * 6 + 2] = b;
      edgeCol[i * 6 + 3] = r;
      edgeCol[i * 6 + 4] = g;
      edgeCol[i * 6 + 5] = b;
    }
    edgeColAttr.needsUpdate = true;

    // nodes: instanced colour + gentle twinkle, wave brightening, path glow
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const pulse = Math.exp(-Math.pow((nodeD[i] - front) / 0.36, 2)) + 0.4 * Math.exp(-Math.pow((nodeD[i] - front2) / 0.36, 2));
      const tw = 0.82 + 0.18 * Math.sin(t * 2.1 + n.seed * 6.2831);
      let r: number;
      let g: number;
      let b: number;
      if (n.source) {
        r = 1.05 + 0.35 * Math.sin(t * 2.4) * 0.4;
        g = 1.5;
        b = 1.85;
      } else if (n.target) {
        r = 1.7 + 0.3 * Math.sin(t * 2.9 + 1.0);
        g = 1.18;
        b = 0.6;
      } else if (n.path) {
        const k = (0.68 + 0.5 * pulse + 0.16 * Math.sin(t * 2.6 + n.ri)) * tw * rv;
        r = 1.45 * k;
        g = 0.94 * k;
        b = 0.46 * k;
      } else {
        const k = (0.46 + 0.9 * pulse + 0.12 * Math.sin(t * 1.7 + n.seed * 6.28)) * tw * rv;
        r = n.colorA[0] * k;
        g = n.colorA[1] * k;
        b = n.colorA[2] * k;
      }
      const c = nodeColor[i];
      c.setRGB(r, g, b);
      nodeMesh.setColorAt(i, c);
      const scl = n.source ? 1.7 + 0.22 * Math.sin(t * 2.4) : n.target ? 1.6 + 0.16 * Math.sin(t * 2.9) : n.path ? 1.1 + 0.16 * pulse : 0.64 + n.seed * 0.22 + 0.2 * pulse;
      dummy.position.set(n.x, n.y + Math.sin(t * 0.9 + n.seed * 6.2831) * 0.02, n.z);
      dummy.rotation.set(t * 0.5 + n.seed * 3, t * 0.7 + n.seed * 5, 0.4);
      dummy.scale.setScalar(scl);
      dummy.updateMatrix();
      nodeMesh.setMatrixAt(i, dummy.matrix);
    }
    nodeMesh.instanceMatrix.needsUpdate = true;
    if (nodeMesh.instanceColor) nodeMesh.instanceColor.needsUpdate = true;

    // path tubes + arrival
    for (const m of pathMats) {
      m.uniforms.uTime.value = t;
      m.uniforms.uReveal.value = rv;
    }
    arrival.position.y = target.y + Math.sin(t * 1.4) * 0.035;
    arrival.rotation.y = t * 1.1;
    arrival.rotation.x = 0.4 + t * 0.5;
    arrivalRing.rotation.z = t * 0.6;
    arrivalRing.scale.setScalar(1 + 0.12 * Math.sin(t * 2.9));
    (arrivalRing.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.3 * Math.sin(t * 2.9) ** 2;

    // source + target glows breathe
    (glowSource.material as THREE.MeshBasicMaterial).opacity = 0.085 + 0.035 * Math.sin(t * 2.4);
    (glowTarget.material as THREE.MeshBasicMaterial).opacity = 0.07 + 0.035 * Math.sin(t * 2.9 + 1.0);
    glowSource.scale.setScalar(0.95 + 0.1 * Math.sin(t * 2.4));
    glowTarget.scale.setScalar(0.88 + 0.08 * Math.sin(t * 2.9 + 1.0));

    // distance rings
    ringMats.forEach((m, i) => {
      const cyc = (t * 0.46 + i * 0.5) % 1;
      const ring = m as THREE.MeshBasicMaterial;
      void ring;
      const parent = m as unknown as { userData?: { ring?: THREE.Mesh } };
      void parent;
      m.opacity = Math.pow(1 - cyc, 2.2) * 0.38 * rv;
    });
    const rings = graph.children.filter((c) => (c as THREE.Mesh).geometry instanceof THREE.TorusGeometry && c !== arrivalRing) as THREE.Mesh[];
    rings.forEach((ring, i) => {
      const cyc = (t * 0.46 + i * 0.5) % 1;
      ring.scale.setScalar(0.2 + cyc * 1.3);
      ring.position.z = 0.62;
    });

    // conflict-lane flash (restrained, brief)
    const flash = Math.pow(Math.max(0, Math.sin(t * 1.35 - 0.8)), 10);
    conflictMat.opacity = 0.12 + 0.55 * flash;
    conflictMat.color.setRGB(1.25 + 0.55 * flash, 0.48 + 0.26 * flash, 0.24 + 0.16 * flash);

    // graph sway + pointer / scroll parallax
    graph.position.y = Math.sin(t * 0.5) * 0.035;
    const ty = -0.16 + Math.sin(t * 0.23) * 0.045 + s.pointerX * 0.12 + (s.local - 0.5) * 0.22;
    const tx = Math.sin(t * 0.27) * 0.022 + s.pointerY * 0.05;
    graph.rotation.y += (ty - graph.rotation.y) * 0.06;
    graph.rotation.x += (tx - graph.rotation.x) * 0.06;

    (dustWarm.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    (dustCool.material as THREE.ShaderMaterial).uniforms.uTime.value = t * 0.8 + 2.0;
    (glowBack.material as THREE.MeshBasicMaterial).opacity = 0.04 * (0.7 + 0.3 * Math.sin(t * 0.6));
    (glowCool.material as THREE.MeshBasicMaterial).opacity = 0.022 * (0.7 + 0.3 * Math.sin(t * 0.5 + 1.2));
    void (glowCool.material as THREE.MeshBasicMaterial);
  };

  const dispose = () => {
    disposeTree(root);
    edgeGeo.dispose();
    edgeMat.dispose();
    nodeGeo.dispose();
    nodeMat.dispose();
    conflictMat.dispose();
    ringMats.forEach((m) => m.dispose());
    (arrival.material as THREE.Material).dispose();
    arrival.geometry.dispose();
  };

  return { root, update, dispose };
};
