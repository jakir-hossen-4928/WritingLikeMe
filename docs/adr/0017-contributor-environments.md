# ADR 0017 — Isolate contributor Firebase and D1 environments

WLM-002 | Accepted

The browser and Worker use the configured Firebase project ID for the installation. The Worker still checks the exact Google token issuer and audience and scopes Firebase account operations to the verified issuer and UID. Each installation uses a separate D1 database for its Firebase project. Keep the existing project ID when rebuilding against the existing hosted database.

Local developers can supply a D1 UUID through `WLM_LOCAL_D1_ID` so the CLI migration command and dev Worker address the same local database. Without the variable, local development keeps the existing D1 binding behavior. Staging and production continue to use their explicitly configured bindings.

Local Workers AI requires `WLM_ENABLE_WORKERS_AI=1` and a Cloudflare account with inference access. This keeps the contributor preview and test path independent of hosted services.
