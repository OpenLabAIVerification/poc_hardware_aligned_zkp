# Single entry point for every check CI runs, in the same order.
.PHONY: check check-py check-rust docs docs-dev clean-docs

check: check-py check-rust

check-py:
	uv run --locked ruff check poc tests scripts/sync_docs.py
	uv run --locked mypy
	uv run --locked pytest

check-rust:
	cd zk && cargo check --locked --all-targets
	cd zk && cargo test --release --locked --lib -- --test-threads=1

docs:
	uv run --locked python scripts/sync_docs.py
	cd website && pnpm build

docs-dev:
	uv run --locked python scripts/sync_docs.py
	cd website && pnpm dev

clean-docs:
	rm -rf website/dist website/.astro website/src/content/docs website/public/assets website/public/raw website/public/llms.txt website/public/llms-full.txt
