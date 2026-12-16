export type ArchiveCategory = 'Silicon' | 'Systems' | 'Quantum' | 'Interface' | 'Web';

export interface ArchiveProject {
  name: string;
  display: string;
  year: string;
  language: string;
  category: ArchiveCategory;
  description: string;
  href: string;
  demo?: string;
  glyph: string;
}

export const archive: ArchiveProject[] = [
  {
    name: 'phoenix-sdr-dsp',
    display: 'Phoenix SDR / DSP',
    year: '2026',
    language: 'Python · MLIR-AIE',
    category: 'Silicon',
    description: 'The research-grade SDR/DSP sibling behind Phoenix: 7.46 Msps of real I/Q, 34/34 mixed-backend tests, and the retained PQC foundation on AMD XDNA1.',
    href: 'https://github.com/midhatn/phoenix-sdr-dsp',
    glyph: '∿',
  },
  {
    name: 'C-NIPDC-QTCAD',
    display: 'C-NIPDC-QTCAD',
    year: '2026',
    language: 'Python · NumPy/SciPy',
    category: 'Quantum',
    description: 'A verification-first NEGF–Poisson simulator for resonant tunneling devices: equilibrium, gauge invariance, current conservation and convergence gates before any result is promoted.',
    href: 'https://github.com/midhatn/C-NIPDC-QTCAD',
    glyph: '⌁',
  },
  {
    name: 'volta-moe-lab',
    display: 'Volta MoE Lab',
    year: '2026',
    language: 'CUDA C++ · Python',
    category: 'Systems',
    description: 'Multi-V100 Mixture-of-Experts lab: fused load balancing, shared foreign slots, topology-aware relays and hybrid offload kernels on sm_70.',
    href: 'https://github.com/midhatn/volta-moe-lab',
    glyph: '⊞',
  },
  {
    name: 'harmony-android',
    display: 'Harmony for Android',
    year: '2026',
    language: 'Kotlin · Compose',
    category: 'Interface',
    description: 'Zero-telemetry Android 16 client for Harmony: download, verify and chat with Qwen4-35B on-device, and expose localhost :8080/v1 to the rest of your phone.',
    href: 'https://github.com/midhatn/harmony-android',
    glyph: '◈',
  },
  {
    name: 'phoenix-npu-pqc-frontend',
    display: 'Phoenix PQC Studio',
    year: '2026',
    language: 'TypeScript · React',
    category: 'Interface',
    description: 'Interactive frontend for the Phoenix PQC engine — tile grid, polynomial butterflies and a live regression runner, with its claims kept alongside the audit.',
    href: 'https://github.com/midhatn/phoenix-npu-pqc-frontend',
    glyph: '⬡',
  },
  {
    name: 'phoenix-sdr-dsp-frontend',
    display: 'Phoenix SDR Frontend',
    year: '2026',
    language: 'TypeScript · React',
    category: 'Interface',
    description: 'Spectrum waterfall, constellation/EVM analyzer and PQC studio for the Phoenix SDR/DSP corpus.',
    href: 'https://github.com/midhatn/phoenix-sdr-dsp-frontend',
    glyph: '◫',
  },
  {
    name: 'GA-2048',
    display: 'GA-2048',
    year: '2019',
    language: 'JavaScript',
    category: 'Web',
    description: 'A from-scratch browser take on 2048, built during General Assembly\'s Web Development Immersive. Still playable on GitHub Pages.',
    href: 'https://github.com/midhatn/GA-2048',
    demo: 'https://midhatn.github.io/GA-2048/',
    glyph: '▦',
  },
  {
    name: 'GA-pro2',
    display: 'Boring',
    year: '2019–21',
    language: 'JavaScript · React',
    category: 'Web',
    description: 'A playful early React site pulling random cat and dog media, jokes and trivia from public APIs. Hidden features included.',
    href: 'https://github.com/midhatn/GA-pro2',
    glyph: '◎',
  },
  {
    name: 'Speech2Speech-translator',
    display: 'Speech2Speech',
    year: '2019–21',
    language: 'JavaScript · React',
    category: 'Web',
    description: 'An early browser speech-to-speech translation experiment, bootstrapped with Create React App.',
    href: 'https://github.com/midhatn/Speech2Speech-translator',
    glyph: '⌇',
  },
  {
    name: 'cafex',
    display: 'Cafex',
    year: '2019–23',
    language: 'Ruby',
    category: 'Web',
    description: 'An early Ruby web app experiment, later revisited alongside its JavaScript backend.',
    href: 'https://github.com/midhatn/cafex',
    glyph: '◒',
  },
  {
    name: 'ga-pro4-cafex-backend',
    display: 'Cafex Backend',
    year: '2019–23',
    language: 'JavaScript',
    category: 'Web',
    description: 'The JavaScript backend companion to Cafex and a first lesson in shipping a full-stack idea end to end.',
    href: 'https://github.com/midhatn/ga-pro4-cafex-backend',
    glyph: '⌘',
  },
];

export const archiveCategories: Array<'All' | ArchiveCategory> = ['All', 'Silicon', 'Systems', 'Quantum', 'Interface', 'Web'];
