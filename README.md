# WritingLikeMe

**Your message. Your voice.**

A public, multilingual writing assistant that drafts messages in the signed-in user's own writing style instead of a generic AI voice.

**Status:** Local development preview. The app runs on TanStack Start and Cloudflare's local Worker runtime. The writing preview uses hand-written English and Arabic examples. Public sign-in uses Firebase Google authentication. Hosted OAuth and Workers AI need live verification.

## Start here

| Document | Purpose |
|---|---|
| [PRD.md](PRD.md) | Product vision, users, scope and success criteria |
| [REQUIREMENTS.md](REQUIREMENTS.md) | Functional and non-functional acceptance criteria |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cloudflare architecture and module boundaries |
| [DATABASE.md](DATABASE.md) | D1 schema, ownership, retention and migrations |
| [API.md](API.md) | Versioned HTTP contracts, request/response examples |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | UI, UX, Arabic RTL and accessibility |
| [SECURITY.md](SECURITY.md) | Authentication, privacy and threat model |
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

- TanStack Start + React + strict TypeScript + Vite, with Tailwind, shadcn/ui components and Lucide icons.
- Cloudflare Workers: same-origin API and business logic, no conventional server.
- Cloudflare D1: relational records, approved sample text, versioned profiles, feedback and minimal audit metadata.
- Cloudflare Workers AI: Cloudflare-hosted model inference; no external model API by default. Candidate model is Qwen3; validate language quality before release.
- Firebase Authentication: Google sign-in only. Cloudflare verifies bearer tokens and enforces D1 authorization.
- Cloudflare WAF/rate controls where available; Workers Logs for redacted telemetry; Cron Triggers for bounded cleanup.
- Optional later: R2 for approved imports/exports, Queues for slow background jobs, Vectorize for consented semantic retrieval, AI Gateway with body logging and caching disabled. These are not MVP dependencies.

## Local development

`cf dev` and `cf build` run locally with the typed Worker configuration. Copy `.env.example` to `.env.local` and fill in the Firebase Web API key using the project instructions in [DEPLOYMENT.md](DEPLOYMENT.md). Sign in with Google, then choose **Use sample context** to try an editable example.

```bash
npm ci
npm run dev              # Worker + TanStack Start at http://localhost:5173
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

Layout follows [ARCHITECTURE.md](ARCHITECTURE.md) §4. `src/routes` contains the Start routes, `src/client` contains the workspace UI, `src/server.ts` dispatches SSR and API requests, and `src/worker` and `src/shared` hold the API handler and contracts. Vitest runs `*.test.ts` and Playwright runs `*.spec.ts`. Unknown API and application routes return JSON and HTML 404s respectively.

Every pull request runs the four CI checks (`quality`, `test`, `build`, `e2e`) and all four must be green before merge. Nothing is deployed by CI.

> Server-side branch protection is **not** enabled: GitHub returns HTTP 403 for branch protection and rulesets on private repositories without a paid plan, and this repository stays private (ADR 0006 review gate is therefore a process rule, not an enforced one). Revisit if the repository becomes public or the account upgrades; the exact API call to run is recorded in the Phase 0 report.

## Implementation status

- The workspace supports a hand-written example in English, MSA and Saudi Arabic. The editor can compare, approve and copy drafts in memory. Only theme and interface language preferences persist in the browser.
- The isolated integration suite applies [the initial D1 migration](migrations/0001_initial.sql) and exercises Firebase token verification and personal workspace provisioning behind `GET /api/v1/me` with synthetic records.
- Hosted verification, style analysis and learning remain in [the backlog](ROADMAP.md).

## Decisions to confirm before public launch

Product owner must approve target language/dialect list, sample-use consent, history retention, model license/quality/cost, Cloudflare account entitlements and data processing/location obligations. Names, limits, budgets and time targets in these documents are proposed starting values, not measured results or commitments.

No code from AppFlowy has been copied; only general engineering practices are adopted.
