# Budget protection

Free Plan Protection is opt-in. Its starting application budget is 8,000 Neurons per UTC day and can be set between 1 and 10,000. It gates platform-funded Workers AI. User-selected Gemini uses a personal key and follows its own enablement and quota controls. Only the reviewed Workers AI model can be reserved. There is no automatic fallback.

Each call reserves estimated tokens and milli-Neurons in an atomic D1 statement before provider invocation. The input estimate uses serialized UTF-8 bytes plus 256 tokens for overhead. The output estimate uses the configured token limit. When both provider token counts are available, settlement replaces the estimate with computed Neurons. Otherwise the reservation remains counted, including failed and cancelled requests. A three-minute in-flight window prevents an interrupted Worker from locking a user indefinitely. Stale in-flight records continue to count toward spending limits.

The optional monthly cap uses gross estimated platform cost before free allocation. Daily user limits, monthly provider calls per user, daily tokens per user, concurrent calls, separate daily provider counts and daily per-user per-feature counts apply independently. Existing global generation attempts remain capped at 500 per UTC day. Zero disables a numeric limit only where the settings label says so. Quotas are applied to new requests. There is no automatic deletion when a feature is disabled.

Estimates are based on the current model and request format. They cannot guarantee a Cloudflare account-wide bill, other workloads can consume the same free allocation, and provider timeouts may still be billed. Reconcile local and hosted analytics before relying on protection in production.
