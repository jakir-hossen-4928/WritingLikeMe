# Database Design — Cloudflare D1

Version 0.1.0 | Proposed SQLite dialect; source of truth: [reference SQL](docs/schema/001_initial.sql). It is not an applied production migration.

## 1. Data model

```mermaid
erDiagram
  USERS ||--o{ MEMBERSHIPS : joins
  ORGANIZATIONS ||--o{ MEMBERSHIPS : contains
  ORGANIZATIONS ||--o{ INVITATIONS : invites
  MEMBERSHIPS ||--o{ WRITING_SAMPLES : owns
  MEMBERSHIPS ||--o{ PROFILE_HEADS : owns
  PROFILE_HEADS ||--o{ PROFILE_VERSIONS : versions
  PROFILE_VERSIONS ||--o{ PROFILE_SOURCE_SAMPLES : derived_from
  WRITING_SAMPLES ||--o{ PROFILE_SOURCE_SAMPLES : source
  MEMBERSHIPS ||--o{ OPERATIONS : requests
  OPERATIONS ||--o| SAVED_OUTPUTS : optional_history
  OPERATIONS ||--o| FEEDBACK_PROPOSALS : optional_learning
  ORGANIZATIONS ||--o{ AUDIT_EVENTS : records
```

## 2. Tables and relationships

| Table | Primary purpose / important fields |
|---|---|
| `users` | UUID, unique Firebase UID and namespaced issuer/subject, verified email, status. Not an authentication password store. |
| `organizations` | Organization ID, display name, status, policy limits, retention choices. |
| `memberships` | Composite `(org_id,user_id)`, role `member`/`admin`, status; actor must be active. |
| `invitations` | Organization, normalized verified email, role, creator, expiry, status; one pending per email/org. |
| `writing_samples` | Composite owner and sample ID, language, mode, text, consent timestamp, active/revoked state, timestamps. |
| `profile_heads` | One `(org_id,user_id,language,mode)` record with active version pointer and optimistic revision counter. |
| `profile_versions` | Immutable validated style rules, provenance source, base revision, schema version, state, timestamps. |
| `profile_source_samples` | Composite foreign keys from revisions to their own source samples. No cross-owner references. |
| `operations` | Owner-scoped idempotency, status and minimal AI metadata for generation, analysis and feedback; no raw input. |
| `saved_outputs` | Generated text, nullable input text, generation reference and expiry. Both texts are saved together for 30 days when message history is enabled. Older rows retain the generated text and a null input. |
| `feedback_proposals` | Proposed validated rule patch only, base profile/revision, status and expiry; no raw before/after text. |
| `quota_windows` | Atomic counters for user/org/global time buckets, operation family and expiry. |
| `audit_events` | Minimal administrative action metadata and actor reference; no private text. |
| `privacy_requests` | Minimal purge job status and deletion journal; no raw content; retain only for approved recovery window. |

All IDs are server-generated UUIDs (except verified issuer/subject and client idempotency keys). Timestamp values are UTC Unix milliseconds in storage, ISO 8601 UTC on the HTTP API. `language` values `en`/`ar`; `mode` `general`/`whatsapp`/`email` for MVP. Adding language/mode requires migration and evaluation. Store versioned JSON only for bounded rule documents and patches; validate in TypeScript at ingress/egress. No raw prompt or private sample text in audit payloads.

## 3. Tenant and owner isolation
D1 does not enforce application-specific row ownership automatically. All user-owned queries must contain authenticated org/user scope. Parameter binding prevents SQL injection, not unauthorized access; use both. Composite foreign keys prevent references across tenants or owners. Never use an ID from a client without also verifying owner. Admin queries select counts and member metadata only; no broad content joins. Membership is checked on every operation, including jobs and history export. A revoked account cannot use an unexpired Firebase ID token to bypass D1 checks.

Example:

```sql
SELECT id, language, mode, text, approved_at
FROM writing_samples
WHERE org_id = ? AND user_id = ? AND language = ?
  AND mode IN (?, 'general') AND status = 'active'
ORDER BY CASE WHEN mode = ? THEN 0 ELSE 1 END, approved_at DESC, id
LIMIT 6;
```

Enforce combined text budget in the application. Use indexed keyset pagination (`created_at,id`) for histories and lists. Avoid unbounded scans. Query plans and D1 rows-read metrics are part of performance validation.

## 4. Writes and concurrency
- `profile_heads.revision` is an optimistic concurrency token. Approving/restoring requires matching the expected revision and owner; only a valid non-invalidated version for that head can be selected. Use a conditional update, inspect affected rows, and return 409 on conflicts. Update related metadata transactionally; do not assume zero affected rows means batch failure. Test stale/concurrent and revoke races.
- Store approved rules immutably; revisions may be invalidated/rejected but rules never edited in place. A manual replacement is a new revision. Maintain provenance for every sample-derived profile.
- Use `DB.batch()` for related atomic SQL statements. Design conditional statements so no side effect occurs if guard fails; enforce a constraint when an entire guarded transaction must abort. No network inference inside a DB transaction.
- Insert operation reservation under unique `(org_id,user_id,idempotency_key)` with request HMAC (server secret; no raw prompt). For identical request and in-flight reservation, report pending; mismatched key usage -> 409. Apply quota reservation in the same guarded atomic operation; reserve enough provider-call budget for maximum allowed retries, release unused reservations only after confirmed settlement. Concurrent tests must prove no excess quota and no repeated calls. D1 failure -> fail closed. Stale pending becomes abandoned, never auto-retry an ambiguous provider call. Keep operation tombstones within documented retention to prevent replay. 
- Optional output save is associated with successful `ready` or `needs_review` operation; do not persist blocked text. Check active membership again before final writes. User may explicitly save an edited draft with a successful generation ID; do not assume edited text was model output.

## 5. Proposed retention and deletion

| Record | Default policy (owner approval required) |
|---|---|
| Samples | Until user revokes/deletes or account is purged; regularly prompt review |
| Profile versions | Active until replaced; inactive versions up to 90 days, unless invalidated earlier |
| Generation input | Never stored by application |
| Generated output | Not stored by default; opted-in history 30 days |
| Raw feedback pair | Transient request only; not stored |
| Feedback proposals | 30 days or delete on resolution after required metadata |
| Operation/usage metadata | 90 days, then delete or aggregate non-identifying counts |
| Quota counters | Expire after time bucket + grace period (48h proposed) |
| Admin audit metadata | 90 days or approved legal/operational period |

Revocation: invalidate revisions referencing a sample, clear affected active pointers and remove the sample text immediately in one guarded write sequence. A revoked sample row may remain temporarily as a non-content tombstone; purge derived rules and feedback where they retain learned content, remove provenance links, then purge row. Any already-started model call cannot be recalled; suppress saving/reuse if revocation races inference. Exports include only owner-authorized current stored data. Account/organization deletion is a controlled job: atomically disable applicable access and create a `privacy_requests` row; delete histories, feedback, operation rows, provenance, profile pointers and versions, samples, then memberships and other eligible metadata; preserve only legally required non-content records. Avoid cascading removal of unrelated members. Backup recovery must replay deletion tombstones or reconcile against an independently protected deletion journal before reopening access; document expiry and residual provider logs/backups. If no such reconciliation process exists, do not restore directly into live service.

Daily Cron cleanup uses small bounded batches and retry-safe predicates; track counts/errors only. Retention is not a promise of physical immediate erasure from backups. Review current D1 Time Travel retention and data location terms.

## 6. Migration and QA

[Migration 0002](migrations/0002_employee_accounts.sql) extends `users`, `memberships`, `organizations`, and `invitations`. The stored role stays compatible with migration 0001. `is_owner=1` on an admin row represents an owner. `user_preferences` stores employee profile, language, and privacy choices. `account_write_limits` stores hashed identity counters. The existing `audit_events` table records account actions and IDs. Onboarding can insert one consented sample into the original owner-scoped writing table.
The first executable migration is [0001_initial.sql](migrations/0001_initial.sql). D1 enforces foreign keys by default. The migration also requires the profile language and mode when an operation references a profile version. `npm run test:integration` exercises fresh apply, repeat apply and selected constraints in an isolated local D1 runtime. Staging still requires migration, recovery, ownership and query-plan validation. Never edit an applied migration. Prefer expand, backfill, switch, then contract. Take a verified recovery point, dry run, and approve destructive changes. Worker rollback does not restore database state. See [DEPLOYMENT.md](DEPLOYMENT.md).


### Public Google accounts

Migration `0003_public_google_accounts.sql` adds Firebase identity metadata, platform role, daily limits, deleted-account state, platform audit events and the personal workspace relation. It leaves existing account and membership rows intact. Public provisioning uses a unique UID and one D1 transaction. Email changes update the Firebase-linked row without attaching any existing account.

Personal records use the existing scoped tables under a dedicated workspace ID. Enabled history saves completed generated drafts for 30-day retrieval. Raw input remains transient. Account deletion clears personal records in a D1 batch and anonymizes the inactive account while preserving referential integrity. Recovery must account for deletion records before restoring a snapshot.

Migration `0004_personal_gemini_keys.sql` stores one encrypted Gemini credential per user with a random AES-GCM nonce. The Worker secret is separate from D1. The user ID authenticates the encrypted value. The key is excluded from exports and admin queries. Account deletion removes the stored credential.
## Personalized learning

Migration 0005 adds retention to user preferences and creates owner/workspace-scoped correction, revision, and quota tables. Acceptance writes a revision and updates the correction in one guarded batch. Expired evidence is pruned on Learning Center access and omitted from exports. Deleting evidence preserves approved preferences. Reset removes both.

## Platform settings and AI invocation ledger

Migration 0007 adds a revisioned platform settings row, an indexed invocation ledger and request IDs for platform audit. Invocation records contain metadata only. Account deletion removes the user link while preserving application accounting totals.
