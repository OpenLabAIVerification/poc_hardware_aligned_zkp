# Security

## Reporting a vulnerability

Report security issues privately through [GitHub private vulnerability reporting](https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp/security/advisories/new). Do not open a public issue or pull request for an unpatched soundness or security flaw.

We aim to acknowledge reports within three working days and coordinate a disclosure timeline with the reporter, normally within 90 days.

## What counts as a vulnerability

This repository implements a cryptographic verification protocol and zero-knowledge proof system. The following are in scope:

- **Verifier soundness bugs:** any way to produce a proof or transcript that `poc-zk verify` or `poc.cli verify` accepts for a computation that does not match the committed inputs, outputs, weights, or hardware-emulated relations.
- **Under-constrained AIR circuits:** missing or faulty constraints in `zk/src/` that allow a prover to satisfy a circuit with a different output than the reference relation for valid committed inputs.
- **Commitment and binding bypasses:** ways to open inconsistent values against `W`, `R1`, `R0`, `R2`, or client token commitment `T`, or to decouple `R1`'s token ids from `T`.
- **Zero-knowledge leaks:** leakage of private witness values, commitment keys, or token ids through public proof fields, LogUp terminals (`zk/src/mask.rs`), or error metadata.
- **Schedule or dispatch mismatches:** ways to bypass RoPE table validation, split-K table binding, or FlashAttention split schedule enforcement in the verifier.
- **Build, CI, or tooling flaws:** code execution, credential exposure, or checks reported as passing when they did not run.

## Scope

- **In scope:** the `main` branch (`poc/`, `zk/`, `emulator/`, `scripts/`, `.github/workflows/`).
- **Out of scope:** documented protocol limits listed in [README.md](README.md#limits) (such as post-layer-0 residual swaps outside sampled positions, non-greedy sampling, and predictable challenges when `verifier_seed` is pinned for demonstration notebooks); vulnerabilities in upstream dependencies (PyTorch, Transformers, FlashAttention, Plonky3), which should be reported to their respective maintainers.

This is research proof-of-concept software. It has not undergone a formal external cryptographic audit and is not intended for production deployment without independent review.
