# AGENTS.md

Instructions for coding agents and contributors. Read this file, then [README.md](README.md) and the relevant page under [docs/](docs/).

## What this project is

A proof-of-concept protocol and Plonky3 STARK prover that verifies NVIDIA H100 transformer inference (Qwen3-4B and Qwen3-32B) bit for bit on sampled operations. It does not claim full-request soundness on non-greedy sampling, non-H100 GPUs, or post-layer-0 residual swaps outside the sampled positions.

## Sources of truth

- Code (`poc/slices.py`, `poc/protocol.py`, `poc/decode_protocol.py`, `zk/src/`) and measured run artefacts (`runs/*/public/`, `research/`) win over prose.
- `docs/` and `research/*/README.md` are the canonical documentation sources. Never hand-edit generated files under `website/src/content/docs/`; edit the Markdown sources and run `make docs`.
- If code and documentation disagree, update both in the same pull request.

## Hard rules

1. **No secrets, personal paths, or internal hosts** in tracked files, configs, logs, or fixtures. Machine settings belong in environment variables or the gitignored `local.env` (see `poc/config.py`).
2. **No prover secrets, model weights, hardware tables, or proof archives in git.** Only public run outputs (`runs/*/public/`), public weight roots (`runs/weights_*/root.json`), and small checksums belong in the repository.
3. **Every published number carries its unit, hardware, conditions, and source script or run directory.** Compute derived numbers in code; never invent or round away unfavourable measurements.
4. **Claims follow the mechanism.** Use "verified", "committed", "bound", "sampled", "measured", and "replayed". Never use "provably safe", "unhackable", "trustless", or marketing superlatives.
5. **Never weaken a circuit constraint, soundness parameter, or test to make a check pass.** Record failures and limits plainly.
6. **Preserve third-party provenance.** Do not modify `emulator/` without updating `emulator/VENDORED.txt`, or `zk/vendor/p3-fri/` without updating `zk/vendor/p3-fri/VENDORED.txt` and `THIRD_PARTY_NOTICES.md`.

## Commands

```sh
uv sync --locked                                              # install CPU dev environment
make check                                                    # everything CI runs, in order
make check-py                                                 # ruff, mypy, CPU pytest
make check-rust                                               # cargo check and release lib tests
uv run --locked pytest tests/test_commitments.py -k flat_r1   # one Python test
cd zk && cargo test --release --locked --test mask -- --test-threads=1  # one Rust integration test
make docs                                                     # sync docs/ and build website/
```

Full GPU runs (`serve`, `replay`, `benchmark`, `scripts/make_h100_tables.py`, `scripts/bringup_b3gpu.sh`) require an NVIDIA H100, CUDA 13, FlashAttention 2.8.3, and the pinned environment in `requirements.txt`. They do not run in CI.

## Working practice

- Ship each behavioural change with a test, and update `docs/` and `CHANGELOG.md` when protocol behaviour, circuits, or measured results change.
- Run Rust STARK tests with `--release -- --test-threads=1` (Plonky3 proving is slow in debug builds and uses internal Rayon parallelism).
- Keep commits small with an imperative subject under 72 characters and a body explaining why.

## Writing style

Plain, dense, active voice, short sentences. State units, hardware, and conditions beside every number. No em dashes or en dashes: use commas, colons, full stops, or parentheses (keep genuine minus signs `−` in equations). British spelling (`licence`, `organisation`, `behaviour`, `modelling`, `normalise`).

## Layout

| Path | What |
| --- | --- |
| `poc/` | Python protocol: keyed BLAKE3 commitments, GPU hashing (`b3gpu.py`, `decode_hash.cu`), sampling, replay, prover and verifier CLI |
| `zk/` | Rust Plonky3 STARK circuits (`poc-zk`), AIR constraint tests, and vendored `p3-fri` deadlock fix |
| `emulator/` | Vendored copy of the bit-exact H100 floating-point emulator |
| `docs/` | Canonical protocol, circuit, constraint-test, decode, and results documentation |
| `research/` | Measurement scripts, cost model, decode checks, vLLM overhead estimates, and plots |
| `runs/` | Public verifier-side artefacts (`config.json`, roots, challenges, verdicts) of cited runs |
| `tests/` | CPU unit tests and optional GPU/vector integration tests |
| `scripts/` | Hardware table generator, GPU hasher bring-up, vector export, notebooks, and docs sync |
| `website/` | Astro Starlight documentation site built from `docs/` and `research/` |
