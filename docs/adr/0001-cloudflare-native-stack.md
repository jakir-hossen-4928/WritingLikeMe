# ADR 0001 — Cloudflare-native full stack

Date: 2026-12-08 | Status: Proposed

## Context
The product is an internal employee writing app. The owner requests Cloudflare for hosting, database and infrastructure. The core task is bounded text generation; no SEO/SSR requirement has been established.

## Options
1. React/Vite SPA + Cloudflare Workers Static Assets/API + D1 + Workers AI.
2. SSR framework on Workers (e.g. TanStack Start).
3. Separate traditional backend/database/provider.

## Decision
Option 1, with TypeScript feature modules, one same-origin Worker app, D1 SQLite dialect and native AI binding. Use `cf` for new-project tooling; respect existing Wrangler config if discovered. No external backend or database. Cloudflare Access supplies private app authentication.

## Consequences
Simple deployable system, fewer moving parts and shared contracts; must handle edge runtime limits, D1 scaling and model quality. SPA is sufficient for private app; SSR is a separate decision if public discovery becomes a requirement. Revisit when measurable needs exceed D1/Workers capabilities, not for speculative scale.
