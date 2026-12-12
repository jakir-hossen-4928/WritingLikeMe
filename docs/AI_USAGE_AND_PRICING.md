# AI usage and pricing

The AI ledger starts when migration 0007 and the new Worker are active. Legacy application operations remain visible in generation totals. They are not backfilled as provider usage. Each reserved provider call has one row with feature, model, stage, token metadata when supplied, and timing. Generation, translation, rewrite, shorter, longer, tone, improve and the model-backed learning path share this ledger. Regeneration uses the standard draft action. Deterministic learning and validation do not call an AI provider.

The Workers AI estimates use the official standard pricing reviewed on December 12, 2026. The current Gemma 4 26B has 9,091 input and 27,273 output Neurons per million tokens. The standard allocation is 10,000 Neurons per UTC day. On Workers Paid, above-allocation usage is $0.011 per 1,000 Neurons. The Workers Paid subscription starts at $5 per month and is separate.

Measured token metadata is used where available. Unmeasured or unresolved Workers AI calls use the reservation estimate. Gross model and feature cost is estimated before free allocation. Daily overage is max(0, application Neurons minus 10,000) multiplied by the standard rate. Monthly overage sums daily amounts. The month projection scales the elapsed UTC-day average. These are application estimates, not account-wide allocation or an invoice. The current Cloudflare plan could not be verified because subscription reads returned HTTP 403. The Worker-level GraphQL schema was verified on the production script via a read-only query.

Personal Gemini calls are user-funded. No Gemini charges are attributed to the platform. Neither Gateway unified billing nor prompt logging is enabled. Cached-token rates and paid-only products are outside the supported model catalog and no price is extrapolated for them.

[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Workers subscription pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [AI Gateway analytics](https://developers.cloudflare.com/ai-gateway/observability/analytics/) · [AI Gateway costs](https://developers.cloudflare.com/ai-gateway/observability/costs/)
