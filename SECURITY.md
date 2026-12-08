# Security, Privacy and Trust

Version 0.1.0 | Proposed controls and release requirements, not a completed audit.

## 1. Trust boundaries and identities
- Cloudflare Access protects the company hostname, with approved employee identities (SSO or configured email OTP) and MFA where available. Disable alternate unprotected Worker hostnames and preview links for production. Configure staging separately. No public signup.
- Verify the signed `Cf-Access-Jwt-Assertion` at the Worker API using trusted Access JWKS, allowed RS256 algorithm, expected issuer and application audience, expiration and nbf. Use configured issuer, never derive trust from a token. Refresh trusted keys on rotation; reject unknown/bad signatures, unexpected service-token identities and unavailable verification unless a valid cached key remains. Static-assets routing may not expose `ctx.access`; do not rely on it. Do not accept a caller-provided email header as identity.
- Resolve `(issuer, subject)` to an active app user; use verified identity email only for matching a pre-approved invite, then bind stable subject. Prevent account takeover on email changes/reuse. Apply Access plus active D1 membership for every data route, with actor/tenant/owner scopes in repositories. Offboarding revokes membership immediately and updates Access policy/session according to runbook.
- Bootstrap first org/admin via reviewed operator migration/seed using approved identity, not a public API; seed only synthetic data in local/staging.

## 2. Permission matrix

| Action | Member | Org admin | Platform operator |
|---|---|---|---|
| Generate with own style, own samples/profile/history | Own only | Own only | No app permission by default |
| Read another employee's sample/context/draft | No | No | No routine access; infrastructure access exceptional, controlled and audited |
| Invite/deactivate organization members | No | Yes, within org | Approved bootstrap/recovery |
| View usage | Own if exposed | Aggregate only | Operational metadata |
| Export/delete personal stored content | Own only | Own only | Approved assistance without unnecessary disclosure |
| Change production model/config/migrations | No | No | Approved CI/operator process |

Roles do not cross organization boundaries. Prevent deleting/demoting last active admin; changes auditable. Recheck authorization at write completion. Do not use client-side hiding as security.

## 3. Threat model

| Threat | Required mitigation / verification |
|---|---|
| Broken access control or IDOR | Composite owner keys, scope all queries, negative tests with two orgs and two employees in same org; random IDs are not authorization |
| Forged JWT / Access bypass | Verify signature/claims, reject invalid routes and tokens, test alternate hostname and preview |
| CSRF | Same-origin JSON API, validate Origin for state changes, no permissive CORS, reject cross-site form posts; use anti-CSRF token if cookie-based state changes require it |
| SQL injection | Prepared D1 statements, schema validation, allowlisted sort/filter fields |
| XSS / bidi spoofing | Escape plain text, avoid unsafe HTML, strict CSP compatible with app, isolate mixed-direction text, display suspicious control characters for review |
| Prompt injection | Treat samples/context/profile strings as untrusted data; no AI tools, no cross-owner retrieval, output validator, no privileged secrets in prompt |
| Confidential sample leakage | Redact and minimize examples, owner-approved retrieval, no copying sample facts, canary tests, no raw logs |
| Excessive requests / cost attacks | Body limits, per-user/org/global atomic counters, idempotency, cap provider calls/retries, edge WAF/rate rules as defense in depth |
| Secret leakage | Worker secrets, least-privilege CI API token, secret scanning, rotate on incident, never expose credentials in Vite client env |
| Stale profile or deletion race | Consent checks before inference, revocation invalidation, re-check before persistence, no background re-use of deleted text |
| Destructive migration / restoration | Staging rehearsal, recovery point, review, reconcile deletion records before access |
| Supply-chain compromise | Pinned lockfile, CI action pinning reviewed, dependency scan, reviewed updates and build provenance |

## 4. Data protection and consent
Collect only business-approved text authored by the employee or explicitly permitted. Tell users to remove confidential client information, identifiers, financial/medical details, passwords and tokens. No chat scraping, automatic SMS/WhatsApp sending, monitoring of employee private accounts, or admin access to writing content. A sample upload is purpose-limited; a feedback edit is not automatic sample consent. User can revoke and export their own stored records. No raw input, feedback pair or unsaved generated text persisted by the app. Disable app-wide shared response caching, and avoid browser persistent storage for context/drafts; clear on sign-out. History is opt-in with expiry.

Cloudflare Workers AI documentation states customer content is not used to train/improve models or services without explicit consent; model providers and applicable model licenses still require review. This does not eliminate all privacy risk. Verify current terms, subprocessors, storage/location and retention before real employee/client data is processed. Cloudflare regional processing/data residency capabilities depend on product/plan; no Saudi data residency or legal compliance is assumed. Obtain organizational privacy/legal approval, including Saudi PDPL or other applicable law where relevant; not a legal determination.

AI Gateway is optional; if enabled, explicitly disable request/response body logging and shared inference caching, test logging configuration, and limit access. Provider-side operational data may follow separate terms. D1 Time Travel/backups can retain deleted records until expiry; explain limitations. No production samples in testing or CI.

## 5. HTTP and secret hygiene
Use HTTPS only, HSTS where appropriate, `Cache-Control:no-store` for authenticated dynamic responses, `X-Content-Type-Options:nosniff`, restrictive frame-ancestors and Referrer-Policy. Define and test CSP against compiled Vite app; avoid blanket `unsafe-inline`. Serve static assets with normal versioned caching only; assets must contain no private content. Enforce JSON content type and size/timeout limits. Never include raw request bodies, JWTs, sample text, output or secrets in errors/logs. Structured logs: request ID, route template, duration, status, provider error category, non-identifying usage. Retention and access are limited.

## 6. Incident response
1. Assess incident and restrict affected access; disable generation or affected feature via controlled config if necessary.
2. Preserve minimal protected evidence, identify affected tenants, rotate compromised secrets and revoke sessions/memberships.
3. Investigate logs without exposing client content; fix with regression tests; communicate to owner and follow approved reporting obligations.
4. Restore only with reviewed migration/data recovery, deletion reconciliation and security smoke checks.
5. Write postmortem and preventive actions. Do not assert absence of leakage until evidence supports it.

## 7. Security release gates
JWT validation and bypass tests; cross-tenant and same-org cross-owner tests; admin privacy; CSRF/XSS/SQL injection cases; prompt injection and sample canaries; quota concurrency; no private text in logs, builds, caches or fixtures; dependency review; deletion/export tests; recovery drill; documented privacy approval. Any unresolved high/critical finding blocks launch. See [TESTING.md](TESTING.md), [DATABASE.md](DATABASE.md), [SOURCES.md](docs/SOURCES.md).
