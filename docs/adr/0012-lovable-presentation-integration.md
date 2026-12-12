# ADR 0012 — Integrate the Lovable presentation with the existing application

Status: Accepted for the local integration branch.

The Lovable export provides a visual reference and browser components. Its preview runs with a disabled account adapter and a catch-all 503 response. WritingLikeMe already owns Firebase identity, D1 records, quota checks, generation and consented learning.

Port the shell and view components into the existing TanStack application. Keep the local route tree, Worker entry, data contracts, authentication and API handlers. Use the three Radix primitives needed by those views and resolve them with the existing npm lockfile. Saved draft navigation and search reuse the paginated history endpoint.

Future title editing, persistent conversation state and manual profile overrides would require their own product and data decisions. The redesign does not introduce those concepts into the data model.
