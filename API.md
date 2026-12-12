# HTTP API Specification

Version 0.1.0 | Public health and the Firebase account, generation, platform and optional team routes below run locally. Additional style-engine contracts remain proposed.

## Conventions
- Same-origin JSON at `/api/v1`. Private requests require a verified Google Firebase ID token and an active D1 account. Team routes also require an active membership. `GET /api/v1/health` returns minimal public health.
- Organization-scoped base: `/api/v1/orgs/{orgId}`. Never trust a user ID or role from body/query. Owner is derived from verified actor. Admin endpoints explicitly check role, never fetch private text.
- JSON envelope: success `{ "data": ..., "requestId": "uuid" }`; error `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {} }, "requestId": "uuid" }`. No stack/provider messages. `Cache-Control: no-store` for API data and errors. Mutations require same-origin checks and JSON content type. Validate schemas; reject unknown fields.
- Dates are ISO 8601 UTC strings. Cursor is opaque, validated and scoped to actor and filters. List `limit` 1–50 (default 20), response `{ items, nextCursor }`. No raw user data in cursor/logs.
- Expensive POSTs use `Idempotency-Key` (client UUID). Reuse only for identical request; pending duplicate -> 202 status, mismatched key -> 409; if original completed and text was not saved, return status/409 `RESULT_NOT_RETAINED` rather than re-infer. Use new key for an intentional new request. Reserve quotas on server and cap provider calls.

## Endpoints

Private endpoints use a Firebase Google ID token in Authorization: Bearer. Mutations require the exact application Origin. JSON bodies are capped at 16 KiB.

`POST /api/v1/generate` supports `Accept: application/x-ndjson`. The response sends draft previews followed by one final `{ "message": "...", "saved": false }` record or a terminal error. Requests that omit the streaming media type continue to receive the JSON envelope.

| Method and path | Behavior |
|---|---|
| `GET /api/v1/me` | Provisions the personal workspace and returns the actor, optional team memberships, profile, and expiry. |
| `GET /api/v1/me/export` | Exports the signed-in user's own data after recent Google reauthentication. |
| `DELETE /api/v1/me` | Removes personal data and deletes the Firebase account after Google reauthentication. |
| `GET /api/v1/me/history` | Lists up to 50 unexpired saved drafts in the personal workspace. Each item has id, text, input and createdAt. Older drafts have null input. Use `limit` and `before` (the last item's `createdAt:id`) for older entries. |
| `DELETE /api/v1/me/history` | Deletes one saved draft with `{ "id": "<draft UUID>" }` or clears all saved drafts with `{ "all": true }`. Returns the number deleted. |
| `POST /api/v1/generate` | Generates a draft after onboarding and quota reservation. Body fields are `requestId`, `context`, `language`, `dialect`, `channel`, `variant`, optional `save` and optional `provider` (`workers-ai` or `gemini`). Workers AI is the default. Completed drafts save automatically when history is enabled. An explicit `save: false` skips saving. |
| `GET /api/v1/platform/admin` | Admin and Super Admin only. Shows users, usage, configured AI status and audit metadata. |
| `PATCH /api/v1/platform/admin/users/{userId}` | Sets status and generation limits within the caller's platform permissions. |
| `PUT /api/v1/me/profile` | Updates the caller's profile and preferences, including up to 3,000 characters of multiline writing style notes. First onboarding may include one consented personal sample. |
| `PUT /api/v1/me/gemini-key` | Stores or replaces the caller's API key from `{ "apiKey": "..." }` after Google reauthentication. Returns availability only. |
| `DELETE /api/v1/me/gemini-key` | Removes the caller's stored Gemini key after Google reauthentication. |
| `GET /api/v1/orgs/{orgId}/admin/dashboard` | Admin or owner only. Supports `q`, `status`, and `page`. Returns account metadata, active invitations, audit events, and 30-day aggregate usage. |
| `POST /api/v1/orgs/{orgId}/admin/invitations` | Admins approve employee invitations. Owners can also approve admins. |
| `DELETE /api/v1/orgs/{orgId}/admin/invitations/{inviteId}` | Revokes an outstanding invitation within the caller's role scope. |
| `PATCH /api/v1/orgs/{orgId}/admin/members/{userId}` | Updates role or status, preserving the last active owner. |
| `PATCH /api/v1/orgs/{orgId}/admin/settings` | Owner-only organization name update. |

Suspended accounts receive `403 ACCOUNT_SUSPENDED`. Worker APIs expose signed-session expiry. Browser logout clears the Firebase SDK session.

The following style-engine contracts are proposed. Relative paths use the organization base.

| Method | Path | Purpose / access |
|---|---|---|
| GET | `/api/v1/me` | Actor, active memberships, capabilities; no other private text |
| DELETE | `/api/v1/me` | Delete the signed-in account after Google reauthentication. |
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
    "modelId": "@cf/google/gemma-4-26b-a4b-it",
    "promptVersion": "draft-v1",
    "saved": false
  },
  "requestId": "request-uuid"
}
```

`status=needs_review` includes warning codes and editable draft; `blocked` has `message:null` and no save/copy. UI must not label it complete. 202 only means reserved/in progress; do not promise background completion after request cancellation. With personal history enabled, a completed draft retains its input and output together for 30 days. If history is off or the request sets save to false, neither is saved. The optional historyInput field preserves the typed source when the client adds instructions to the generation context. `PUT /history/{generationId}` takes `{ "text":"...", "source":"user_edited" }` (or `generated` if eligible), is an explicit save and returns expiry. User-supplied saved text is untrusted and not automatically a learning sample.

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

This proposed feedback endpoint is superseded by the implemented Personalized learning API below. The original draft is submitted by the authenticated browser and treated as user-supplied evidence.

### Admin invitation

`POST /admin/invitations`: `{ "email": "employee@example.invalid", "role": "member", "expiresInHours": 48 }`. Validate configured allowed identity rules; invitation is membership authorization, not a login token. Optional team invitations remain separate from public Google sign-in. Admin role escalation and account deletion require extra confirmation and audit.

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

## Real-time draft streaming

The draft stream also sends a finalizing record before the terminal message. Draft variants include translate, tone and improve. A terminal error leaves any client preview incomplete.
## Personalized learning

Authenticated GET `/api/v1/me/learning` returns settings, counts, corrections and versions. Use `?view=profiles` for current language versions alone. POST with `action` supports `settings`, `analyze`, `edit`, `accept`, `reject`, `delete`, `restore` and `reset`. Analysis requires explicit consent and a caller-generated UUID. Acceptance and restore require the current revision.

## Platform usage endpoints

GET /api/v1/platform/admin supports UTC start/end, q, status, role, sort and offset. PATCH /api/v1/platform/admin/settings requires an active Super Admin, fresh auth and a matching settings revision. PATCH /api/v1/platform/admin/users/:id supports optionally changing role as Super Admin and an expected updated timestamp. GET /api/v1/me/usage returns personal generation counts and UTC reset.
