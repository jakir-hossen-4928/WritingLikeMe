# Architecture Decision Records

Decisions are proposed for the specification baseline. Confirm before production implementation. New ADRs record context, options, decision, consequences and revisit conditions; never silently rewrite accepted decisions.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-cloudflare-native-stack.md) | Workers + Static Assets, React/Vite, D1 and Cloudflare CLI | Proposed |
| [0002](0002-identity-and-tenant-isolation.md) | Access authentication + app authorization | Proposed |
| [0003](0003-personalization-without-training.md) | Versioned style rules, examples, validation, approval | Proposed |
| [0004](0004-data-minimization.md) | Consent, private D1 data, opt-in output storage | Proposed |
| [0005](0005-reliability-and-retrieval.md) | D1 atomic quotas/idempotency; defer extra infrastructure | Proposed |
| [0006](0006-engineering-and-release-process.md) | Issue-driven workflow, CI, staged release | Proposed |
| [0007](0007-cf-cli-and-vite-plus-toolchain.md) | `cf` CLI + Vite+ toolchain, exact pins, spec docs excluded from formatting | Accepted |
| [0008](0008-tanstack-start-on-workers.md) | TanStack Start SSR on Workers with the existing typed `cf` workflow | Accepted |
| [0009](0009-cloudflare-access-employee-auth.md) | Cloudflare Access identity and D1 employee authorization | Superseded by 0010 |
| [0010](0010-firebase-google-public-auth.md) | Public Firebase Google identity and Cloudflare D1 workspaces | Accepted |
| [0011](0011-consent-based-personal-learning.md) | Consent-based corrections and per-language preference revisions | Accepted |
