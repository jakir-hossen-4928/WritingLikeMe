# Administration and AI cost management

The local change extends WLM-005, WLM-009, WLM-015 and WLM-017 on feature/lovable-ui-integration. It preserves the public site, workspace, Google authentication, D1, streaming, history and personalized learning.

## Delivered

- Dedicated Google entry at /admin/login and separate responsive administration navigation. Server-side role checks and D1 write guards protect user and settings changes. Sensitive mutations require recent Google authentication. Privileged account mutations, settings changes and admin authentication produce audit metadata.
- User search, filters, sorting, pagination, account details, roles, suspension, reactivation and daily request limits. User Settings shows personal generation counts, the remaining daily limit and reset time.
- D1-derived usage, cost and learning dashboards. The ledger covers actual generation and model-backed learning calls. Estimates separate platform-funded Workers AI from personal-key Gemini. Optional server-side Cloudflare GraphQL supplies Worker requests and errors.
- Atomic D1 reservations, provider and feature limits, Free Plan Protection, a separate gross monthly cap and server-side feature flags. An unavailable model or provider never causes a fallback.
- Migration 0007 adds platform settings, invocation metadata and an audit request ID. Migration was applied and verified in the local development database. No production write, deployment, billing change or secret provisioning was performed.

## Cloudflare verification

The authenticated MCP connection and cf CLI found the production Worker. A read-only GraphQL query returned requests and errors for the production script. Subscription reads failed with HTTP 403, so the app does not assert the current plan or invoice amounts. The hosted dashboard analytics connection still requires the optional server-side secrets. The application does not use account-wide Neuron usage as application usage. No Gateway billing or payload logging was enabled.

## Source files

- Worker policy and accounting: src/worker/account-api.ts, identity.ts, generation.ts, learning.ts, platform.ts, platform-authorization.ts, platform-metrics.ts, cloudflare-metrics.ts, ai-pricing.ts and ai-usage.ts.
- Schema and contracts: migrations/0007_platform_usage_controls.sql, src/shared/platform.ts, src/shared/api.ts and cloudflare.config.ts.
- Routes and UI: src/routes/admin_.login.tsx and $section.tsx, src/client/App.tsx, src/client/account/PlatformPage.tsx, PlatformControls.tsx, PlatformInsights.tsx, UsageSummary.tsx and platform.css, and src/client/writer/WritingWorkspace.tsx.
- Tests: tests/integration/accounts.test.ts and ai-usage.test.ts, tests/unit/shared/ai-pricing.test.ts, and tests/e2e/platform.spec.ts, firebase-fixture.ts and workspace.spec.ts.

## Screenshots

Synthetic accounts and usage were used for these browser captures.

- [Desktop overview](admin/Overview-1440.png) and [mobile overview](admin/Overview-390.png)
- [Desktop costs](admin/Costs---billing-1440.png) and [mobile costs](admin/Costs---billing-390.png)
- [Desktop limits](admin/Usage-limits-1440.png) and [mobile limits](admin/Usage-limits-390.png)

## Verification

| Command | Result |
| --- | --- |
| `npm run check -- src tests package.json package-lock.json vite.config.ts vitest.config.ts tsconfig.json cloudflare.config.ts playwright.config.ts` | Passed formatting, lint and TypeScript checks. |
| `npm run test:unit` | 6 passed. |
| `npm run test:integration` | 12 passed with local D1, including authorization, concurrent reservations, usage settlement and Cloudflare analytics failure handling. |
| `npm run test:e2e -- --workers=2` | 23 passed against the local Worker. Admin pages were exercised at 1440px and 390px with synthetic authenticated sessions. |
| `npm run build` | Passed. Produced the Worker bundle and static assets locally. |
| `npm run security:check` | Passed. npm reported zero vulnerabilities. |
| `git diff --check` | Passed. |

## Remaining work

The model catalog is restricted to the existing reviewed model per provider; independent model routing and configurable fallback are not implemented. Warning levels are 50%, 75%, 90% and 100%. Dedicated date bucket aggregations, historical activity backfill, account-wide provider billing, full authentication/DB/stream error dashboards, full administration localization and live privileged-account acceptance remain open. Production readiness requires staging with a seeded privileged account, review of provider-reported usage in live responses and alignment with actual account billing. See the [administrator guide](ADMIN_GUIDE.md), [pricing notes](AI_USAGE_AND_PRICING.md) and [budget controls](BUDGET_PROTECTION.md).
