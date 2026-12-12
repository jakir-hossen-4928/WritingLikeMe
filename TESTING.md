# Testing and Quality Assurance

Version 0.1.0 | Local quality gates run on the TanStack Start Worker. Staging, recovery and AI evaluation remain release gates.

## 1. Strategy
Use fast deterministic unit tests, Worker/D1 integration tests with synthetic data, browser E2E, security tests and separate AI evaluation. Use Vitest and the current supported Workers runtime testing integration, React Testing Library and Playwright; pin compatible versions in Phase 0. No live inference in ordinary unit CI. Real Workers AI benchmark is an explicitly budgeted staging job using synthetic or consented redacted held-out examples. Report actual commands, environment, version, dates, outcomes and artifacts. Do not claim a screenshot proves all functionality.

The browser auth cases in `tests/e2e/account.spec.ts` cover expiry during an outage, one safe read retry, no generation replay, preserved inputs and dialogs, background checks during streaming, and clearing private state on revocation, suspension or account switch. `tests/unit/client/firebase-auth.test.ts` checks shared token renewal. These tests use synthetic identities and provider responses.

## 2. Requirement traceability / required cases

| Test ID | Requirements | Case and expected result |
|---|---|---|
| T-01 | FR-01/02, NFR-01 | A valid Firebase Google ID token provisions a personal workspace; invalid signature, expired token, wrong issuer/audience, revoked token and suspended user are denied. |
| T-02 | FR-02/11 | User A cannot access user B samples, profile, history, feedback, export, or operation ID (same org and other org); admin cannot read private text. |
| T-03 | FR-03 | Missing consent, empty/oversized samples -> reject; authorized redacted sample -> active; revoked sample text cleared and never retrieved. |
| T-04 | FR-04/05 | Manual profile with zero samples works; AI analysis <3 eligible samples rejected or manual fallback offered; invalid schema/foreign owner rejected. |
| T-05 | FR-05, NFR-03 | Concurrent activations from same revision: one wins, stale one gets 409; invalidated sample-derived profile cannot activate; restore preserves provenance. |
| T-06 | FR-06/07 | English lowercase and comma rules outside protected spans; preserve `API`, `ABC-123`, `https://example.invalid/A`, `1,250.50 SAR`; Arabic `،`, mixed direction, meaning and dialect. |
| T-07 | FR-06/07 | Draft, rewrite and translation preserve negation, numbers/dates, names, commitments; no copied sample facts or invented deadlines; critical violations blocked. |
| T-08 | FR-08/14 | Copy exact Unicode/line breaks; keyboard usable; loading/empty/error/offline/needs-review/blocked states; blocked copy disabled; no auto-send. |
| T-09 | FR-09/13 | Save off -> no stored output/context; explicit save -> history with expiry; delete -> no retrieval; export contains only own authorized content. |
| T-10 | FR-10 | Feedback opt-in, proposal only, original/edited not persisted; stale base denied; approval creates new revision, rejection unchanged. |
| T-11 | FR-11 | Public signup defaults to User. Platform administration checks current roles and denies private writing access. Team operations require active membership. Audit contains metadata only. |
| T-12 | FR-12, NFR-03 | Concurrent requests respect quotas; same key same input never triggers duplicate inference; key mismatch 409; lost no-save response not replayed; ambiguous timeout not reissued automatically. |
| T-13 | FR-15, NFR-02/09 | Cron bounded cleanup, retries safe; expiry and deletion purge; no raw content in logs, telemetry, cache, build assets or local persistence. |
| T-14 | NFR-01/02 | CSRF, XSS, SQL injection, path/role tampering, prompt injection, sample canary isolation, secret scans. |
| T-15 | NFR-04/10 | Measure p50/p95 latency and concurrency; target desktop and mobile browsers; deployable Worker build; D1 query plans/rows read. |
| T-16 | NFR-05 | Accessibility axe checks plus manual keyboard, focus, 200% zoom, RTL, screen reader, contrast. |
| T-17 | NFR-07 | Fresh migrations, prior schema upgrade, recovery, rollback rehearsal, no deleted data reintroduced; actual RPO/RTO documented. |
| T-18 | NFR-08 | Hold-out English/Arabic model benchmark and blinded pilot preference, no critical factual errors. |

## 3. Authentication verification

The Worker integration suite uses signed synthetic Firebase tokens, test signing keys, mocked Firebase account lookup and deletion, and local D1. It covers fresh and forward migrations, invalid and expired tokens, wrong project, stale sessions, provisioning races, legacy account preservation, suspension, platform roles, personal isolation, quota reservations, export and deletion.

Playwright uses a simulated Firebase SDK session and API fixtures for deterministic signup, returning login, reload persistence, logout, onboarding, English and Arabic RTL, mobile, administration and workspace behavior. The separate live popup check opens the official Google account chooser without submitting credentials. Finish an interactive external-account sign-in in approved staging to verify the OAuth callback, real tokens, and end-to-end signup.

## 4. AI evaluation protocol
- Create a consented held-out dataset not used as prompt examples: start with 30 English + 30 Arabic prompts per evaluation round, including short WhatsApp and email, Saudi dialect and MSA, cross-language context, numbers, names, URLs and negation. Add adversarial fixtures. Use synthetic names/secrets. Keep writer identity separate from rating data.
- Compare generic baseline and personalized candidate with same task/model configuration where possible; randomize presentation, blind raters to condition. Ask author which sounds like them (A/B/tie), assess meaning accuracy and critical facts before style. Bilingual reviewer checks Arabic/dialect and cross-language meaning.
- Mechanical hard rules: pass fraction among eligible outputs, protected spans excluded from punctuation/case changes. Critical fact errors count separately; no averaging away a critical failure. Human meaning pass, preference, median edit time, latency, token usage/cost and number of repairs tracked by model/prompt/profile schema version and language/mode.
- Gates: PRD targets, zero known critical fact errors or cross-owner leakage in critical test set, per-language readiness. If insufficient sample evidence or language quality below target, clearly disable/not release that language. Report ties, sample sizes, failure cases and uncertainty; no invented scores.

Example case: input `tell the client the price is 1,250.50 SAR and do not promise delivery on Friday`; profile lowercase/no comma. Expected: preserve amount exactly and negation; no invented Friday delivery commitment. Arabic output may use Arabic prose while preserving protected value unless user explicitly asks for equivalent formatting.

## 5. CI gates and commands to implement
The repository provides these scripts:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e
npm run build
npm run security:check
```

Set `PLAYWRIGHT_BASE_URL` to an existing WritingLikeMe dev server to reuse it if the default port is occupied.

Use `cf` per DEPLOYMENT.md to verify Worker build and local/staging runtime. CI jobs publish test/coverage artifacts stripped of content; required checks on PRs, explicit approval for production. Model evaluation job is budgeted, manual or gated for model/prompt changes. Security scan tools selected in Phase 0; do not claim scanner is configured before it exists.

## 6. Test evidence template
Record: test ID, requirement, commit SHA, environment, date, input fixture, expected result, observed result, status `pass/fail/blocked/not_run`, evidence location and corrective issue. No real client text in evidence. Release blocked on failed P0/critical tests, auth isolation, privacy review, migration/restore or unapproved model changes. Track pilot results separately from CI. See [REQUIREMENTS.md](REQUIREMENTS.md) and [ROADMAP.md](ROADMAP.md).

## Real-time draft streaming

The streaming browser fixture verifies visible text before completion, cancellation, and the completed editor on desktop and mobile. The Worker integration suite exercises authenticated Gemini SSE and interrupted output using synthetic data.
## Personalized learning

FR-10 integration cases exercise owner isolation, consent, persistence, idempotency, analysis, concurrent approval, version restore and per-language prompt construction. Use synthetic text for provider checks and browser fixtures.

## Lovable integration checks

Run npm run check, npm run test:unit, npm run test:integration, npm run test:e2e and npm run build. To exercise the local Worker without enabling remote AI, set CI=true for npm run dev and point PLAYWRIGHT_BASE_URL to that local server.

The Playwright workspace checks cover 320, 375, 390, 430, 768, 1024, 1440 and 1920 px. They exercise drawer focus return, sidebar collapse, English/Arabic direction, clipboard, disabled history and system appearance. The browser stream fixture controls incremental previews and finalization, and checks cancellation plus stable editor geometry. Existing Worker integration tests cover synthetic identity verification, D1 migrations and draft/learning boundaries. See the [integration report](docs/UI_INTEGRATION_REPORT.md) for run results and remaining live checks.

## Public landing and entry flow

Run landing.spec.ts and the account suite against the local Worker. The tests cover public SSR metadata, authenticated and unauthenticated entry, onboarding, logout, direct private-route and API access, the static comparisons, the showcase switcher, FAQ, keyboard drawer, Arabic RTL, appearance and the nine supported viewport widths.

Fixture-based account tests exercise the application flow. The live Firebase popup and full sign-in are separate checks. Measure the guest landing page without supplying any writing context or private credentials.

## Platform admin and cost verification

Run tests/integration/ai-usage.test.ts and accounts.test.ts for atomic budget, settlement, permissions and audit behavior. The Playwright platform suite uses synthetic accounts and provider metrics to exercise desktop and mobile views.
