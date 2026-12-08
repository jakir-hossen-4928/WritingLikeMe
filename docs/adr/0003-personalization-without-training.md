# ADR 0003 — Personalization without model training

Date: 2026-12-08 | Status: Proposed

## Context
The product must preserve personal punctuation, case, dialect, vocabulary and message format. Generic prompting alone is unreliable; collecting large private corpora is costly and risky.

## Options
Generic prompt only; approved rule profile + few-shot examples + validation; fine-tune a separate model per employee.

## Decision
Versioned language/mode profile and bounded owner-approved examples, deterministic rule checks and protected span checks, one bounded repair, explicit feedback approval. Use Cloudflare Workers AI; candidate Qwen3 model must pass English/Arabic quality and license review before activation. No model weight training, external AI provider or auto-send in MVP.

## Consequences
Explainable and editable preferences; no guarantee of perfect style. Sparse samples and Arabic dialects require evaluation; disclose uncertainty. Revisit fine-tuning only after quality evidence, consent and cost review.
