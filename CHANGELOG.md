# Changelog

All notable changes to this repository are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Cross-platform CPU development environment with `pyproject.toml`, `.python-version`, `uv.lock`, `Makefile`, `ruff`, and `mypy`.
- SHA-pinned GitHub Actions workflows for Python and Rust CI (`.github/workflows/ci.yml`), GitHub Pages documentation deployment (`.github/workflows/pages.yml`), OpenSSF Scorecard (`.github/workflows/scorecard.yml`), and Dependabot (`.github/dependabot.yml`).
- Project governance and contributor files: `AGENTS.md`, `CLAUDE.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `.github/CODEOWNERS`, issue/PR templates, and `CITATION.cff`.
- Astro Starlight documentation site in `website/` generated from `docs/` and `research/*/README.md`, with Pagefind search and `llms.txt`.

### Fixed

- Guarded `os.sched_getaffinity` in `poc/blake3.py` so CPU tests and tools run on macOS and other non-Linux platforms.
- Restored the displaced last row of the round-one request table in `docs/results.md`.
- Corrected the title of the arXiv paper cited in `CITATION.cff`.
- Dependabot no longer proposes updates to the versions pinned in `requirements.txt`, which bit-exact replay depends on.

## [0.1.0] - 2026-12-21

Initial public research proof of concept (joint collaboration between Lucid Computing and SASH).

### Added

- Two-round sampled replay protocol for NVIDIA H100 transformer inference (`poc/`), covering Qwen3-4B and Qwen3-32B prefill and Qwen3-4B batched greedy decode.
- Streaming GPU keyed-BLAKE3 commitment kernels (`poc/b3gpu.py`, `poc/decode_hash.cu`) for round-one commitments (`R1`) and per-sequence client token commitments (`T`).
- Plonky3 STARK zero-knowledge circuits (`zk/`) with 128-bit proven FRI security covering every element kind (MLP, attention block, FlashAttention-2, embedding lookup at a private row, final norm, LM head, decode split-K, split-KV, combine, argmax, small-row RMSNorm trees, layer-0 spot checks, and token binding to `T`).
- LogUp terminal masking (`zk/src/mask.rs`) and vendored `p3-fri` hiding PCS deadlock fix (`zk/vendor/p3-fri/`).
- Fault-witness mutation tests for circuit constraints and Z3 constraint-uniqueness verification (`research/constraint_uniqueness.py`).
- Measured proving-cost model (`research/proving_cost/`), decode emulator validation (`research/decode/`), vLLM serving overhead estimates and in-worker measurements (`research/vllm_overhead/`), and executable walkthrough notebooks (`poc.ipynb`, `decode.ipynb`).
