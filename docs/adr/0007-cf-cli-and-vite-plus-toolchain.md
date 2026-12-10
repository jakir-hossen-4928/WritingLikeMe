# ADR 0007 — Cloudflare `cf` CLI and Vite+ toolchain

Date: 2026-12-08 | Status: Accepted (Phase 0 implementation)

## Context
ADR 0001 selects the `cf` CLI and a typed `cloudflare.config.ts` for new projects. Phase 0 (WLM-001) still had to choose the concrete build, format, lint and test toolchain, and pin it. Cloudflare's `cf init` currently scaffolds a Vite+ project rather than a plain Vite project, and TESTING.md requires the `format:check`, `lint`, `typecheck`, `test:unit`, `test:integration`, `test:e2e`, `build` and `security:check` npm scripts.

## Options
1. Adopt the toolchain `cf init` generates: Vite+ (`vite-plus`, which bundles Oxfmt formatting, Oxlint linting and Vitest testing) plus `@cloudflare/vite-plugin` 2.0 RC, with `cf` as a devDependency.
2. Plain Vite + `@vitejs/plugin-react` with separate ESLint, Prettier, Vitest and Playwright toolchains.
3. Wrangler-based project, which ADR 0001 already rejected for new projects.

## Decision
Option 1, with these adjustments:
- `vite-plus` is pinned to `1.9.0` instead of the `1.4.0` that `cf init` currently generates. Versions `<=1.5.0` carry two high-severity advisories (GHSA-p79r-mf8q-r78h, GHSA-5qr3-w62x-jmwx), which would fail the SECURITY.md supply-chain gate. `1.9.0` was verified to build, test, type-check and lint cleanly with `0 vulnerabilities`.
- All toolchain dependencies are pinned exactly and committed with `package-lock.json`; `npm ci` is the only CI install command.
- Playwright is added for `test:e2e` because TESTING.md names it explicitly; Vitest owns `*.test.ts` and Playwright owns `*.spec.ts`.
- The documented `fmt.ignorePatterns` excludes the baseline specification documents, because AGENTS.md §1 treats them as authored inputs that tooling must not rewrite as a side effect.
- npm install-script approvals for `esbuild` and `workerd` are recorded in `package.json` (`allowScripts`) so a fresh `npm ci` reproduces the same dependency behaviour locally and in CI.

## Consequences
One toolchain instead of four reduces configuration surface and matches current official Cloudflare scaffolding, but couples formatting and linting to a young 1.x tool. `vp fmt`/`vp lint` are the entry points, so a future migration to ESLint/Prettier is a script-level swap, not a code change. Vite+ is a development dependency only; it never ships in the Worker bundle or the browser assets.

## Revisit conditions
- A Vite+ advisory or breaking change that cannot be pinned away.
- A lint rule or formatter behaviour the project needs that Oxlint/Oxfmt cannot express.
- Cloudflare deprecating `cf` programmatic configuration in favour of a different typed config format.
