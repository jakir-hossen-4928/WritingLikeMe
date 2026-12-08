# Changelog

All notable changes to the project will be recorded here. Use a versioned release history and human-readable notes. Distinguish changes to specifications from shipped functionality.

## [Unreleased]

### Added
- Phase 0 foundation (WLM-001, WLM-002): React SPA and Worker built from one Vite project with typed `cloudflare.config.ts`, exact-pinned lockfile, source boundaries under `src/client`, `src/worker` and `src/shared`, Vitest unit and Workers-runtime integration suites, Playwright smoke suite, GitHub Actions CI, issue/PR templates and conventional-commit checking.
- ADR 0007 recording the `cf` CLI + Vite+ toolchain decision and the advisory-driven `vite-plus` pin.

### Planned
- Runtime schemas, API error envelope and contract tests (WLM-003), then reviewed D1 migration with synthetic fixtures (WLM-004) and Phase 1 identity work.

### Known limitations
- Server-side branch protection is unavailable: GitHub returns HTTP 403 for branch protection and rulesets on private repositories without a paid plan. The four CI checks run on every pull request, but nothing server-side blocks a direct push to `main`.
- `GET /api/v1/health` is not authenticated yet; Access JWT verification lands in WLM-005. Nothing may be deployed to a protected hostname before then.
- The `AI` binding is not declared, because an unused AI binding makes the local test runtime request Cloudflare credentials, which PR checks must never hold.

## [0.1.0] — 2026-12-08 (Specification baseline)

### Added
- Product requirements and acceptance criteria for an employee-specific multilingual writing assistant.
- Cloudflare-native architecture using Workers, D1, Workers AI and Access.
- Draft D1 schema, versioned API specification, style profile example and AI style engine design.
- Design system, security/privacy, testing, deployment and prioritized roadmap.
- Coding-agent instructions and architecture decision records.

### Limitations
- Documentation only. No working app, live API, deployed resources, model evaluation or production security audit.
- Reference SQL is a starting point, not a production migration. Cloudflare configuration, pricing, identity policy and model quality require verification during implementation.
