# Requirements Specification

Version 0.1.0 | All requirements below are planned, not implemented.

Priority: P0 = required for MVP release; P1 = pilot improvement; P2 = future. Requirement IDs map to testing and roadmap.

## Functional requirements

| ID | Priority | Requirement and acceptance criteria |
|---|---|---|
| FR-01 | P0 | Verify Firebase Google ID tokens. Invalid, expired, revoked or wrong-project tokens fail. The Worker's account checks enforce suspension and personal workspace isolation. |
| FR-02 | P0 | User selects an organization they belong to; server derives actor from verified identity and never trusts a body user ID; own samples/profiles/drafts are private even from ordinary admins. |
| FR-03 | P0 | Add, list, revoke/delete text samples by language/mode. Require explicit own-authorship/permission confirmation and redaction notice. A revoked sample is excluded immediately from new inference. |
| FR-04 | P0 | Create proposed versioned style profile from selected active samples; support manually configured rules with zero samples; show uncertainty and source count. No inference without a selected approved profile or an explicit basic mode. |
| FR-05 | P0 | Validate and approve a proposed revision; atomically switch active revision with optimistic concurrency; reject stale edits (409). Only owner can activate or restore a profile. |
| FR-06 | P0 | Generate, translate or rewrite based on context, target language (`en`, `ar`), mode (`general`, `whatsapp`, `email`), profile and Arabic dialect if applicable. Preserve meaning and protected spans; do not invent facts, greetings, promises or deadlines. |
| FR-07 | P0 | Check case, punctuation, output length, language confidence and protected facts; retry once if fixable; otherwise show a warning and a non-ready draft or fail safely. Never present known critical fact errors as ready to copy. |
| FR-08 | P0 | Editable plain-text output with copy action; preserve whitespace, Unicode and line breaks. User reviews final text; there is no automatic send. |
| FR-09 | P0 | History is optional and defaults to off. Completed drafts save input and generated text together for 30 days when history is enabled. User may list/delete their own saved history. Metadata remains separate from text. |
| FR-10 | P0 | Explicit feedback submission takes original and edited text transiently, proposes bounded rule changes, and retains only sanitized rule proposal/feedback metadata by default. Apply nothing until user approval. |
| FR-11 | P0 | Admin can invite, deactivate and list members, and see aggregate usage; no sample text, context, private profiles or drafts in admin UI/API. Audit membership/policy changes. |
| FR-12 | P0 | Apply per-user, per-org and global generation quotas, request size limits and bounded retries. 429 includes retry guidance; failures have a user-safe message and request ID. |
| FR-13 | P0 | Users may export active profile and their own stored content and request deletion. Withdrawn samples stop retrieval; affected learned profiles require invalidation/review. Explain backup expiry. |
| FR-14 | P0 | Show model/provider errors, empty, loading, offline, no-profile, validation and permission states; do not falsely show success. |
| FR-15 | P0 | Emit redacted logs, usage metadata and operational alerts; run bounded daily cleanup with retry-safe operations. |
| FR-16 | P1 | More language/dialect profiles (Bangla, Urdu, Hindi) after separate evaluation; per-recipient category if users request it. |
| FR-17 | P1 | Larger approved sample retrieval using semantic search only if D1 filtering is inadequate; isolate tenant and owner, synchronize deletes and re-check active status. |
| FR-18 | P2 | Browser extension, approved imports, public SaaS signup, billing, or collaboration as separate projects with new privacy/abuse review. |

## Proposed input constraints

- Context and each feedback text: 1–4,000 Unicode code points, <= 24 KiB UTF-8; sample: 5–2,000 code points, <= 12 KiB; normalize line endings only, retain punctuation/spacing/case.
- Whole JSON request <= 128 KiB; no binary uploads in MVP. Active samples per language/mode <= 100 per member. Profile analysis selects <= 20 active approved samples (total capped to 12,000 code points), generation selects <= 6 (total <= 3,000 code points).
- Output maximum 2,000 code points (provider token cap chosen by experiment); allow shorter by user request. Never silently truncate important facts; return safe warning/validation failure instead.
- Explicit defaults: no history save, no feedback collection, no sharing; general mode only if selected or fallback disclosed. Settings are server-validated. Language-dependent rules may be `unknown` rather than invented.
- Target initial quotas: 30 generation attempts/user/hour and 300/org/hour, 10 profile analyses or feedback proposals/user/hour, adjustable by operator. Also cap daily account budget, count failed provider attempts and retries, and return 429 with retry guidance. Do not claim Cloudflare WAF or provider limits alone enforce product quotas.

## Non-functional requirements

| ID | Requirement | Release evidence |
|---|---|---|
| NFR-01 | Security: deny by default, least privilege, signed identity and resource ownership checks. | Negative auth/tenant tests. |
| NFR-02 | Privacy: consent, minimization, deletion and retention; no content in logs/cache. | Storage/telemetry inspection, deletion tests. |
| NFR-03 | Reliability: idempotent write endpoints, atomic D1 mutations, bounded retry and no duplicate costly generation on browser retries. | Concurrency and failure tests. |
| NFR-04 | Performance: proposed p95 <= 15s normal draft, < 800ms p95 ordinary CRUD in pilot geography (excluding login), budgets measured. | Load and pilot traces. |
| NFR-05 | Accessibility: WCAG 2.2 AA target, keyboard and screen reader support, RTL, contrast, zoom. | Automated and manual checks. |
| NFR-06 | Maintainability: strict TypeScript, modular interfaces, reproducible dependencies, no unrelated changes. | CI and review. |
| NFR-07 | Recovery: separate environments, migration tests and restore rehearsal; proposed RPO <= 24h, RTO <= 4h. | Runbook drill, measured result. |
| NFR-08 | AI quality: language/mode-specific held-out tests, fact preservation, style adherence and human approval. | Evaluation in TESTING.md. |
| NFR-09 | Observability: request IDs, latency, error class, model/profile version, token usage when available; no raw prompts. | Logs inspected. |
| NFR-10 | Compatibility: current desktop/mobile browsers, responsive layout and no client-side access to Cloudflare secrets. | E2E and build. |

## MVP release criteria
All P0 acceptance criteria and security gates pass; no unresolved critical/high security finding; model and privacy reviews complete; deployment/rollback/recovery practiced. All untested or failed items must remain marked pending. See [TESTING.md](TESTING.md).
