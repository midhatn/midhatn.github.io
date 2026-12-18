<div align="center">

<img src="banner.png" alt="Bare Metal — Midhat Nashar" width="100%" />

# Midhat Nashar

### Intelligence, from the silicon up.

**Computer Engineering M.Sc. student @ Umm Al-Qura University** &nbsp;·&nbsp; **Formerly Electronics Engineer, C3 Systems @ AESSCO** &nbsp;·&nbsp; **Jeddah, Saudi Arabia**

I build AI systems from the bare metal up — hand-assembled inference engines, on-device NPU runtimes, post-quantum cryptography, quantum-hardware tooling and machine-checked proofs.

Before returning to full-time study, I spent four years as an electronics engineer on command-and-control (C3) systems at AESSCO in Jeddah, after a first chapter in semiconductor TCAD R&D at TRYSL TECH in Thuwal.

[![Portfolio](https://img.shields.io/badge/PORTFOLIO-midhatn.github.io-7fe9ff?style=for-the-badge&labelColor=05080b)](https://midhatn.github.io)
[![GitHub](https://img.shields.io/badge/GitHub-midhatn-f4c77b?style=for-the-badge&labelColor=05080b&logo=github)](https://github.com/midhatn)
[![X](https://img.shields.io/badge/X-@MidhatNashar-f4c77b?style=for-the-badge&labelColor=05080b&logo=x)](https://x.com/MidhatNashar)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-midhatn-7fe9ff?style=for-the-badge&labelColor=05080b&logo=linkedin)](https://www.linkedin.com/in/midhatnashar/)

**Available in English & العربية** — the portfolio detects your device language, or open it directly in [العربية](https://midhatn.github.io/?lang=ar).

</div>

---

## Currently building

- **Harmony** — Qwen4-35B-A3B (55.48B params) running natively on Snapdragon Hexagon v81/v79 NPUs: bare-metal VLIW/HVX/HMX assembly, FITQ quantization, and an Android 16 client. → [engine](https://github.com/midhatn/harmony-hexagon-v81) · [app](https://github.com/midhatn/harmony-android) · [weights](https://huggingface.co/MidhatN/Qwen4-35B-A3B-HexagonV81)
- **voltasm** — a 2.06 MiB pure x86-64 NASM + hand-assembled NVIDIA Volta SASS LLM engine. 204 SASS kernels, zero C / libc / CUDA / cuBLAS / NCCL. → [source](https://github.com/midhatn/voltasm)
- **Phoenix** — post-quantum cryptography on AMD XDNA1 NPUs with a public forensic audit, plus the SDR/DSP corpus that runs 7.46 Msps of real I/Q through a laptop NPU. → [PQC](https://github.com/midhatn/phoenix-npu-pqc) · [SDR/DSP](https://github.com/midhatn/phoenix-sdr-dsp)
- **Quantum Metal Palace** — open-source AWS Palace FEM renderer for Qiskit Metal + pyEPR. → [source](https://github.com/midhatn/quantum-metal-palace)
- **Erdős #415** — a 7,778-line, zero-`sorry`, zero-`native_decide` Lean 4 formalization, kernel-checked. → [source](https://github.com/midhatn/jsp-000342-erdos415-lean)

## Selected work

| Project | What it is | Numbers (from the repo) |
| --- | --- | --- |
| [Harmony](https://github.com/midhatn/harmony-hexagon-v81) | Qwen4-35B-A3B on Snapdragon Hexagon NPUs, hand-written Hexagon + ARM64 assembly | 55.48B params · 151.9 tok/s warm prefill, solo NPU (self-measured) · 963/963 host tests |
| [voltasm](https://github.com/midhatn/voltasm) | Multimodal Qwen3.8-27B engine for 1–2 Tesla V100s in pure NASM + hand-assembled SASS | 2.06 MiB static ELF · 204 SASS kernels · 0 C/CUDA |
| [Phoenix NPU PQC](https://github.com/midhatn/phoenix-npu-pqc) | FIPS 202/203/204 mapped to AMD XDNA1 NPU tiles, with a public audit | 857 cases (self-reported, 24 gates) · 2/42 milestones quarantined by its own audit |
| [Quantum Metal Palace](https://github.com/midhatn/quantum-metal-palace) | FEM renderer plugin for superconducting quantum chip design in Qiskit Metal + pyEPR | 4 Palace formulations · Nedelec order 1–4 · MPI CPU/GPU |
| [Erdős #415](https://github.com/midhatn/jsp-000342-erdos415-lean) | Complete Lean 4 formalization of all three questions on consecutive totient orderings | 7,778 lines · 9 modules · 0 `sorry` · 0 `native_decide` |
| [Supercharged Shortest Paths](https://github.com/midhatn/supercharged-shortest-paths) | C++23 CPU graph engine: AVX-512 conflict detection + radix heap + lock-free Δ-stepping | 7.998 ms for 1M edges · 4.33× vs Dijkstra · beats RTX 4070 C-HD to 200K edges |

> All performance numbers are self-measured / author-reported from the public READMEs; see the [portfolio](https://midhatn.github.io) for the full caveats (including the Phoenix audit and the tuned-GPU comparison).

## Stack

`Assembly` · `C` · `C++23` · `CUDA` · `Python` · `Lean 4` · `Kotlin` · `TypeScript` · `React` · `Three.js`

---

<div align="center">

**[Portfolio](https://midhatn.github.io)** &nbsp;·&nbsp; **[X](https://x.com/MidhatNashar)** &nbsp;·&nbsp; **[LinkedIn](https://www.linkedin.com/in/midhatnashar/)** &nbsp;·&nbsp; **[Hugging Face](https://huggingface.co/MidhatN)** &nbsp;·&nbsp; **[ORCID](https://orcid.org/0000-0003-0847-1598)**

<sub>Built from scratch. No templates. No CUDA.</sub>

</div>
