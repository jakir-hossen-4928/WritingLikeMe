# Deployment and Operations — Cloudflare

Version 0.1.0 | Planned runbook. No resources created, CLI commands executed against Cloudflare, accounts connected, or deployment performed by this package.

## 1. Environments

| Environment | Worker | D1 | Access |
|---|---|---|---|
| Local | Local runtime + Vite | Local synthetic DB | Test auth adapter restricted to local/test build, mock AI |
| Staging | `writinglikeme-staging` | `writinglikeme-staging` | Separate protected hostname/application and audience; synthetic redacted test data |
| Production | `writinglikeme-prod` | `writinglikeme-prod` | Approved company hostname + private Access policy |

Use separate bindings, secrets, model budgets and migration state. Configure explicit `APP_ORIGIN`, `ACCESS_ISSUER`, `ACCESS_AUD`, `AI_MODEL`; binding `DB`, `AI`, `ASSETS`. `IDEMPOTENCY_HMAC_KEY` is a per-environment secret if request HMAC used. Disable unsafe local auth in build and fail closed if a production config attempts to enable it. Use dedicated Cloudflare account roles, least privilege, no credentials in repo. No external database or external AI API.

## 2. Phase 0 bootstrap
1. Approve product scope, organization identities, privacy consent and Cloudflare account/plan. Verify Access, Workers AI, D1 availability, current limits and model licensing. Decide actual hostname; names here are placeholders.
2. Install compatible Node.js, package manager, Git and official Cloudflare CLI; pin versions in repo and CI after checking official compatibility. New repo uses `cf` and typed `cloudflare.config.ts`; do not create a Wrangler file in parallel. If an existing Wrangler-based project is discovered, keep its existing toolchain and record ADR; migration requires explicit approval.
3. Scaffold React/TypeScript/Vite app with Worker entrypoint, shared runtime schemas, package lockfile and scripts defined in TESTING.md. Use current supported Vite/Cloudflare configuration and verify static assets output. This bundle deliberately does not contain generated app/config files.
4. Configure Workers Static Assets SPA routing with explicit Worker-first `/api/*`; unknown API returns JSON 404. Verify Access protection for all hostnames, route prefixes and previews. Browser gets no D1 or AI credentials.
5. Use current CLI schema to create resources only after user approves account, names and cost. Set `DB` D1 binding, `AI` Workers AI binding, `ASSETS` static assets; select candidate model via server configuration. Apply reference schema as reviewed migration in local first; run D1 integration tests.

## 3. CLI guidance (verify at execution time)
Cloudflare CLI `cf` is evolving. These documented discovery commands are safe planning references; no command has been run here. Use official CLI docs and generated config rather than guessing command names or translating Wrangler syntax manually.

```bash
npm install --global cf
cf --version
cf auth whoami
cf cli search "create D1 database"
cf schema d1 create
cf cli search "apply D1 migrations"
cf dev --help
cf build --help
cf deploy --help
```

If needed, interactive operator uses `cf auth login`; CI uses scoped `CLOUDFLARE_API_TOKEN` with reviewed account/resource permissions, never interactive login. Review `--dry-run` for generated API operations that support it. Run local `cf dev` after config and use `cf build -m staging` / `cf deploy --mode staging` only if generated config supports those modes and deployment has been approved. Production deployment is separate and gated. Do not deploy a `dist` directory alone because it omits Worker API logic; deploy the full built Worker project. Check latest `cf` guidance for binding configuration, D1 migration flags, secrets, cron, preview and rollback support. For CLI gaps, use only explicitly documented compatibility commands or dashboard; don't introduce a second project configuration.

## 4. Access and first admin
Configure Zero Trust Access self-hosted application for the exact approved hostname, include only permitted employee identity groups or allowlisted email accounts, prefer approved IdP/MFA, set session policy. Disable alternate unprotected hostname routes. Configure API JWT verification of signature, issuer, audience, exp/nbf using trusted JWKS. Create first organization and admin via reviewed bootstrap process; subsequent invitations from admin UI require matching verified Access identity. Test uninvited and disabled users, invalid JWT and bypass attempts. Access is not the source of app role permissions. No real data until privacy approval.

## 5. CI/CD policy
- Branches: protected `main`, short-lived `feature/*` or `fix/*`; PR linked to requirement/issue. Conventional commits. Require format, lint, type check, tests, security review and build. Pin dependencies and reviewed CI action revisions. Never expose secrets to untrusted fork PRs.
- PR checks run local synthetic tests only; optional isolated preview must not bind production DB or expose confidential content. Avoid public preview links for private tool.
- Staging deploy from approved main/release candidate using separate resources. Apply only reviewed compatible migrations and run staging smoke checks (Access, tenant isolation, generation with synthetic prompt, RTL, history opt-in/delete, usage/cost). Validate model/prompt changes with held-out eval.
- Production: manual approval, release notes, versioned artifact/commit SHA, current backup/recovery point, migration plan, scoped deployment credential, approved budget. Deploy compatible migration then app, verify health and critical paths, monitor errors/latency/cost. Rollback if gates fail. Record actual deployment ID, resource IDs (not secret), model/prompt version and operator.

## 6. Migration and rollback
Test fresh install and upgrade locally/staging. Avoid destructive changes in same release as readers still need columns; expand -> backfill -> switch -> contract. Snapshot/recovery point per D1 current support; verify restoring to isolated environment. Worker rollback restores code only, not DB or other bindings. If schema incompatibility or lost data, follow explicit forward-fix/data restore procedure; do not blindly restore or delete production. Before restoring, reconcile all privacy deletions and offboarding records from reliable independently protected evidence; if unavailable, do not reopen restored service until owner-approved reconciliation. Document RPO/RTO actually achieved.

## 7. Monitoring and operational tasks
Workers Logs: redacted request IDs, route template, status, duration, model/prompt version, token usage if available, no content. Inspect Workers AI usage, D1 read/write costs, errors and growth. Alert on repeated 5xx/429, quota exhaustion, unusual usage, auth errors and cleanup failures. Exact alert mechanisms depend on account features; select and test in Phase 0. Cron scheduled daily UTC for bounded expiry/pending cleanup and privacy purge work; lock/conditional writes and retry-safe batches. Run separate staging restore and deletion drill. Avoid AI Gateway content logs if added; no shared cached generated messages.

## 8. Cost and capacity checklist
Before pilot, check live Workers/Workers AI/D1/Access pricing, limits and account entitlements. Model token budget estimate: daily input tokens x current input rate + output tokens x output rate (convert units as listed), plus Worker requests/CPU and D1 rows read/written/storage. Count analysis/feedback and repair attempts; cap daily model spend conservatively with application quotas and monitor actual account usage. No claim of free unlimited inference. Optional services added only after ADR and budget approval. See [docs/SOURCES.md](docs/SOURCES.md).
