# ADR 0004 — Data minimization and consent

Date: 2026-12-08 | Status: Proposed

## Context
Client communications can contain confidential or personal data. Learning style does not require keeping every conversation forever.

## Options
Store every prompt/draft; no persistence at all; retain approved examples/profiles with optional history and minimal metadata.

## Decision
Third option: text samples in D1 with explicit consent, no raw context saved, history opt-in and time limited, raw feedback pairs transient, approved rule changes only. Admin aggregate metadata, no private text. Purge and invalidate derived profiles upon revocation. No content logging or shared inference cache. Review privacy, retention and model terms before pilot.

## Consequences
Lost unsaved output cannot be recovered. Backup expiry and in-flight calls limit immediate erasure guarantees. User controls improve trust; retention, deletion and restoration require tests. Revisit if customers require legally approved alternative retention policies.
