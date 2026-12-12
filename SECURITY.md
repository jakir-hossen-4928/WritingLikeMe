# Security, Privacy and Trust

Version 0.1.0 | Proposed controls and release requirements, not a completed audit.

## Reporting a vulnerability

Use GitHub’s [private vulnerability reporting form](https://github.com/jakir-hossen-4928/WritingLikeMe/security/advisories/new) when it is available. Include the affected revision, impact, and steps to reproduce with synthetic data. If private reporting is unavailable, ask for a private contact channel through a GitHub issue and omit vulnerability details. Keep credentials and real user content out of reports.

## 1. Trust boundaries and identities

The Worker verifies Firebase ID tokens using RS256 and Google's rotating Secure Token JWKS. It pins the project issuer and audience, verifies timestamps and UID, and requires a verified email and the Google provider. Firebase account lookup checks the current account, email and token revocation boundary on private requests. Verification failures deny access. The Worker also pins the hosted origin and independently checks the D1 account status.

SSR serves a public shell. The browser initializes Firebase Auth after hydration and sends an ID token in the Authorization header to same-origin private APIs. Firebase refreshes ID tokens. Logout clears the current browser session. D1 stores the Firebase UID and account metadata. Management credentials and Firebase ID, access and refresh tokens stay out of D1, responses and logs.

The browser preserves mounted private UI during recoverable validation failures. The Worker still verifies every protected request. A rejected ID token can trigger one shared renewal and one retry for a read. The client never automatically replays a mutation or generation. Confirmed invalid credentials, suspension, logout or an identity change abort that identity's protected browser requests and discard private in-memory state. Unsent drafts are kept in memory, outside browser storage.

## 2. Roles and ownership

| Action | User | Admin | Super Admin |
|---|---|---|---|
| Read own writing or export own stored data | Yes | Yes | Yes |
| Read another user's private writing | Denied | Denied | Denied |
| View platform users, aggregate usage or audit metadata | Denied | Yes | Yes |
| Change status or quota | Denied | Users | Users and admins |
| Grant platform roles | Approved D1 operator process | Approved D1 operator process | Approved D1 operator process |

Optional team roles are scoped to active memberships and independently authorized. Each public account receives a unique personal workspace. The Firebase UID, rather than an email lookup, binds an account to its owner. Account deletion checks recent Google authentication, removes private records and keeps a deactivated tombstone to block stale sessions. If the Firebase deletion call fails, the account stays closed and the user can retry after reauthentication.

## 3. Threat model

| Threat | Required mitigation / verification |
|---|---|
| Broken access control or IDOR | Composite owner keys, scope all queries, negative tests with two orgs and two users in the same workspace; random IDs are not authorization |
| Forged Firebase ID token | Verify signature/claims, reject invalid routes and tokens, test alternate hostname and preview |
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
Collect only business-approved text authored by the employee or explicitly permitted. Tell users to remove confidential client information, identifiers, financial/medical details, passwords and tokens. No chat scraping, automatic SMS/WhatsApp sending, monitoring of employee private accounts, or admin access to writing content. A sample upload is purpose-limited. User can revoke and export their own stored records. Draft inputs are transient unless saved with a completed draft in opt-in history. Explicitly submitted learning correction pairs have the separate retention described below. Shared response caching is disabled and the browser clears draft state on sign-out. History defaults to off. Opting in automatically saves the input and completed output together with a 30-day retrieval window. Generation reserves quota before inference. The default is 15 per user and the application limit is 500 per UTC day.

Cloudflare Workers AI documentation states customer content is not used to train/improve models or services without explicit consent; model providers and applicable model licenses still require review. This does not eliminate all privacy risk. Verify current terms, subprocessors, storage/location and retention before real employee/client data is processed. Cloudflare regional processing/data residency capabilities depend on product/plan; no Saudi data residency or legal compliance is assumed. Obtain organizational privacy/legal approval, including Saudi PDPL or other applicable law where relevant; not a legal determination.

AI Gateway is optional; if enabled, explicitly disable request/response body logging and shared inference caching, test logging configuration, and limit access. Provider-side operational data may follow separate terms. D1 Time Travel/backups can retain deleted records until expiry; explain limitations. No production samples in testing or CI.

## 5. HTTP and secret hygiene

Account writes require the exact same origin, deny cross-site browser fetch metadata, validate JSON and body size, and apply a 30-request-per-minute limit per identity for account writes, provisioning, and export. The app uses no-store responses, disables framing, and escapes user text via React. No OTP, JWT, private sample, or Cloudflare management credential is stored in audit events or returned with admin metadata.
Use HTTPS only, HSTS where appropriate, `Cache-Control:no-store` for authenticated dynamic responses, `X-Content-Type-Options:nosniff`, restrictive frame-ancestors and Referrer-Policy. Define and test CSP against compiled Vite app; avoid blanket `unsafe-inline`. Serve static assets with normal versioned caching only; assets must contain no private content. Enforce JSON content type and size/timeout limits. Never include raw request bodies, JWTs, sample text, output or secrets in errors/logs. Structured logs: request ID, route template, duration, status, provider error category, non-identifying usage. Retention and access are limited.

## 6. Incident response
1. Assess incident and restrict affected access; disable generation or affected feature via controlled config if necessary.
2. Preserve minimal protected evidence, identify affected tenants, rotate compromised secrets and revoke sessions/memberships.
3. Investigate logs without exposing client content; fix with regression tests; communicate to owner and follow approved reporting obligations.
4. Restore only with reviewed migration/data recovery, deletion reconciliation and security smoke checks.
5. Write postmortem and preventive actions. Do not assert absence of leakage until evidence supports it.

## 7. Security release gates
JWT validation and bypass tests; cross-tenant and same-org cross-owner tests; admin privacy; CSRF/XSS/SQL injection cases; prompt injection and sample canaries; quota concurrency; no private text in logs, builds, caches or fixtures; dependency review; deletion/export tests; recovery drill; documented privacy approval. Any unresolved high/critical finding blocks launch. See [TESTING.md](TESTING.md), [DATABASE.md](DATABASE.md), [SOURCES.md](docs/SOURCES.md).

## Real-time draft streaming

Draft streams have private no-store headers. Provider reasoning is filtered before display. Cancelled and failed streams do not save partial text to D1. Usage metrics contain token counts and timestamps only.
## Personalized learning

Explicitly submitted corrections are retained separately from chat history for 7, 30 or 90 days. They are scoped to the submitting member and included in personal export until expiry. Only fixed, reviewed rule identifiers are promoted to generation. Pairs are treated as untrusted Workers AI input and are never included in the generation prompt.

## Privileged platform changes

Role and settings checks use verified Firebase identity and active D1 roles. Sensitive writes require same-origin requests and fresh Google authentication. D1 checks current authority and prevents self-mutation and removal of the last Super Admin. Usage telemetry excludes private text and provider credentials.
