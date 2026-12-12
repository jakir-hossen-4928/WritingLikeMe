# Product Roadmap and Implementation Backlog

Development sequence follows the updated brief. The issue dependencies below still govern backend and release gates.

| Phase | Goal | Exit gate |
|---|---|---|
| 0 — Foundation | TanStack Start, typed Cloudflare config, pinned tools and CI | Local build, SSR and API smoke tests |
| 1 — UI Foundation | Navigation, themes, RTL, route and account states | Responsive browser and accessibility checks |
| 2 — Writing Workspace | Editor, language and dialect controls, local sample flow | Form validation, edit/compare/copy and browser verification |
| 3 — Backend Integration | Firebase Auth, D1, profiles, samples, Workers AI and feedback | Isolation, migration and model evaluation evidence |
| 4 — Learning and privacy | History, feedback proposals, deletion/export | Opt-in, retention, approved feedback and race tests |
| 5 — Admin and operations | Membership admin, quotas, logs, cron, recovery | Redacted telemetry, cost/abuse controls and recovery drill |
| 6 — Private pilot | Staging, consented evaluation, corrections | All P0 gates, privacy/model approval and pilot sign-off |
| 7 — Production | Gated rollout, monitoring and runbook | Approved release + rollback/recovery evidence |
| Later | Additional languages, retrieval, imports, extension/SaaS | Separate ADR, evidence and security review |

## Issue-ready backlog

Local implementation covers WLM-001, the workspace preview for WLM-012, D1 migrations for WLM-004, Firebase Google accounts for WLM-005 and platform administration for WLM-015. Hosted OAuth and migration verification remain in WLM-019. Style analysis and learning workflows remain open.

| Issue | Priority | Work and acceptance criteria | Depends on |
|---|---|---|---|
| WLM-001 | P0 | TanStack Start + Worker TypeScript, local typed cf config, pinned lockfile, source boundaries; build/lint/typecheck pass. | — |
| WLM-002 | P0 | GitHub issue/PR templates, conventional commits, CI test jobs, environment protection, README. Required checks defined; no deploy by default. | 001 |
| WLM-003 | P0 | Runtime schemas and API error envelope; size/origin/no-store controls and request IDs. Contract tests. | 001 |
| WLM-004 | P0 | Promote reference D1 SQL into reviewed migration; synthetic org/user fixtures; constraints/upgrade tests. | 001 |
| WLM-005 | P0 | Firebase Google ID verification, UID provisioning, and server-side role and account checks. | 003,004 |
| WLM-006 | P0 | Owner-scoped samples CRUD, consent and redaction UX; revoke clears text and invalidates derived versions. | 004,005 |
| WLM-007 | P0 | Manual profiles, versioned rules, activation CAS, restore and same-language fallback; concurrency tests. | 006 |
| WLM-008 | P0 | Workers AI adapter (mock + configured hosted model), strict response parsing, cost/timeout caps; no reasoning exposure. | 003 |
| WLM-009 | P0 | Atomic idempotency/quota reservation for costly ops; duplicate/ambiguous timeout tests, no overspend from races. | 004,005,008 |
| WLM-010 | P0 | Style analysis statistics, bounded model suggestions, provenance and approval; insufficient samples handled. | 007,008,009 |
| WLM-011 | P0 | Prompt builder, exact/general profile selection, protected spans, one bounded repair, safe statuses; prompt-injection tests. | 007,009,010 |
| WLM-012 | P0 | Writer UI English/Arabic + RTL, draft/translate/rewrite, editable/copy states, warnings and basic mode. | 011 |
| WLM-013 | P0 | Optional history retains the input and generated text for completed drafts, with deletion/export and no private content in browser storage. | 012 |
| WLM-014 | P0 | Consent-based feedback comparison and rule patch, review/approve/reject; no raw feedback text saved. | 010,012 |
| WLM-015 | P0 | Admin invite/member management, last-admin guard, aggregate usage and metadata audit. | 005,009 |
| WLM-016 | P0 | Privacy deletion request, immediate disable, ordered purge and bounded cron cleanup; race and restore reconciliation. | 006,013,014,015 |
| WLM-017 | P0 | Redacted logs, cost/latency dashboard or metrics, failure alerting, security hardening, docs. | 009,016 |
| WLM-018 | P0 | Complete cross-tenant/security, accessibility and browser E2E; evidence by requirement ID. | 012–017 |
| WLM-019 | P0 | Staging Firebase/Workers/D1/AI setup with owner approval; migration and restore drill, synthetic smoke test. | 018 |
| WLM-020 | P0 | Blinded English/Arabic held-out evaluation + pilot consent, compare baseline, record quality/cost and blockers. | 019 |
| WLM-021 | P0 | Approved production release, changelog, monitor, rollback rehearsal and support runbook. | 020 |
| WLM-022 | P1 | Evaluate Bangla/Urdu/Hindi output profiles; enable only passing languages. | 020 |
| WLM-023 | P1 | Evaluate Vectorize retrieval or Queues only if metrics justify; deletion and isolation ADR/tests. | 020 |
| WLM-024 | P2 | Browser extension/public SaaS integrations: separate product and privacy approval; no auto-send by default. | New scope |

## Workflow
Each issue: problem -> proposed design -> acceptance criteria -> implementation branch -> local tests -> PR with linked issue and evidence -> automated CI -> review -> merge -> staging verification -> tagged release. Keep tasks small, do not implement all phases in one agent run. Use a Kanban board with Backlog, Ready, In Progress, Review, QA, Done, Blocked. Done requires relevant tests actually executed or explicit blocker, and all release gates still enforced. Record decisions in ADRs. Uncertainty, missing requirements and changes are written down before code.

## Suggested release versions
`v0.1.0` spec baseline; `v0.2.0` foundation/auth; `v0.3.0` style studio; `v0.4.0` writing engine; `v0.5.0` feedback/privacy; `v0.9.0` private pilot; `v1.0.0` only after production approval. These are proposed milestones, not shipped versions. See [CHANGELOG.md](CHANGELOG.md).

## Real-time draft streaming

The streaming composer uses the same endpoint for generation and revisions. Broader style fidelity measurement and live account-level performance checks remain open.
## Personalized learning

FR-10 implements reviewable opt-in learning from individual corrections. Provider evaluation across longer multilingual rewrites and a periodic retention sweep remain follow-up work.

## Lovable workspace integration

The local integration branch covers the workspace and navigation redesign for WLM-012, saved message navigation for WLM-013 and learning presentation for WLM-014. The preview's disconnected account and data implementations were excluded. Remaining acceptance work includes live Google registration and return sign-in with a test account, provider streaming on an approved environment, and the native mobile keyboard and safe-area checks. WLM-006 sample management and WLM-007 explicit profile selection remain separate backend capabilities.

## Public landing page

The landing page and Google entry flow cover public discovery and onboarding. Hosted external-account signup, provider acceptance and field performance metrics remain staging and release checks.

## Platform operations

The initial administration and cost controls implement WLM-009 and WLM-015 locally. Hosted analytics provisioning, billing reconciliation and broader model catalog acceptance remain release work.
