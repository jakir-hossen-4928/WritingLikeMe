# Testing and Quality Assurance

Version 0.1.0 | Test plan only. No application or AI benchmark results exist yet. Local SQLite reference schema QA is not D1 integration evidence.

## 1. Strategy
Use fast deterministic unit tests, Worker/D1 integration tests with synthetic data, browser E2E, security tests and separate AI evaluation. Use Vitest and the current supported Workers runtime testing integration, React Testing Library and Playwright; pin compatible versions in Phase 0. No live inference in ordinary unit CI. Real Workers AI benchmark is an explicitly budgeted staging job using synthetic or consented redacted held-out examples. Report actual commands, environment, version, dates, outcomes and artifacts. Do not claim a screenshot proves all functionality.

## 2. Requirement traceability / required cases

| Test ID | Requirements | Case and expected result |
|---|---|---|
| T-01 | FR-01/02, NFR-01 | Valid Access JWT + active member -> success; expired, invalid signature, wrong issuer/audience, unknown subject, revoked member -> denied. |
| T-02 | FR-02/11 | User A cannot access user B samples, profile, history, feedback, export, or operation ID (same org and other org); admin cannot read private text. |
| T-03 | FR-03 | Missing consent, empty/oversized samples -> reject; authorized redacted sample -> active; revoked sample text cleared and never retrieved. |
| T-04 | FR-04/05 | Manual profile with zero samples works; AI analysis <3 eligible samples rejected or manual fallback offered; invalid schema/foreign owner rejected. |
| T-05 | FR-05, NFR-03 | Concurrent activations from same revision: one wins, stale one gets 409; invalidated sample-derived profile cannot activate; restore preserves provenance. |
| T-06 | FR-06/07 | English lowercase and comma rules outside protected spans; preserve `API`, `ABC-123`, `https://example.invalid/A`, `1,250.50 SAR`; Arabic `،`, mixed direction, meaning and dialect. |
| T-07 | FR-06/07 | Draft, rewrite and translation preserve negation, numbers/dates, names, commitments; no copied sample facts or invented deadlines; critical violations blocked. |
| T-08 | FR-08/14 | Copy exact Unicode/line breaks; keyboard usable; loading/empty/error/offline/needs-review/blocked states; blocked copy disabled; no auto-send. |
| T-09 | FR-09/13 | Save off -> no stored output/context; explicit save -> history with expiry; delete -> no retrieval; export contains only own authorized content. |
| T-10 | FR-10 | Feedback opt-in, proposal only, original/edited not persisted; stale base denied; approval creates new revision, rejection unchanged. |
| T-11 | FR-11 | Admin invite matches verified email, expired/revoked invite denied, duplicate acceptance idempotent; last-admin protection; audit contains metadata only. |
| T-12 | FR-12, NFR-03 | Concurrent requests respect quotas; same key same input never triggers duplicate inference; key mismatch 409; lost no-save response not replayed; ambiguous timeout not reissued automatically. |
| T-13 | FR-15, NFR-02/09 | Cron bounded cleanup, retries safe; expiry and deletion purge; no raw content in logs, telemetry, cache, build assets or local persistence. |
| T-14 | NFR-01/02 | CSRF, XSS, SQL injection, path/role tampering, prompt injection, sample canary isolation, secret scans. |
| T-15 | NFR-04/10 | Measure p50/p95 latency and concurrency; target desktop and mobile browsers; deployable Worker build; D1 query plans/rows read. |
| T-16 | NFR-05 | Accessibility axe checks plus manual keyboard, focus, 200% zoom, RTL, screen reader, contrast. |
| T-17 | NFR-07 | Fresh migrations, prior schema upgrade, recovery, rollback rehearsal, no deleted data reintroduced; actual RPO/RTO documented. |
| T-18 | NFR-08 | Hold-out English/Arabic model benchmark and blinded pilot preference, no critical factual errors. |

## 3. Unit and integration coverage
Unit: style rule schema, Unicode tokenizer, protected span detection, prompt boundaries, rule validation, response parsing, mode fallback, consent state, quotas and error mapping. Mock provider responses for malformed JSON, thinking wrappers, empty response, timeout, 429, 5xx. Never allow generic fallback to masquerade as personalized output.

Integration: actual Worker handler in local runtime; apply D1 migrations; seed two orgs and three members (synthetic). Exercise auth middleware with test signing keys only in test runtime, prepared queries, unique constraints and transaction guards. Force DB errors and races. Test provider adapter boundary with mocks; stage separate real inference. Aim for >=80% branch coverage in auth/ownership/validation/quota modules as an initial target; critical branches require explicit negative tests regardless of aggregate coverage.

E2E: Playwright scenarios for onboarding -> sample -> profile -> draft -> copy/edit -> feedback -> approve -> regenerate; basic mode; admin invites; history/privacy; Arabic RTL/mobile; denied direct URL; no-save reload. Test actual staging Access policy and JWT verification, not merely mocked local authentication. Test the same-origin API route precedence including unknown `/api/*` paths.

## 4. AI evaluation protocol
- Create a consented held-out dataset not used as prompt examples: start with 30 English + 30 Arabic prompts per evaluation round, including short WhatsApp and email, Saudi dialect and MSA, cross-language context, numbers, names, URLs and negation. Add adversarial fixtures. Use synthetic names/secrets. Keep writer identity separate from rating data.
- Compare generic baseline and personalized candidate with same task/model configuration where possible; randomize presentation, blind raters to condition. Ask author which sounds like them (A/B/tie), assess meaning accuracy and critical facts before style. Bilingual reviewer checks Arabic/dialect and cross-language meaning.
- Mechanical hard rules: pass fraction among eligible outputs, protected spans excluded from punctuation/case changes. Critical fact errors count separately; no averaging away a critical failure. Human meaning pass, preference, median edit time, latency, token usage/cost and number of repairs tracked by model/prompt/profile schema version and language/mode.
- Gates: PRD targets, zero known critical fact errors or cross-owner leakage in critical test set, per-language readiness. If insufficient sample evidence or language quality below target, clearly disable/not release that language. Report ties, sample sizes, failure cases and uncertainty; no invented scores.

Example case: input `tell the client the price is 1,250.50 SAR and do not promise delivery on Friday`; profile lowercase/no comma. Expected: preserve amount exactly and negation; no invented Friday delivery commitment. Arabic output may use Arabic prose while preserving protected value unless user explicitly asks for equivalent formatting.

## 5. CI gates and commands to implement
Define reproducible npm scripts in Phase 0; these names are planned, not currently runnable:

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

Use `cf` per DEPLOYMENT.md to verify Worker build and local/staging runtime. CI jobs publish test/coverage artifacts stripped of content; required checks on PRs, explicit approval for production. Model evaluation job is budgeted, manual or gated for model/prompt changes. Security scan tools selected in Phase 0; do not claim scanner is configured before it exists.

## 6. Test evidence template
Record: test ID, requirement, commit SHA, environment, date, input fixture, expected result, observed result, status `pass/fail/blocked/not_run`, evidence location and corrective issue. No real client text in evidence. Release blocked on failed P0/critical tests, auth isolation, privacy review, migration/restore or unapproved model changes. Track pilot results separately from CI. See [REQUIREMENTS.md](REQUIREMENTS.md) and [ROADMAP.md](ROADMAP.md).
