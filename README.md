# Sampled replay of GPU inference, with zero-knowledge proofs of its elements

**Bit-exact sampled verification of NVIDIA H100 transformer inference, proven in zero knowledge with Plonky3 STARKs.**

[![Documentation](https://img.shields.io/badge/Docs-GitHub%20Pages-1B3BFF?style=for-the-badge&logo=readthedocs&logoColor=white)](https://openlabaiverification.github.io/poc_hardware_aligned_zkp/)
[![CI](https://img.shields.io/github/actions/workflow/status/OpenLabAIVerification/poc_hardware_aligned_zkp/ci.yml?branch=main&style=for-the-badge&label=CI&logo=githubactions&logoColor=white)](https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp/actions/workflows/ci.yml)
[![arXiv:2606.00279](https://img.shields.io/badge/arXiv-2606.00279-B31B1B?style=for-the-badge&logo=arxiv&logoColor=white)](https://arxiv.org/abs/2606.00279)
[![Licence: Apache-2.0](https://img.shields.io/badge/Licence-Apache--2.0-0B0B0B?style=for-the-badge&logo=apache&logoColor=white)](LICENSE)
<br>
[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](pyproject.toml)
[![Rust 1.93](https://img.shields.io/badge/Rust-1.93.0-000000?style=for-the-badge&logo=rust&logoColor=white)](zk/rust-toolchain.toml)
[![STARK: Plonky3 128-bit FRI](https://img.shields.io/badge/STARK-Plonky3%20128--bit%20FRI-137A52?style=for-the-badge)](docs/zero-knowledge-proofs.md)

[Protocol](#protocol) · [Results](#results-at-a-glance) · [Quickstart](#quickstart) · [Setup and running](#setup-and-running-on-h100) · [Documentation](#documentation) · [Limits](#limits) · [Citation](#citation)

---

Floating-point rounding errors produced by ML hardware are predictable with full-software emulation. The emulator and its validation live in [hardware_rounding_error_predictor](https://github.com/NaciCankaya/hardware_rounding_error_predictor), documented in [arXiv:2606.00279](https://arxiv.org/abs/2606.00279). This repository builds a two-round verification protocol on top of it.

A prover commits to its GPU computation on the serving path, the verifier samples token positions and individual operations, and each sampled operation is proven in zero knowledge (`zk/`, Plonky3 STARKs, 128-bit proven FRI security) to match the exact BF16 and FP32 bits computed by the hardware and software stack. Every element kind and the layer-0 spot checks have real zero-knowledge proofs.

**Scenario:** prefill inference on Qwen3-4B and Qwen3-32B on one NVIDIA H100 (stock HuggingFace transformers, cuBLAS, FlashAttention-2 2.8.3, batch 1). Generated tokens and padded batches have their own protocol and zero-knowledge circuits ([Decode and batched requests](docs/decode.md)). Start with `poc.ipynb` (prefill) or `decode.ipynb` (batched decode); both notebooks are intentionally committed with their rendered outputs as reproducible walkthroughs.

This is a joint research collaboration between [Lucid Computing](https://lucidcomputing.ai) and [SASH](https://aisafety.sg).

> [!IMPORTANT]
> **Research proof of concept.** This codebase targets NVIDIA H100 GPUs, greedy decoding only, and prefill sequences of at least 385 tokens without split-K. Layer-0 spot checks are off by default and do not close post-layer-0 residual swaps outside sampled positions. The checked-in notebooks pin `verifier_seed` for reproducibility and mark those runs as demonstrations. See [Limits](#limits) before citing or deploying.

## Protocol

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/protocol-overview-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/protocol-overview-light.svg">
  <img alt="Two-round sampled replay protocol diagram showing weight commitment W on CPU, round-one GPU keyed BLAKE3 commitment R1 and client token commitment T, verifier token challenge, GPU replay and emulated FlashAttention commitment R2, verifier element sampling and optional layer-0 spot checks, and CPU Plonky3 STARK proving and verification." src="docs/assets/protocol-overview-light.svg" width="100%">
</picture>

| Step | Who | Where | What |
| --- | --- | --- | --- |
| 0 | Prover | CPU, once per model, before any request | Commit the weights (**W**: one keyed BLAKE3 commitment per weight row, per tensor, and for the model). The root is public from then on; round one records which W root was in force. |
| 1 | Prover | GPU | Prefill. Commit, for every token, the last-layer hidden state and its FlashAttention key and value rows in every layer (**R1**: one keyed BLAKE3 hash computed in place on the GPU as prefill produces these tensors). Commit the token ids once more under a fresh key given only to the client (**T**). |
| 2 | Verifier | CPU | Challenge token positions uniformly using 128 bits of fresh randomness. |
| 3 | Prover | GPU, then CPU | Rerun the prefill, keep the challenged tokens' rows, and rebuild R1's BLAKE3 tree on the CPU (must reproduce the GPU root). Recompute FlashAttention's interior with the emulator and commit every interior value of each challenged token (**R2**, one tree per token). |
| 4 | Verifier | CPU | Challenge elements within challenged tokens with probability proportional to work (or combined work and output bits), plus optional layer-0 spot checks across the sequence. |
| 5 | Prover | CPU | Produce bundled Plonky3 STARK proofs (`zk/`) for sampled elements, layer-0 spot checks, and the binding showing R1's token ids equal T's. |
| 6 | Verifier | CPU | Verify every proof against the public roots of W, R1, R2, and T (W matching round one's recorded root), and check RoPE tables against its own. |

Each challenge comes from 128 bits of fresh randomness drawn by the verifier after the commitment it answers exists, recorded in the challenge file (`protocol.challenge_randomness`). A run can pin `verifier_seed` to make its challenges reproducible, as the notebooks do; the prover could then predict them before committing, so the challenge files and verdict mark such runs as demonstrations. Each client checks `T` against the tokens it sent and received using the key it received (`poc client`; [Commitments](docs/commitments.md#t-the-clients-commitment-of-the-token-ids)).

Why R1 holds keys and values: a token's forward pass reads the keys and values of every earlier token in every layer. If they were committed only after the challenge, the prover could choose a separate history per challenged token.

## Results at a glance

| Property | Measured result | Conditions and source |
| --- | --- | --- |
| Bit-exact H100 emulation | 0 mismatches in 1,531,351 elements and 61,440 FlashAttention rows | Qwen3-32B prefill (500 and 16,000 tokens), H100 SXM ([Results](docs/results.md#a-larger-model-qwen3-32b)) |
| Decode emulation | 0 mismatches in 34.2M values; 12 of 12 next tokens match | Qwen3-4B greedy `generate`, batch 4 and 64, H100 NVL ([Decode](docs/decode.md)) |
| Honest prefill run | 2,061 of 2,061 sampled elements proven in ZK, accepted | Qwen3-4B, 500 tokens, H100 NVL (`poc.ipynb`, `runs/notebook/public/`) |
| Honest decode run | 4,081 sampled elements + 3 layer-0 checks + 4 T bindings proven in ZK | Qwen3-4B, batch 4 (520 to 1,851 prompt + 24 new), 6 min on 64 cores (`decode.ipynb`) |
| Adversarial detection | Flipped bit rejected at that element; wrong token rejected at argmax; 46/500 hidden prefix caught by 30 layer-0 checks (95% detection probability, nothing forced) | Qwen3-4B (`poc.ipynb`, `decode.ipynb`, [Results](docs/results.md)) |
| Round-one serving cost (HF) | +4.2% at 500 tokens, +0.5% at 16,000, +0.13% to +0.48% of batched `generate`, +0.27% to +0.78% of decode steps alone | Qwen3-4B, one H100 NVL, medians of 9 to 21 rounds ([Results](docs/results.md#round-ones-cost-per-request)) |
| Round-one serving cost (vLLM) | 0.1% to 0.5% estimated GPU time; 0.21% prefill and 0.42% to 0.46% decode measured in a separate vLLM worker (CPU included) | Qwen3-32B FP8, one H100 NVL, 48 to 64 concurrent requests ([vLLM overhead](research/vllm_overhead/README.md)) |
| Proving cost (Qwen3-32B) | 2.0 to 2.6 CPU core-hours per challenged token (128-bit FRI soundness) | 0.1% work bound at 90% confidence, 32 Xeon 8480CL cores ([Proving cost](research/proving_cost/README.md)) |

<p align="center">
  <img alt="Serving H100 GPUs per proving CPU against the number of deviating tokens caught with 90 percent probability for Qwen3-32B and Qwen3-4B prefill at a 0.1 percent within-token work bound." src="research/proving_cost/plots/serving_ratio.svg" width="88%">
</p>

Full tables, hardware conditions, and what each figure does and does not show live in [Results](docs/results.md) and the [documentation site](https://openlabaiverification.github.io/poc_hardware_aligned_zkp/).

## Quickstart

Run the CPU verification tests (BLAKE3 test vectors, commitment openings and tampering, sampling bounds, decode schedule, FMA32 vectors) and the Rust Plonky3 circuit constraint tests on any laptop without a GPU.

Prerequisites: Git, Make, [uv](https://docs.astral.sh/uv/) (Python 3.12), and Rust (channel pinned in `zk/rust-toolchain.toml`).

```sh
git clone https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp.git
cd poc_hardware_aligned_zkp
uv sync --locked && make check
```

Expected output (CPU tests pass; GPU and external test-vector tests skip cleanly when absent):

```text
uv run --locked ruff check poc tests
All checks passed!
uv run --locked mypy
Success: no issues found in 3 source files
uv run --locked pytest
.........................sssssssssssssssssss                             [100%]
25 passed, 21 skipped
cd zk && cargo check --locked --all-targets
cd zk && cargo test --release --locked --lib -- --test-threads=1
test result: ok. 40 passed; 0 failed; 0 ignored
```

## Setup and running on H100

Full serving, replay, and proving runs require one NVIDIA H100, CUDA 13, and Python 3.12. The November prefill runs ([Results](docs/results.md#prefill-runs-h100-sxm-november)) and Qwen3-32B runs used an H100 80GB HBM3 (SXM); the notebooks, decode work, and streaming round-one measurements used an H100 NVL. The hardware tables measured on both GPUs are identical (`data/h100_tables.sha256`).

```sh
pip install -r requirements.txt          # exact H100 CUDA 13 versions; FlashAttention 2.8.3: see requirements.txt
python scripts/make_h100_tables.py       # on the H100: measure hardware tables (4.3 GB, ~2 min) and verify checksums
cd zk && cargo build --release           # build zk/target/release/poc-zk for the host CPU (AVX-512 where available)
```

Hardware and environment details:

- Hardware tables (`scripts/make_h100_tables.py`): measures MUFU.RSQ, RCP, EX2, and SiLU tables on the GPU (every input once, using `emulator/mufu_emulator.py`) and checks them against `data/h100_tables.sha256`.
- FlashAttention 2.8.3: built from source (`v2.8.3`, nvcc 13.4.92, forward kernels only). Install into the environment or point `POC_FA2_PATH` at the build directory.
- Models: `Qwen/Qwen3-4B` (and `Qwen/Qwen3-32B` for 32B runs) cached locally under `HF_HOME`.
- GPU BLAKE3 kernel (`poc/b3gpu.py`): compiled on first use with `nvcc` and `ninja` (`CUDA_HOME`), cached in `build/b3gpu/`. Run `scripts/bringup_b3gpu.sh` to check memory, race, barrier, and initialisation invariants under `compute-sanitizer`.
- Machine settings (tables path, `POC_PYTHON`, `POC_FA2_PATH`, Slurm partition and node) come from environment variables or a gitignored `local.env` in the repository root; see `poc/config.py`.

Run the full prefill protocol in one GPU process:

```sh
python -m poc.cli all runs/NAME [--set seq_len=500 ...]
```

For an existing prefill run, `all` merges `--set` values into the saved configuration and prints it before inference. Only `init` and `all` accept `--set`. Phases can also run individually (`init`, `commit-weights`, `serve`, `benchmark`, `challenge1`, `replay`, `commit2`, `challenge2`, `prove`, `verify`, `client`); `poc/jobs.py` submits each phase to Slurm or runs locally. Settings and defaults live in `poc/protocol.py` (`DEFAULTS`).

The repository keeps only verifier-side `public/` outputs of cited runs (configs, roots, challenges, verdicts) and public weights commitments (`runs/weights_*/root.json`). Prover data and keys stay off git, so reproducing a run on another machine starts with `commit-weights` (producing a fresh key and root).

To check every element relation against an independent H100 layer-20 capture (`zk_testdata_L20_S500_H100`, 5 GB, `POC_BUNDLE`, 5,855 elements and 352 FlashAttention rows, 0 mismatches):

```sh
python tests/test_relations_on_bundle.py [BUNDLE_DIR]
```

## Documentation

Browse the rendered documentation at [openlabaiverification.github.io/poc_hardware_aligned_zkp](https://openlabaiverification.github.io/poc_hardware_aligned_zkp/) (with full-text search and `llms.txt`), or read the canonical Markdown files directly:

| Document | Contents |
| --- | --- |
| [Commitments](docs/commitments.md) | W, R1, R2, and T: layout, GPU streaming hash, memory, and client binding |
| [Elements and sampling](docs/elements-and-sampling.md) | Element kinds, two-level sampling bounds, work vs bits weighting, layer-0 spot checks |
| [Zero-knowledge proofs](docs/zero-knowledge-proofs.md) | Plaintext reference, Plonky3 STARK circuits, LogUp terminal masking, bundles, proving times |
| [Testing the circuits' constraints](docs/constraint-tests.md) | Fault witnesses per constraint, mutation testing, Z3 output-uniqueness verification |
| [Decode and batched requests](docs/decode.md) | Batched prefill and greedy decode emulation, split-K, split-KV, argmax, and decode proofs |
| [Results](docs/results.md) | Round-one cost per request, prefill runs, long contexts, KV cache continuation, Qwen3-32B |
| [Proving cost study](research/proving_cost/README.md) | Measured Qwen3-4B and Qwen3-32B proving runs, cost model, and plots |
| [Decode checks](research/decode/README.md) | Per-kernel H100 NVL bit-exact validation scripts for decode and padded batches |
| [vLLM overhead](research/vllm_overhead/README.md) | Estimated vLLM overhead and in-worker serving measurements on Qwen3-32B FP8 |

## Repository layout

| Path | What |
| --- | --- |
| `poc/` | Python protocol: keyed BLAKE3 commitments, GPU hashing, sampling, replay, prover and verifier CLI (`python -m poc.cli`) |
| `zk/` | Rust Plonky3 STARK circuits, constraint tests, vendored `p3-fri` fix, and the `poc-zk` binary |
| `emulator/` | Unmodified vendored copy of the bit-exact H100 emulator (`emulator/VENDORED.txt`) |
| `docs/` | Canonical protocol, circuit, constraint-test, decode, and results documentation |
| `tests/` | CPU unit tests and optional GPU/vector integration tests |
| `scripts/` | Hardware table generator, GPU hasher bring-up, test-vector package scripts, notebooks, and docs sync |
| `research/` | Measurements, cost model, decode validation scripts, vLLM overhead estimates, and plots |
| `runs/` | Public verifier-side outputs (configs, roots, challenges, verdicts) of every cited run |
| `data/` | Hardware table checksums, decode split-K table, public-domain prompt text, official BLAKE3 test vectors |
| `website/` | Astro Starlight documentation site built from `docs/` and `research/` |

## Limits

- Prefill covers batch 1, one sequence, optionally continuing an earlier request's KV cache (`context_len`, a multiple of 16; honest prover only). Generated tokens and padded batches use the decode protocol ([Decode](docs/decode.md#the-decode-protocol)), which is greedy only with no temperature, top-p, random sampler, or end-of-sequence stopping.
- H100 only. Prefill requires `seq_len >= 385`: below that FlashAttention-2 selects kernels the emulator does not model, and cuBLAS must not pick a split-K kernel (decode models split-K). The replay checks the kernels it ran.
- RoPE cos/sin tables are produced on the GPU and checked against the verifier's own ([Sampling](docs/elements-and-sampling.md#sampling)); at about 1e-4 of entries either BF16 neighbour is accepted.
- Layer-0 spot checks are off by default (`layer0_checks: 0`) in both protocols; each check covers 3,082 elements in 65 proofs ([Zero-knowledge proofs](docs/zero-knowledge-proofs.md#layer-0-spot-checks-in-zero-knowledge); about 3.5 minutes on 96 cores) and requires key and value rows in round one. They do not close post-layer-0 residual swaps.
- Challenges use fresh verifier randomness unless `verifier_seed` is pinned. The notebooks pin it for reproducibility; their challenges are predictable and their verdicts flag this explicitly.
- In decode's round one as built here, a sequence's root exists only once `generate` returns, so a streaming server would need to finalise each tree as the sequence ends or commit incrementally. Keys and values are read from HuggingFace's final cache rather than at each step; the cache preserves each row as written, and emulated attention from those rows matches the GPU output at every challenged head row.
- FlashAttention interior values come from the emulator and are validated through the hardware output match.

## Development

Run `make check` before opening a pull request to execute the same lint, type, Python CPU, and Rust circuit checks that CI runs. Build the documentation site locally with `make docs` (requires `pnpm` in `website/`). See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## Citation

Use GitHub's "Cite this repository" button ([CITATION.cff](CITATION.cff)) or cite:

```bibtex
@software{cankaya2026_hardware_aligned_zkp,
  author  = {Cankaya, Naci and Berrang, Pascal},
  title   = {Sampled replay of GPU inference, with zero-knowledge proofs of its elements},
  year    = {2026},
  url     = {https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp},
  license = {Apache-2.0}
}
```

For the underlying bit-exact hardware rounding emulator, also cite [arXiv:2606.00279](https://arxiv.org/abs/2606.00279).

## Security and licence

- Report verifier soundness bugs, under-constrained circuits, or commitment bypasses privately following [SECURITY.md](SECURITY.md).
- Licensed under Apache-2.0 ([LICENSE](LICENSE)). Third-party vendored code (`emulator/`, `zk/vendor/p3-fri/`, BLAKE3 CUDA rounds) and data (`data/moby_dick.txt`, `data/blake3_test_vectors.json`) keep their respective licences as listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
