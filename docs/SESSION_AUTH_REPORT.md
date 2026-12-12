# Silent background authentication

This fix extends WLM-005 and NFR-01. It covers the existing Google session provider and every browser request that uses the shared authenticated API client.

## Root cause

The previous session hook used the expiry of the last verified ID token as an application logout deadline. When that deadline passed, or when validation failed after expiry, the hook dropped the session snapshot even if the Firebase user could renew the token. The protected layout branches on that snapshot, so it unmounted the shell, including unsaved inputs, open controls and the active draft stream. Routine checks also replaced any in-flight validation. No React Query cache or router-wide invalidation contributed to this path.

## Behavior

- One root observer tracks Firebase token changes. Same-user validation preserves mounted UI and shares a pending check. A foreground timer, return from the back-forward cache, and network recovery can trigger validation. Recoverable failures back off.
- The authenticated client uses the SDK's current tokens. When a protected endpoint returns an invalid-token response, the client shares the renewal across concurrent calls and retries eligible reads once. It leaves mutations and generation for an explicit retry.
- Confirmed invalid credentials and suspension clear private UI, cancel protected browser requests and redirect to the landing page with a localized notice. Switching Firebase users also discards the old user's state. Unsent text remains in memory and is lost on a deliberate full reload.
- Worker identity verification, D1 authorization, authenticated streaming and opt-in history keep their existing contracts. The change requires no migration or cloud configuration update.

## Changed files

- Browser authentication and shell in `src/client/account/firebase-auth.ts`, `src/client/account/session.ts`, `src/client/App.tsx` and `src/client/styles.css`.
- Verification in `tests/e2e/account.spec.ts`, `tests/e2e/firebase-fixture.ts` and `tests/unit/client/firebase-auth.test.ts`.
- Engineering records in `SECURITY.md`, `TESTING.md`, `CHANGELOG.md`, the ADR index and [ADR 0016](adr/0016-silent-session-validation.md).

## Verification

| Command | Result |
| --- | --- |
| `npm run check -- src tests package.json package-lock.json vite.config.ts vitest.config.ts tsconfig.json cloudflare.config.ts playwright.config.ts` | Formatting, lint and TypeScript passed. |
| `npm run test:unit` | 7 passed, including concurrent Firebase renewal and late token rejection. |
| `npm run test:integration` | 12 passed in the local Worker test runtime. |
| `npm run test:e2e -- --workers=2` | 25 passed against the local Worker. Browser cases cover outage across expiry, silent renewal without document navigation, concurrent validation during profile save, open dropdowns, tab resume, active streaming, duplicate generation prevention, revocation, suspension and identity switch. |
| `npm run security:check` | Passed. npm reported zero vulnerabilities. |
| `npm run build` | Production Worker build passed locally. |
| `git diff --check` | Passed. |

The browser suite uses synthetic auth and provider fixtures. Hosted Google renewal and revocation remain for live staging verification. No migration or deployment was performed.
