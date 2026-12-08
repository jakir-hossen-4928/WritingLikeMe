# WritingLikeMe

**Your message. Your voice.**

A private, multilingual writing assistant that drafts client messages in the authenticated employee's own writing style instead of a generic AI voice.

**Status:** Specification baseline v0.1.0 (2026-12-08). Documentation and reference schema only; no application, Cloudflare resources, real accounts, or live AI integrations have been created.

## Start here

| Document | Purpose |
|---|---|
| [PRD.md](PRD.md) | Product vision, users, scope and success criteria |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Functional and non-functional acceptance criteria |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cloudflare architecture and module boundaries |
| [DATABASE.md](DATABASE.md) | D1 schema, ownership, retention and migrations |
| [API.md](API.md) | Versioned HTTP contracts, request/response examples |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | UI, UX, Arabic RTL and accessibility |
| [SECURITY.md](SECURITY.md) | Access, privacy, threat model and controls |
| [TESTING.md](TESTING.md) | Tests, evaluation dataset and release gates |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Cloudflare setup, CI/CD and recovery |
| [ROADMAP.md](ROADMAP.md) | Milestones and prioritized implementation backlog |
| [CHANGELOG.md](CHANGELOG.md) | Version history |
| [AGENTS.md](AGENTS.md) | Mandatory engineering rules for coding agents |
| [docs/adr/](docs/adr/README.md) | Architecture decision records |
| [docs/AI_STYLE_ENGINE.md](docs/AI_STYLE_ENGINE.md) | Detailed style profiling, prompt and validation design |
| [docs/schema/001_initial.sql](docs/schema/001_initial.sql) | Proposed SQLite/D1-compatible initial schema |
| [docs/SOURCES.md](docs/SOURCES.md) | Official Cloudflare references and verification notes |

## Chosen stack

- React + TypeScript + Vite, responsive SPA served by Workers Static Assets.
- Cloudflare Workers: same-origin API and business logic, no conventional server.
- Cloudflare D1: relational records, approved sample text, versioned profiles, feedback and minimal audit metadata.
- Cloudflare Workers AI: Cloudflare-hosted model inference; no external model API by default. Candidate model is Qwen3; validate language quality before release.
- Cloudflare Access: internal employee login; verify signed tokens in API and enforce active D1 membership.
- Cloudflare WAF/rate controls where available; Workers Logs for redacted telemetry; Cron Triggers for bounded cleanup.
- Optional later: R2 for approved imports/exports, Queues for slow background jobs, Vectorize for consented semantic retrieval, AI Gateway with body logging and caching disabled. These are not MVP dependencies.

## Development (Phase 0)

Foundation only: no Cloudflare account, resource, migration or deployment exists. `cf dev` and `cf build` run entirely on your machine.

```bash
npm ci
npm run dev              # Worker + SPA at http://localhost:5173
npm run check            # generate binding types, then format + lint + typecheck
npm run test:unit
npm run test:integration
npm run test:e2e         # starts `npm run dev` on its own
npm run build
npm run security:check
```

Requirements: Node `^22.23.0 || ^24.22.0 || ^26.12.0` (CI pins 26.13.0) and npm. `cf` and the Cloudflare Vite plugin are development dependencies, so no global install is needed.

| Gate | Command |
|---|---|
| Formatting | `npm run format:check` |
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests | `npm run test:unit` |
| Workers-runtime integration tests | `npm run test:integration` |
| Browser smoke tests | `npm run test:e2e` |
| Production build | `npm run build` |
| Dependency vulnerabilities | `npm run security:check` |

Layout follows [ARCHITECTURE.md](ARCHITECTURE.md) §4: `src/client` is the React SPA, `src/worker` is the Worker entrypoint, `src/shared` holds contracts used by both, `tests` holds `*.test.ts` (Vitest) and `*.spec.ts` (Playwright). The Worker only receives `/api/*`; every other path is served by static assets with an SPA fallback, so an unknown API route answers JSON 404 rather than `index.html`.

Every pull request runs the four CI checks (`quality`, `test`, `build`, `e2e`) and all four must be green before merge. Nothing is deployed by CI.

> Server-side branch protection is **not** enabled: GitHub returns HTTP 403 for branch protection and rulesets on private repositories without a paid plan, and this repository stays private (ADR 0006 review gate is therefore a process rule, not an enforced one). Revisit if the repository becomes public or the account upgrades; the exact API call to run is recorded in the Phase 0 report.

## How to use with Codex

1. Extract the ZIP into a new project directory. Keep these documents in version control. Read `AGENTS.md` first.
2. Ask Codex to read all specifications, report conflicts, and implement **Phase 0** only from ROADMAP.md.
3. Review the proposed changes and local verification results; implement one backlog item at a time.
4. Use Cloudflare CLI (`cf`) for a new project unless an existing Wrangler configuration is discovered. Review current CLI docs and generated config before creating any resources.
5. Do not provision paid services, deploy publicly, upload private message samples, or merge production changes without approval.

Suggested kickoff prompt:

> Read AGENTS.md and all linked specifications. Implement ROADMAP Phase 0 only. Use a modular Cloudflare-native architecture, current official Cloudflare documentation, and reproducible pinned dependencies. Establish the project skeleton, CI, local development, synthetic fixtures and test commands. Do not deploy or create cloud resources. Report files changed, tests actually run, failures, and remaining decisions.

## Decisions to confirm before real employee onboarding

Product owner must approve target language/dialect list, sample-use consent, history retention, allowed company domains or identities, model license/quality/cost, Cloudflare account entitlements and data processing/location obligations. Names, limits, budgets and time targets in these documents are proposed starting values, not measured results or commitments.

No code from AppFlowy has been copied; only general engineering practices are adopted.
