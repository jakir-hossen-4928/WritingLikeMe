# ADR 0002 — Internal identity and tenant authorization

Date: 2026-12-08 | Status: Proposed

## Context
Employees need private accounts; their samples and outputs must never be mixed with other employees. Cloudflare Access can protect internal apps but application ownership still needs enforcement.

## Options
Access + D1 membership; custom username/password auth; public SaaS identity platform.

## Decision
Access + verified JWT (signature, issuer, audience, time validity) and approved invite matching; stable issuer/subject identity; every API request checks D1 membership and ownership. Role does not grant access to private content. Bootstrap first admin operationally. Separate environment identities and disable alternate bypass routes.

## Consequences
No password database; depends on approved Access identity settings and policy. Public self-service SaaS signups are out of scope. Revisit public identity model before SaaS launch. Cross-owner and cross-tenant tests required.
