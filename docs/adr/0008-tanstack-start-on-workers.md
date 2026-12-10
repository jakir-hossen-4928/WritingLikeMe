# ADR 0008 — TanStack Start on Cloudflare Workers

Date: 2026-12-09 | Status: Accepted for local development (WLM-001)

## Context

The updated development brief calls for file-based routing and server-side application functionality through TanStack Start. ADR 0001 originally selected a standalone React SPA. The repository already has the typed Cloudflare CLI and Vite+ workflow from ADR 0007.

## Decision

Use TanStack Start and its React Router with the Cloudflare Vite plugin's SSR environment. Keep `cloudflare.config.ts` as the project configuration and keep `cf dev` and `cf build` as the development and build commands. The custom Worker entrypoint routes `/api` and `/api/*` to the existing JSON handler and sends application requests to Start's server renderer. TanStack Router generates route types locally and in CI.

Tailwind and a source-owned shadcn/ui textarea use the existing semantic tokens. The development preview includes hand-written synthetic drafts. These fixtures have no provider, account, or persistence dependency. Add TanStack Query when a screen needs remote state or shared invalidation.

## Consequences

HTML routes have server-rendered status codes, and the API retains the existing envelope and no-store policy. Production and staging still require approved private routes, separate D1 databases, live JWT verification and a Workers AI evaluation. Source code can build and run with local bindings before those gates.

The standalone SPA option would preserve the old shell but would not meet the framework requirement. A parallel Wrangler configuration would introduce a second project workflow. The Cloudflare Vite integration uses the same SSR adapter with the existing typed CLI configuration.

## Revisit

Revisit the adapter if the Cloudflare or TanStack package pins become incompatible, or if server function routes are added. Include those routes in the same JWT and membership gates as private API routes.

- [TanStack Start build from scratch](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch)
- [Cloudflare TanStack Start guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)
