# System Architecture

Version 0.1.0 | Proposed | See [ADRs](docs/adr/README.md).

## 1. Cloudflare-native design

```mermaid
flowchart TD
  B[Employee browser] --> A[Cloudflare Access + edge protections]
  A --> W[Cloudflare Workers]
  W --> S[Workers Static Assets: React SPA]
  W --> M[Identity and membership middleware]
  M --> F[Application feature services]
  F --> D[(Cloudflare D1)]
  F --> P[Style analysis and prompt builder]
  P --> I[Workers AI]
  I --> V[Output validator]
  V --> F
  C[Cron Triggers] --> W
  W --> L[Redacted Workers Logs]
```

One same-origin app and API; browser never talks directly to D1 or Workers AI. No separate long-running server. All core Cloudflare services use runtime bindings. The UI and API are code modules, not separate microservices. A modular monolith is preferable for the small internal MVP.

## 2. Technology choices and bindings

| Layer | Choice | Binding/config name |
|---|---|---|
| Frontend | React + TypeScript + Vite; plain-text RTL-capable editor | `ASSETS` |
| Runtime/API | Workers with typed router (native routing or a lightweight router selected in Phase 0) | Worker fetch handler |
| Database | D1 (SQLite dialect), prepared queries and migrations | `DB` |
| AI | Workers AI, `env.AI.run()` adapter; Qwen3 candidate `@cf/qwen/qwen3-30b-a3b-fp8` subject to model eval and license/availability check | `AI`, `AI_MODEL` |
| Identity | Cloudflare Access for internal users, JWT verification and D1 membership | `ACCESS_ISSUER`, `ACCESS_AUD`, `APP_ORIGIN` |
| Operations | Workers Logs, Cron Triggers, Cloudflare WAF/edge controls where available | scheduled handler |
| Sensitive server config | Worker secrets if required; CI token kept in CI secret store, never browser | e.g. `IDEMPOTENCY_HMAC_KEY` if used |

React/Vite chosen because a private tool does not require SSR/SEO. A future public landing page or framework change is a separate ADR. Cloudflare Access authenticates employees, not a complete application authorization or public SaaS identity solution. No Firebase, Supabase or OpenAI API required. Infrastructure product availability and limits must be rechecked during setup.

## 3. Optional services: do not provision in MVP
- R2: consented bulk file import/export, private buckets and short-lived authorized downloads; text samples live in D1 for now.
- Queues / Workflows: async analysis/import only if synchronous bounded workloads are inadequate; messages carry IDs, not raw customer text, and consumers re-check owner and consent; idempotent jobs/dead-letter policy.
- Vectorize + Workers AI embeddings: semantic retrieval if measured D1 filtering becomes insufficient; separate index metadata and mandatory application authorization before model input; deletion reconciliation.
- AI Gateway: optional redacted operational analytics; disable body logs and shared response caching, verify settings before sensitive traffic.
- Turnstile: unnecessary for Access-protected MVP; reassess for public registration. KV: not source of truth for membership or quotas due to consistency tradeoffs. Durable Objects: only if quota coordination/load warrants it.

## 4. Target repository (to be implemented)

```text
WritingLikeMe/
  AGENTS.md / README.md / ... specifications
  docs/adr/ / docs/schema/
  src/
    client/                 # React SPA, routes and feature UI
      app/                   # router, auth bootstrap, error boundaries
      features/              # writer, samples, profiles, history, admin
      components/            # accessible shared UI and design tokens
      i18n/                  # UI strings and locale/RTL helpers
    worker/
      index.ts               # fetch/scheduled entry, route registration
      middleware/            # JWT, membership, validation, quotas, errors
      features/
        identity/            # users, memberships, invite acceptance
        samples/             # ownership, consent, active sample queries
        profiles/            # revisions, validation and activation
        generation/          # orchestration and idempotency
        feedback/            # proposals, approval flow
        history/             # optional saving, deletion, exports
        admin/               # roles, invitations, usage aggregates
      ai/                    # provider adapter, prompt builder, evaluation
      db/                    # repositories, bound SQL and row mapping
      observability/         # safe telemetry
    shared/                  # types, Zod or equivalent runtime schemas
  migrations/               # immutable reviewed D1 migrations
  tests/                     # unit, integration, security, e2e, AI eval
  scripts/                   # bootstrap, fixtures, checks
  .github/workflows/         # CI, staging, gated production release
  cloudflare.config.ts       # generated/validated cf typed configuration
  package.json / lockfile / tsconfig.json / vite.config.ts
```

Dependency direction: UI -> HTTP contracts; router -> feature service -> repository/provider interfaces; D1 and AI adapters implement interfaces. Shared schemas contain no server secrets. No direct database or AI calls in UI components. Keep core rule checking pure/testable.

## 5. Request lifecycle
1. Access-protected hostname; reject alternate public Worker routes and validate Access JWT at API (signature, issuer, audience, expiration and nbf). Do not trust a header merely because it exists. Static assets carry no private data. `/api/*` is Worker-first; unknown API routes return JSON 404, never SPA HTML.
2. Resolve identity by issuer + subject; only provision membership from an approved, matched invitation. Check active membership on every data access. Scope repositories to `(org_id, user_id)`; admin uses explicit metadata-only queries.
3. Validate body, origin/CSRF, permissions and size; atomically reserve quota and unique idempotency key for expensive operations. Return existing status for duplicate keys, never repeat an in-flight call.
4. Load active profile and eligible sample text, prioritized by target language and mode, using only owner-approved content. If no match use same-language general profile or explicit basic mode; no borrowing from coworkers.
5. Compose instructions, trusted product rules and untrusted context/sample delimiters. Call Cloudflare-hosted model with bounded output. Parse text only; never grant tools or send messages.
6. Validate facts and style, repair once if safe. If critical checks fail, do not mark ready; return actionable warning/failure.
7. Persist minimal metadata (profile/model/prompt version and usage), optionally save output if explicitly requested; no raw context persisted. Deliver only user's draft.

## 6. Consistency and failures
D1 is authoritative. Use bound prepared statements and transactional batches for multiple dependent writes; use conditional updates/version checks and verify affected rows. Do not hold a database transaction across inference calls. Reserve attempt before external processing; settle status after response. An ambiguous timeout must not automatically trigger a second costly inference. Use client-generated idempotency keys; completed no-history responses cannot replay text (return 409/explicit retry). If analysis or AI fails, keep existing active profile unchanged. Cron marks stale pending operations abandoned and removes expired data in bounded batches. Never store sensitive response in shared edge cache.

## 7. Environment isolation
Local uses generated local config, synthetic identities/fixtures and mock AI; integration/staging use separate D1, Access application/AUD and Worker service; production has separately approved resources. No production samples in non-production. Disable public alternate hostnames and previews if they can bypass protection; always validate auth on data routes.

## 8. Scaling decisions
Start with one D1 database per environment, tenant keys and indexed queries. Track DB growth, rows read, latency, inference cost and quotas. Evaluate D1 limits and shard by organization or redesign coordination only on measured need. Do not introduce optional services solely to make the architecture look larger. See [DEPLOYMENT.md](DEPLOYMENT.md) and [SOURCES.md](docs/SOURCES.md).
