# ADR 0005 — Keep the MVP small and reliable

Date: 2026-12-08 | Status: Proposed

## Context
The initial workload is bounded text drafting and small employee-owned sample sets. Model calls cost money and may time out; repeated requests must not cause duplicate work.

## Options
Use D1 filtered retrieval and transactional counters; deploy Vectorize, R2, KV, Durable Objects and Queues from the start; use external storage/orchestration.

## Decision
Use D1 indexes and owner-scoped queries, transactional quota/idempotency reservation, bounded synchronous generation, daily Cron cleanup. No KV as authoritative quota/membership store. Defer R2 imports, Vectorize retrieval, Queues/Workflows and Durable Objects until a documented need. AI Gateway optional only after body logging/cache controls verified.

## Consequences
Simpler security and deletion model; high volume or long operations may need additional services. An ambiguous inference timeout requires explicit user retry rather than automatic duplication. Revisit using measured latency, data volume, retrieval quality and costs.
