# HTTP API Specification

Version 0.1.0 | Proposed contract, not a running service.

## Conventions
- Same-origin `/api/v1`, JSON UTF-8 (except explicitly streamed/downloaded exports in future). No public AI endpoint. All routes require verified Access identity; organization routes also require active membership. Auth redirects are handled by Access in browser; Worker returns a JSON error when a request reaches it without valid identity. `/api/v1/health` exposes minimal health only and is protected.
- Organization-scoped base: `/api/v1/orgs/{orgId}`. Never trust a user ID or role from body/query. Owner is derived from verified actor. Admin endpoints explicitly check role, never fetch private text.
- JSON envelope: success `{ "data": ..., "requestId": "uuid" }`; error `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {} }, "requestId": "uuid" }`. No stack/provider messages. `Cache-Control: no-store` for API data and errors. Mutations require same-origin checks and JSON content type. Validate schemas; reject unknown fields.
- Dates are ISO 8601 UTC strings. Cursor is opaque, validated and scoped to actor and filters. List `limit` 1–50 (default 20), response `{ items, nextCursor }`. No raw user data in cursor/logs.
- Expensive POSTs use `Idempotency-Key` (client UUID). Reuse only for identical request; pending duplicate -> 202 status, mismatched key -> 409; if original completed and text was not saved, return status/409 `RESULT_NOT_RETAINED` rather than re-infer. Use new key for an intentional new request. Reserve quotas on server and cap provider calls.

## Endpoints

Paths below are relative to organization base unless absolute.

| Method | Path | Purpose / access |
|---|---|---|
| GET | `/api/v1/me` | Actor, active memberships, capabilities; no other private text |
| POST | `/api/v1/invitations/accept` | Accept valid pending invite for verified identity; idempotent |
| GET | `/api/v1/health` | Minimal status, no dependency secrets |
| GET | `/samples?language=en&mode=whatsapp` | Own samples only |
| POST | `/samples` | Add redacted, approved text sample |
| DELETE | `/samples/{sampleId}` | Revoke immediately, clear text, invalidate dependent profiles |
| GET | `/profiles` | Own heads and revision metadata |
| GET | `/profiles/{language}/{mode}/versions` | Own revisions, validated rules, provenance count |
| POST | `/profiles/{language}/{mode}/analyze` | Propose revision from active sample IDs (idempotent AI operation) |
| POST | `/profiles/{language}/{mode}/versions` | Propose validated manual revision, or from approved feedback patch |
| POST | `/profiles/{language}/{mode}/activate` | Approve/restore revision with expected head revision |
| POST | `/generate` | Generate/translate/rewrite draft (idempotent AI operation) |
| GET | `/operations/{operationId}` | Own operation status; no text unless explicitly retained |
| GET | `/history` | Own unexpired saved messages |
| PUT | `/history/{generationId}` | Explicitly save/update own eligible generated or edited text |
| DELETE | `/history/{generationId}` | Delete saved output; minimal usage record may remain |
| POST | `/feedback` | Transient compare original and edited text; propose patch (idempotent AI operation) |
| GET | `/feedback` | Own active proposals |
| POST | `/feedback/{proposalId}/reject` | Discard own proposal; acceptance uses version + activation flow |
| GET | `/privacy/export` | Bounded export of own stored profile/sample/history/proposals; re-auth for sensitive action |
| POST | `/privacy/delete` | Request confirmed account/org membership data purge; return 202; immediately disable applicable access and enqueue a durable D1 purge job |
| GET | `/admin/members` | Admin: member metadata only |
| POST | `/admin/invitations` | Admin: create approved invite with role and expiry |
| DELETE | `/admin/invitations/{id}` | Admin: revoke pending invitation |
| PATCH | `/admin/members/{userId}` | Admin: role/status change with last-active-admin protection |
| GET | `/admin/usage?from=...&to=...` | Admin: bounded aggregate counts, no messages |

No API for automatic sending. Admin cannot read other owners' `/samples`, `/profiles`, `/history`, `/feedback`, `/privacy/export`. Unauthorized resource lookups return 404 to reduce enumeration; unauthorized feature access returns 403.

## Request examples

### Add sample

`POST /api/v1/orgs/{orgId}/samples` -> 201

```json
{
  "language": "en",
  "mode": "whatsapp",
  "text": "okay please check the report and tell me what we need to update",
  "consent": true
}
```

Require true consent, authenticated owner, size limits and active sample quota. Response includes server ID and approvedAt. Revocation is idempotent: 204 after ownership check and invalidation, not a soft delete that leaves text reusable.

### Analyze profile

`POST /profiles/en/whatsapp/analyze` with `Idempotency-Key`:

```json
{"sampleIds":["sample-uuid-1","sample-uuid-2","sample-uuid-3"],"expectedRevision":0}
```

Response 201 (proposal), e.g. `data: { operationId, versionId, baseRevision, rules, evidenceCount, confidence, warnings }`. Only actual selected approved samples are analyzed. Manual profiles use `POST /profiles/en/whatsapp/versions` with `expectedRevision` and strict `profile` object (see [example](examples/style-profile.json)); optionally provide a `feedbackProposalId` instead of manual rules to create a revision from an accepted patch. The server determines origin and validates allowable fields. Creating a proposal does not change the active head.

### Activate revision

`POST /profiles/en/whatsapp/activate`

```json
{"versionId":"version-uuid","expectedRevision":0}
```

Return 200 with `activeVersionId` and incremented `revision`; stale revision -> 409. Reject revoked/ineligible revisions. If this revision was generated from a feedback proposal, mark the proposal accepted in the same guarded write. Restore creates a new version using eligible prior rules and original provenance, not an untracked overwrite.

### Generate message

`POST /generate` with `Idempotency-Key: <uuid>`

```json
{
  "task": "draft",
  "context": "Ask the client to review the report and tell us which pages need changes",
  "targetLanguage": "ar",
  "mode": "whatsapp",
  "dialect": "saudi_conversational",
  "styleMode": "personal",
  "saveOutput": false
}
```

Allowed tasks `draft`, `translate`, `rewrite`; style mode `personal` or `basic`; dialect `saudi_conversational`, `msa` or null (null required for English). Resolve approved exact profile, then general same-language fallback; return `PROFILE_REQUIRED` if neither exists and personal requested. In basic mode, no personal examples or profile required; label as basic. Any per-request override must be strictly schema-validated, not arbitrary system text; defer if unavailable. Proposed example response (not actual model result):

```json
{
  "data": {
    "operationId": "operation-uuid",
    "status": "ready",
    "message": "راجعوا التقرير وقولوا لنا وين المشاكل وايش التعديلات المطلوبة",
    "warnings": [],
    "profile": {"versionId": "version-uuid", "mode": "whatsapp", "sampleCount": 3, "fallback": false},
    "modelId": "@cf/qwen/qwen3-30b-a3b-fp8",
    "promptVersion": "draft-v1",
    "saved": false
  },
  "requestId": "request-uuid"
}
```

`status=needs_review` includes warning codes and editable draft; `blocked` has `message:null` and no save/copy. UI must not label it complete. 202 only means reserved/in progress; do not promise background completion after request cancellation. No raw input is persisted; if browser loses a no-history output it cannot be retrieved. `PUT /history/{generationId}` takes `{ "text":"...", "source":"user_edited" }` (or `generated` if eligible), is an explicit save and returns expiry. User-supplied saved text is untrusted and not automatically a learning sample.

### Feedback

`POST /feedback` with idempotency key:

```json
{
  "generationId": "operation-uuid",
  "originalText": "Please check the report, and tell us what needs to change.",
  "editedText": "please check the report and tell us what we need to update",
  "expectedRevision": 1,
  "consent": true
}
```

Verify owner, associated successful personal profile and active revision (no learning from basic mode until a profile exists). Original text is user-supplied when not retained; do not treat it as authenticated model evidence. Compare transiently; store only allowlisted style patch, short sanitized rationale and references. Return 201 proposal; create revision via `/versions` with proposal ID, then activate after user review. User can decline or submit edited text separately as a sample.

### Admin invitation

`POST /admin/invitations`: `{ "email": "employee@example.invalid", "role": "member", "expiresInHours": 48 }`. Validate configured allowed identity rules; invitation is membership authorization, not a login token. User signs in via Access and matches verified email to accept. Expire/revoke pending invites, no public signup. Admin role escalation and account deletion require extra confirmation and audit.

## Status and error codes

| HTTP | Codes / behavior |
|---|---|
| 400 | `VALIDATION_ERROR`, `PROFILE_REQUIRED`, `UNSUPPORTED_LANGUAGE` |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN` |
| 403 | `MEMBERSHIP_INACTIVE`, `FORBIDDEN`, `ORIGIN_DENIED` |
| 404 | `NOT_FOUND` (including resources outside owner scope) |
| 409 | `REVISION_CONFLICT`, `IDEMPOTENCY_CONFLICT`, `RESULT_NOT_RETAINED`, `LAST_ADMIN` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 422 | `INSUFFICIENT_SAMPLES`, `PROFILE_INVALIDATED`, `UNSAFE_OUTPUT` |
| 429 | `QUOTA_EXCEEDED`, include Retry-After |
| 502/503/504 | `AI_UNAVAILABLE`, `SERVICE_UNAVAILABLE`, `AI_TIMEOUT` |

Return 200 for success, 201 for new records, 202 pending/accepted, 204 for successful deletion (no body). Enforce bounded timeouts and redact error details. Add OpenAPI spec from runtime schemas during implementation, and contract tests to detect drift. See [DATABASE.md](DATABASE.md) and [SECURITY.md](SECURITY.md).
