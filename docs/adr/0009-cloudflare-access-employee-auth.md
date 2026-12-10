# ADR 0009 — Cloudflare Access and employee accounts

Status: Superseded by [ADR 0010](0010-firebase-google-public-auth.md) | Historical

Cloudflare Access owns one-time PIN delivery, optional SSO, token issuance, and logout. The Worker verifies the signed assertion with the configured issuer's rotating keys and the intended audience. D1 owns organization membership, onboarding, suspension, and roles. Roles on the client are for navigation. Every account operation resolves the signed identity and applies the server role and organization checks.

The application pins hosted requests to the configured HTTPS origin and disables Worker preview URLs and workers.dev hostnames. The Worker gates private SSR pages before TanStack Start handles them. API responses use the existing no-store envelope. The public sample editor requires a Vite development build on a loopback host. It grants no account permissions.

Migration 0002 retains existing tables and foreign keys. It adds owner roles, user preferences, first-owner approval, and rate limiting. First-owner approval is consumed atomically when the matching signed identity accepts it. Admin writes recheck the actor in SQL, preserve at least one active owner, and record metadata-only audit events in the same transaction.

App invitations approve D1 membership. A designated operator coordinates the matching Access email or group approval separately. This keeps management credentials outside the Worker. App suspension takes effect at the next guarded request. During offboarding the operator also updates the Access policy and revokes the person's Access sessions.
