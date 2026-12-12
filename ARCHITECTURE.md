# System Architecture

Version 0.1.0 | Proposed | See [ADRs](docs/adr/README.md).

## 1. Cloudflare-native design

```mermaid
flowchart TD
  B[Browser with Firebase Google sign-in] --> A[Cloudflare edge protections]
  A --> W[Cloudflare Workers]
  W --> S[TanStack Start SSR + Workers Static Assets]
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
| Frontend | TanStack Start, TanStack Router, React, strict TypeScript, Vite, Tailwind, shadcn/ui components and Lucide | Server-rendered UI and Workers Static Assets |
| Runtime/API | TanStack Start SSR and versioned API dispatch, using the Cloudflare Vite plugin | Worker fetch handler |
| Database | D1 (SQLite dialect), prepared queries and migrations | `DB` |
| AI | Workers AI, `env.AI.run()` adapter; Gemma 4 `@cf/google/gemma-4-26b-a4b-it` subject to model eval and license/availability check | `AI`, `AI_MODEL` |
| Identity | Firebase Google identity, bearer token verification and D1 authorization | `VITE_FIREBASE_*`, `APP_ORIGIN` |
| Operations | Workers Logs, Cron Triggers, Cloudflare WAF/edge controls where available | scheduled handler |
| Sensitive server config | Worker secrets if required; CI token kept in CI secret store, never browser | e.g. `IDEMPOTENCY_HMAC_KEY` if used |

TanStack Start provides SSR and type-safe file routes on the same Worker. See [ADR 0008](docs/adr/0008-tanstack-start-on-workers.md). TanStack Query is reserved for screens that fetch and mutate server state. Firebase supplies Google identity. D1 enforces account status and permissions. Infrastructure product availability and limits must be rechecked during setup.

## 3. Optional services: do not provision in MVP
- R2: consented bulk file import/export, private buckets and short-lived authorized downloads; text samples live in D1 for now.
- Queues / Workflows: async analysis/import only if synchronous bounded workloads are inadequate; messages carry IDs, not raw customer text, and consumers re-check owner and consent; idempotent jobs/dead-letter policy.
- Vectorize + Workers AI embeddings: semantic retrieval if measured D1 filtering becomes insufficient; separate index metadata and mandatory application authorization before model input; deletion reconciliation.
- AI Gateway: optional redacted operational analytics; disable body logs and shared response caching, verify settings before sensitive traffic.
- Turnstile: reassess in staging if signup or generation shows abuse. KV: not source of truth for membership or quotas due to consistency tradeoffs. Durable Objects: only if quota coordination/load warrants it.

## 4. Target repository (to be implemented)

```text
WritingLikeMe/
  AGENTS.md / README.md / ... specifications
  docs/adr/ / docs/schema/
  src/
    server.ts               # Worker entry and API/SSR dispatch
    router.tsx              # TanStack Router factory
    routes/                 # generated route tree inputs and document shell
    client/                 # React shell and feature UI
      features/              # writer, samples, profiles, history, admin
      components/            # accessible shared UI and design tokens
      i18n/                  # UI strings and locale/RTL helpers
    worker/
      index.ts               # versioned API handler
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

Hosted requests must match the configured HTTPS origin. SSR emits a public shell. The Worker independently verifies bearer tokens on private API requests. See [ADR 0010](docs/adr/0010-firebase-google-public-auth.md).
1. Pinned public hostname; reject alternate public Worker routes and verify Firebase ID tokens and current Firebase identity on private requests. Static assets carry no private data. API paths are Worker-first and unknown API paths return JSON 404. Unknown application routes return HTML 404.
2. Resolve Firebase UID and provision one personal workspace. Optional team authorization requires membership. Check active membership on every data access. Scope repositories to `(org_id, user_id)`; admin uses explicit metadata-only queries.
3. Validate body, origin/CSRF, permissions and size; atomically reserve quota and unique idempotency key for expensive operations. Return existing status for duplicate keys, never repeat an in-flight call.
4. Load active profile and eligible sample text, prioritized by target language and mode, using only owner-approved content. If no match use same-language general profile or explicit basic mode; no borrowing from coworkers.
5. Compose instructions, trusted product rules and untrusted context/sample delimiters. Call Cloudflare-hosted model with bounded output. Parse text only; never grant tools or send messages.
6. Validate facts and style, repair once if safe. If critical checks fail, do not mark ready; return actionable warning/failure.
7. Persist minimal metadata (profile/model/prompt version and usage), save input and output together under the existing opt-in history policy, with the same 30-day retention and ownership checks. Deliver only user's draft.

## 6. Consistency and failures
D1 is authoritative. Use bound prepared statements and transactional batches for multiple dependent writes; use conditional updates/version checks and verify affected rows. Do not hold a database transaction across inference calls. Reserve attempt before external processing; settle status after response. An ambiguous timeout must not automatically trigger a second costly inference. Use client-generated idempotency keys; completed no-history responses cannot replay text (return 409/explicit retry). If analysis or AI fails, keep existing active profile unchanged. Cron marks stale pending operations abandoned and removes expired data in bounded batches. Never store sensitive response in shared edge cache.

## 7. Environment isolation
Local uses generated local config, synthetic identities/fixtures and mock AI; integration/staging use separate D1, isolated Firebase test accounts and Worker service; production has separately approved resources. No production samples in non-production. Disable public alternate hostnames and previews if they can bypass protection; always validate auth on data routes.

## 8. Scaling decisions
Start with one D1 database per environment, tenant keys and indexed queries. Track DB growth, rows read, latency, inference cost and quotas. Evaluate D1 limits and shard by organization or redesign coordination only on measured need. Do not introduce optional services solely to make the architecture look larger. See [DEPLOYMENT.md](DEPLOYMENT.md) and [SOURCES.md](docs/SOURCES.md).

## Real-time draft streaming

The authenticated Worker consumes provider SSE and streams newline-delimited JSON to the composer. The browser uses authenticated fetch and AbortController. D1 reserves quota before inference and finalizes only after a complete response.
## Personalized learning

The authenticated Learning Center (FR-10) accepts an explicit before/after correction separately from generation. Workers AI evaluates bounded candidate rules. The Worker applies only the latest accepted D1 revision for the requested output language, below explicit writing preferences in prompt priority.

## Lovable UI integration

TanStack routes still render through the existing Worker entry. App keeps the account and onboarding gates and keys the authenticated workspace by actor. AppShell owns navigation, recent history and modal visibility. MessageComposer and MessageResponse are presentation components. WritingWorkspace still owns request validation, the NDJSON reader, cancellation, final draft state and correction submission.

Firebase provides ID tokens through the existing account session. Authenticated same-origin requests reach the existing D1-backed account handlers and provider adapters. History search paginates the existing owner-scoped list and filters in memory. Search terms and message data stay out of browser storage. See [ADR 0012](docs/adr/0012-lovable-presentation-integration.md).

## Public entry and authenticated workspace

The index route server-renders the public site. Firebase restores the browser session after hydration. A returning account goes to /workspace, and an account without a profile goes to /onboarding. The sign-in screen at /login uses the existing Google popup. Sign-out clears protected state and returns to /. Existing /sign-in links remain usable. The workspace shell and Firebase SDK are split into separate browser chunks.

The Worker continues to enforce identity and ownership on private APIs. Server rendering never includes a private draft. Private HTML routes return X-Robots-Tag: noindex, nofollow. The public index supplies the canonical URL, social metadata and WebApplication JSON-LD. No metadata derives from user data.

## Platform administration and inference accounting

The platform console uses the existing authenticated Worker API. Every supported AI provider call reserves in D1 before invocation. Settlement and estimation details are described in docs/BUDGET_PROTECTION.md.
