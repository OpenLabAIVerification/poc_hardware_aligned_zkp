# Contributing

This repository is research in the open. Contributions that improve circuit soundness, reproducibility, test coverage, cross-platform usability, or documentation clarity are welcome.

## Set up (CPU development)

Prerequisites: Git, Make, [uv](https://docs.astral.sh/uv/), Python 3.12, and Rust (pinned in `zk/rust-toolchain.toml`).

```sh
git clone https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp.git
cd poc_hardware_aligned_zkp
uv sync --locked
make check
```

For full GPU runs (H100, CUDA 13, FlashAttention 2.8.3), use the exact pinned environment in `requirements.txt` and see the setup section of [README.md](README.md#setup).

## Documentation site

The documentation site in `website/` is generated from `docs/` and `research/*/README.md`. Edit the Markdown files in `docs/` or `research/`, then build and preview with:

```sh
pnpm --dir website install --frozen-lockfile
make docs
make docs-dev
```

## Before opening a pull request

- `make check` passes locally. It runs the same Python and Rust checks as CI.
- Behavioural changes include a test; bug fixes include a test that fails before the fix.
- Circuit changes in `zk/src/` include fault witnesses showing each new constraint is needed, and an updated uniqueness check (`research/constraint_uniqueness.py`) where applicable.
- Every measurement added to documentation carries its unit, hardware, conditions, and source script or run directory.
- Documentation follows the writing rules in [AGENTS.md](AGENTS.md#writing-style).
- For large changes, open an issue first so maintainers can agree on scope and design.

## Commits

Use concise, imperative commit subjects under 72 characters, and explain why in the commit body when the motivation is not obvious from the diff.

## Reporting a vulnerability

Do not report security or soundness flaws in a public issue. Follow [SECURITY.md](SECURITY.md).

## Code of conduct

Participation in this project is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).
