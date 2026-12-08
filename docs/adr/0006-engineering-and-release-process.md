# ADR 0006 — Engineering workflow and release controls

Date: 2026-12-08 | Status: Proposed

## Context
The owner wants an industry-grade workflow inspired by AppFlowy's modular codebase, tests, review, automated builds and versioned releases.

## Options
One large agent-generated implementation; issue-driven modular delivery with automated gates; complex microservice release process.

## Decision
Small feature branches, requirements and acceptance criteria, conventional commits, reviewable PRs, pinned dependencies, automated local/synthetic CI, separate staging, explicit production approval and documented migration/rollback. Prompt/model changes are versioned product changes with evaluation. Use architecture decision records to resolve tradeoffs.

## Consequences
More up-front discipline; reduced risk of unreviewable changes and false readiness claims. Apply proportionate controls for a small internal team. No code from AppFlowy copied. See AGENTS.md and TESTING.md for enforceable project guidance.
