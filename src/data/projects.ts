export type Metric = { value: string; label: string };
export type ProjectLink = { label: string; href: string };
export type ExhibitKey = 'harmony' | 'voltasm' | 'phoenix' | 'quantum' | 'erdos' | 'paths';

export interface Project {
  id: string;
  index: string;
  exhibit: ExhibitKey;
  name: string;
  nameAccent: string;
  category: string;
  year: string;
  accent: string;
  accentSoft: string;
  hook: string;
  description: string;
  metrics: Metric[];
  tags: string[];
  links: ProjectLink[];
  figure: string;
  artifactLabel: string;
  artifactSub: string;
  stackLayer: string;
}

export const projects: Project[] = [
  {
    id: 'harmony',
    index: '01',
    exhibit: 'harmony',
    name: 'Harmony',
    nameAccent: 'in your pocket.',
    category: 'On-device AI · Snapdragon NPU',
    year: '2026',
    accent: '#7ce8ff',
    accentSoft: '#1c5c74',
    hook: 'A 55-billion-parameter model, running natively on the NPU in your pocket.',
    description:
      'Three repos, one stack: a hand-written Hexagon v81/v79 VLIW + HVX/HMX assembly engine, a FITQ quantization toolchain, and a zero-telemetry Android 16 client. Qwen4-35B-A3B runs fully on-device and serves an OpenAI-compatible API on localhost for everything else on your phone.',
    metrics: [
      { value: '55.48B', label: 'parameters on a phone' },
      { value: '151.9', label: 'tok/s warm prefill, solo NPU (self-measured)' },
      { value: '963/963', label: 'host unit tests passing' },
    ],
    tags: ['Hexagon v81/v79 ASM', 'HVX · HMX', 'FITQ', 'Android 16', 'Jetpack Compose', 'Qwen4-35B-A3B'],
    links: [
      { label: 'Engine', href: 'https://github.com/midhatn/harmony-hexagon-v81' },
      { label: 'Android app', href: 'https://github.com/midhatn/harmony-android' },
      { label: 'Weights', href: 'https://huggingface.co/MidhatN/Qwen4-35B-A3B-HexagonV81' },
    ],
    figure: 'FIG. 01',
    artifactLabel: 'HEXAGON v81',
    artifactSub: '8× HVX · 8 MiB VTCM · 55.48B params',
    stackLayer: 'silicon',
  },
  {
    id: 'voltasm',
    index: '02',
    exhibit: 'voltasm',
    name: 'voltasm',
    nameAccent: 'below the compiler.',
    category: 'Machine-level AI · NVIDIA Volta',
    year: '2026',
    accent: '#ffb45c',
    accentSoft: '#6e3d15',
    hook: 'An LLM inference engine in pure assembly. No C. No CUDA. No excuses.',
    description:
      'A 2.06 MiB static ELF that drives one or two Tesla V100s through raw Linux syscalls and 204 hand-assembled Volta SASS kernels over NVLink. It runs Qwen3.8-27B — with native vision and speculative decoding — and ships with its own SASS assembler, decoder and hazard auditor.',
    metrics: [
      { value: '2.06 MiB', label: 'static x86-64 ELF' },
      { value: '204', label: 'hand-assembled SASS kernels' },
      { value: '0', label: 'C, libc, CUDA, cuBLAS, NCCL' },
    ],
    tags: ['x86-64 NASM', 'Volta SM70 SASS', 'NVLink 2.0', 'Qwen3.8-27B', 'Raw Linux syscalls'],
    links: [
      { label: 'Source', href: 'https://github.com/midhatn/voltasm' },
      { label: 'Diamond weights', href: 'https://huggingface.co/MidhatN/Qwen3.8-27B-V100-FP6-Diamond' },
    ],
    figure: 'FIG. 02',
    artifactLabel: '2× V100 · 80 SMs',
    artifactSub: 'NVLink 2.0 · 110,176 SASS slots',
    stackLayer: 'machine',
  },
  {
    id: 'phoenix',
    index: '03',
    exhibit: 'phoenix',
    name: 'Phoenix',
    nameAccent: 'with receipts.',
    category: 'Hardware security · AMD XDNA1 NPU',
    year: '2026',
    accent: '#b7a4ff',
    accentSoft: '#3f357a',
    hook: 'Post-quantum cryptography on a laptop NPU — with its own audit left in public.',
    description:
      'FIPS 202 (SHA-3/SHAKE), FIPS 203 (ML-KEM) and FIPS 204 (ML-DSA) mapped onto AMD XDNA 1 / AIE2 spatial array. The repo treats verification as part of the product: 857 hardware test cases are logged as self-reported, and a public forensic audit quarantines two of 42 milestones. Its SDR/DSP sibling pushes 7.46 Msps of real I/Q through the same 10 TOPS NPU.',
    metrics: [
      { value: '857', label: 'PQC cases (self-reported, 24 gates)' },
      { value: '34/34', label: 'SDR/DSP regression tests passing' },
      { value: '7.46 Msps', label: 'real I/Q through a 10 TOPS laptop NPU' },
    ],
    tags: ['AMD XDNA1 · AIE2', 'MLIR-AIE · IRON', 'FIPS 202/203/204', 'ML-KEM · ML-DSA', 'Public audit'],
    links: [
      { label: 'Source', href: 'https://github.com/midhatn/phoenix-npu-pqc' },
      { label: 'SDR / DSP corpus', href: 'https://github.com/midhatn/phoenix-sdr-dsp' },
      { label: 'Frontend', href: 'https://github.com/midhatn/phoenix-npu-pqc-frontend' },
    ],
    figure: 'FIG. 03',
    artifactLabel: 'XDNA1 · AIE2',
    artifactSub: '20 tiles · 857 self-reported cases · public audit',
    stackLayer: 'silicon',
  },
  {
    id: 'quantum',
    index: '04',
    exhibit: 'quantum',
    name: 'Quantum',
    nameAccent: 'Metal Palace.',
    category: 'Quantum hardware · Computational EM',
    year: '2026',
    accent: '#f7cd80',
    accentSoft: '#6d5223',
    hook: 'From qubit layout to eigenmode — an open bridge to AWS Palace.',
    description:
      'A license-free AWS Palace renderer plugin for Qiskit Metal and pyEPR. Design a superconducting quantum chip, run eigenmode, electrostatic, magnetostatic or driven EM simulations with curved Nedelec elements and AMR, then feed the fields straight into energy-participation analysis. MPI CPU/GPU execution included.',
    metrics: [
      { value: '4', label: 'Palace physics formulations' },
      { value: '1–4', label: 'curved Nedelec element orders' },
      { value: 'MPI', label: 'CPU + GPU · open source' },
    ],
    tags: ['AWS Palace', 'Qiskit Metal', 'pyEPR', 'Finite-element EM', 'Superconducting qubits', 'Python'],
    links: [{ label: 'Source', href: 'https://github.com/midhatn/quantum-metal-palace' }],
    figure: 'FIG. 04',
    artifactLabel: 'EIGENMODE · EPR',
    artifactSub: 'Nedelec FEM · AMR · lossy TLS',
    stackLayer: 'quantum',
  },
  {
    id: 'erdos',
    index: '05',
    exhibit: 'erdos',
    name: 'Erdős #415',
    nameAccent: 'zero sorry.',
    category: 'Formal mathematics · Lean 4',
    year: '2026',
    accent: '#a9f7c9',
    accentSoft: '#225c41',
    hook: 'All three questions of Erdős #415, formalized in Lean 4 — zero sorry, zero native_decide.',
    description:
      'A self-contained, 7,778-line Lean 4 formalization resolving all three questions of Erdős Problem #415 on ordering patterns of consecutive totients, including a kernel-checked certificate at n = 826. Built on results of Erdős (1936), Pollack–Pomerance–Trevino (2013) and Chojecki (2026); every theorem here is checked by Lean\'s kernel, not trusted.',
    metrics: [
      { value: '0', label: 'sorrys across 7,778 lines' },
      { value: '9', label: 'Lean 4 modules, all kernel-checked' },
      { value: '3 / 3', label: 'questions formalized' },
    ],
    tags: ['Lean 4', 'Mathlib', 'Analytic number theory', 'Totient function', 'Erdős #415', 'Kernel-checked'],
    links: [{ label: 'Source', href: 'https://github.com/midhatn/jsp-000342-erdos415-lean' }],
    figure: 'FIG. 05',
    artifactLabel: '∎ QED',
    artifactSub: 'φ(823) > φ(824) > φ(825) > φ(826)',
    stackLayer: 'systems',
  },
  {
    id: 'paths',
    index: '06',
    exhibit: 'paths',
    name: 'Supercharged',
    nameAccent: 'shortest paths.',
    category: 'High-performance computing · CPU graph engines',
    year: '2026',
    accent: '#ff9170',
    accentSoft: '#703728',
    hook: '1,000,000 edges. 8 milliseconds. Three files.',
    description:
      'A C++23 shortest-path engine built on AVX-512 VPCONFLICTD conflict detection, a branchless radix heap and lock-free parallel delta-stepping. On a Ryzen 9 7940HS it solves a million-edge graph in 7.998 ms — 4.33× faster than optimized C++ Dijkstra — and beats the RTX 4070\'s C-HD kernel out to 200K edges. A tuned GPU delta-stepping still wins raw latency at 100K; the point is how close a CPU gets.',
    metrics: [
      { value: '7.998 ms', label: 'for a 1,000,000-edge graph (self-measured)' },
      { value: '4.33×', label: 'faster than optimized C++ Dijkstra' },
      { value: '200K', label: 'edges where CPU beats RTX 4070 C-HD' },
    ],
    tags: ['C++23', 'AVX-512CD', 'OpenMP', 'Lock-free delta-stepping', 'Radix heap', 'Cache-aware reordering'],
    links: [{ label: 'Source', href: 'https://github.com/midhatn/supercharged-shortest-paths' }],
    figure: 'FIG. 06',
    artifactLabel: 'AVX-512 · VPCONFLICTD',
    artifactSub: '1M edges · 7.998 ms · 4.33× speedup',
    stackLayer: 'machine',
  },
];

export type StackLayerId = 'quantum' | 'silicon' | 'machine' | 'systems' | 'interface';

export interface StackLayer {
  id: StackLayerId;
  no: string;
  name: string;
  short: string;
  tagline: string;
  description: string;
  accent: string;
  projectIds: string[];
  projectLabels: { label: string; href: string }[];
  glyph: string;
}

export const stackLayers: StackLayer[] = [
  {
    id: 'quantum',
    no: '01',
    name: 'Quantum & Devices',
    short: 'Quantum',
    tagline: 'Start at the electron.',
    description:
      "Before the code, there's a device: a superconducting qubit, a tunneling junction, a photon on a waveguide. I model the physics and build the bridges that let designers simulate it.",
    accent: '#f7cd80',
    projectIds: ['quantum', 'archive:c-nipdc-qtcad'],
    projectLabels: [
      { label: 'Quantum Metal Palace', href: '#project-quantum' },
      { label: 'C-NIPDC-QTCAD', href: 'https://github.com/midhatn/C-NIPDC-QTCAD' },
    ],
    glyph: '∿',
  },
  {
    id: 'silicon',
    no: '02',
    name: 'Silicon & Accelerators',
    short: 'Silicon',
    tagline: 'Make the exotic hardware a target.',
    description:
      "NPUs and phone chips are strange, closed machines. I map post-quantum cryptography, signal processing and 35B-parameter models directly onto their scratchpads, vector engines and DMA paths.",
    accent: '#7ce8ff',
    projectIds: ['harmony', 'phoenix'],
    projectLabels: [
      { label: 'Harmony', href: '#project-harmony' },
      { label: 'Phoenix PQC', href: '#project-phoenix' },
    ],
    glyph: '⬡',
  },
  {
    id: 'machine',
    no: '03',
    name: 'Machine & Assembly',
    short: 'Machine',
    tagline: 'Speak to the metal in its own language.',
    description:
      "When the compiler gets in the way, I write the machine code myself: x86-64 NASM, hand-encoded Volta SASS, AVX-512 conflict detection. No CUDA, no libc, no safety net.",
    accent: '#ffb45c',
    projectIds: ['voltasm', 'paths'],
    projectLabels: [
      { label: 'voltasm', href: '#project-voltasm' },
      { label: 'Supercharged Shortest Paths', href: '#project-paths' },
    ],
    glyph: '⌘',
  },
  {
    id: 'systems',
    no: '04',
    name: 'Systems & Proofs',
    short: 'Systems',
    tagline: 'Make it fast. Then make it certain.',
    description:
      "Load-balancing kernels for multi-V100 MoE clusters and a machine-checked Lean 4 formalization of Erdős #415. Different tools, same standard: it has to hold all the way down.",
    accent: '#b7a4ff',
    projectIds: ['erdos', 'archive:volta-moe-lab'],
    projectLabels: [
      { label: 'Erdős #415 in Lean 4', href: '#project-erdos' },
      { label: 'Volta MoE Lab', href: 'https://github.com/midhatn/volta-moe-lab' },
    ],
    glyph: '∎',
  },
  {
    id: 'interface',
    no: '05',
    name: 'Interface & Product',
    short: 'Interface',
    tagline: 'Ship it to human hands.',
    description:
      "An engine nobody can use isn't finished. I build the Android clients, frontends and local APIs that turn bare-metal execution into something you can actually pick up and use.",
    accent: '#a9f7c9',
    projectIds: ['archive:harmony-android', 'archive:phoenix-npu-pqc-frontend'],
    projectLabels: [
      { label: 'Harmony for Android', href: 'https://github.com/midhatn/harmony-android' },
      { label: 'Phoenix frontend', href: 'https://github.com/midhatn/phoenix-npu-pqc-frontend' },
    ],
    glyph: '◈',
  },
];

export const heroStats = [
  { value: '55.48B', label: 'parameters running on a phone NPU' },
  { value: '204', label: 'hand-assembled Volta SASS kernels' },
  { value: '7.46 Msps', label: 'real I/Q through a laptop NPU' },
  { value: '0', label: 'sorrys in a 7,778-line Lean 4 proof' },
];

export const tickerItems = [
  'HAND-ASSEMBLED INFERENCE',
  'ON-DEVICE NPU RUNTIMES',
  'POST-QUANTUM ON SILICON',
  'MACHINE-CHECKED PROOFS',
  'AVX-512 GRAPH ENGINES',
  'ANDROID · KOTLIN · COMPOSE',
  'QUANTUM HARDWARE TOOLING',
];
