export const site = {
  name: 'Midhat Nashar',
  shortName: 'Midhat',
  initials: 'MN',
  role: 'Computer Engineer',
  title: 'Midhat Nashar — Bare Metal Intelligence',
  description:
    'Midhat Nashar is a computer engineer building AI systems from the silicon up — hand-assembled inference engines, on-device NPU runtimes, post-quantum cryptography and machine-checked proofs.',
  url: 'https://midhatn.github.io',
  location: 'Saudi Arabia',
  timezone: 'Asia/Riyadh',
  timezoneLabel: 'UTC+3',
  status: 'Open to research & hard engineering problems',
  statusShort: 'Open to hard problems',
  email: null as string | null,
  socials: [
    { label: 'GitHub', handle: '@midhatn', href: 'https://github.com/midhatn', short: 'GH' },
    { label: 'X / Twitter', handle: '@MidhatNashar', href: 'https://x.com/MidhatNashar', short: 'X' },
    { label: 'LinkedIn', handle: 'in/midhatnashar', href: 'https://www.linkedin.com/in/midhatnashar/', short: 'LI' },
    { label: 'Hugging Face', handle: 'MidhatN', href: 'https://huggingface.co/MidhatN', short: 'HF' },
    { label: 'ORCID', handle: '0000-0003-0847-1598', href: 'https://orcid.org/0000-0003-0847-1598', short: 'iD' },
  ],
  education: {
    degree: 'M.Sc. Computer Engineering',
    school: 'Umm Al-Qura University',
    department: 'Computer and Networks Engineering',
    started: '2026',
    note: "Master's student",
  },
  github: { login: 'midhatn', url: 'https://github.com/midhatn', api: 'https://api.github.com/users/midhatn' },
} as const;

export type Social = (typeof site.socials)[number];
