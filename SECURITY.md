# Security

## Reporting a vulnerability

Report security issues privately through [GitHub private vulnerability reporting](https://github.com/OpenLabAIVerification/poc_hardware_aligned_zkp/security/advisories/new). Do not open a public issue or pull request for an unpatched soundness or security flaw.

We aim to acknowledge reports within three working days and agree on a disclosure date with the reporter, normally within 90 days.

## What counts as a vulnerability

This repository implements a cryptographic verification protocol and zero-knowledge proof system. Report any of the following privately:

- Verifier soundness bugs, where `poc-zk verify` or `poc.cli verify` accepts a proof or transcript for a computation that does not match the committed inputs, outputs, weights, or hardware-emulated relations.
- Under-constrained AIR circuits in `zk/src/` that accept a different output than the reference relation for valid committed inputs.
- Commitment or binding bypasses allowing inconsistent openings against `W`, `R1`, `R0`, `R2`, or the client token commitment `T`, or decoupling `R1`'s token ids from `T`.
- Zero-knowledge leaks exposing private witness values, commitment keys, or token ids through public proof fields, LogUp terminals (`zk/src/mask.rs`), or error metadata.
- Schedule or dispatch bypasses around RoPE table validation, split-K table binding, or FlashAttention split schedule enforcement in the verifier.
- Build, CI, or tooling flaws causing code execution, credential exposure, or checks reported as passing when they did not run.

## Scope

The `main` branch (`poc/`, `zk/`, `emulator/`, `scripts/`, `.github/workflows/`) is in scope.

Documented protocol limits in [README.md](README.md#limits) are out of scope: post-layer-0 residual swaps outside sampled positions, non-greedy sampling, and predictable challenges when `verifier_seed` is pinned for demonstration notebooks. Vulnerabilities in upstream dependencies (PyTorch, Transformers, FlashAttention, Plonky3) should be reported to their respective maintainers.

This is research proof-of-concept software. It has not undergone a formal external cryptographic audit and is not intended for production deployment without independent review.
