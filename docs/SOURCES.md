# Official References and Verification Notes

Reviewed for this specification on 2026-12-08. The package uses original proposed design, not copied implementation. Links are authoritative starting points; product capabilities, schema, pricing, limits and account entitlements may change. Recheck before implementation/deployment.

| Topic | Official source | How used |
|---|---|---|
| TanStack Start on Workers | https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/ | Vite SSR environment and custom Worker entrypoint |
| Workers routing | https://developers.cloudflare.com/workers/static-assets/routing/worker-script/ | Run the Worker for API routes before static assets |
| Firebase ID token validation | https://firebase.google.com/docs/auth/admin/verify-id-tokens | Verify header token signature, issuer, audience and time claims |
| Firebase Google sign-in | https://firebase.google.com/docs/auth/web/google-signin | Browser popup and provider setup |
| D1 binding | https://developers.cloudflare.com/d1/worker-api/d1-database/ | Prepared statements, binding API and transactional batches |
| D1 limits | https://developers.cloudflare.com/d1/platform/limits/ | Capacity and migration planning; no hardcoded plan assumption |
| D1 recovery | https://developers.cloudflare.com/d1/reference/time-travel/ | Verify current restore/backup features and retention before release |
| Workers AI catalog | https://developers.cloudflare.com/workers-ai/models/ | Select a hosted text model and benchmark |
| Gemma 4 | https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/ | Candidate model ID and native binding examples; no language quality claim |
| Workers AI data usage | https://developers.cloudflare.com/workers-ai/platform/data-usage/ | Privacy terms, third-party model license review |
| Workers AI pricing | https://developers.cloudflare.com/workers-ai/platform/pricing/ | Recheck current charges and estimate account budget |
| AI Gateway logging | https://developers.cloudflare.com/ai-gateway/observability/logging/ | Optional gateway requires explicit body-log/cache privacy controls |
| Cloudflare CLI project workflow | https://developers.cloudflare.com/cf/projects/ | Local development, modes, build/deploy of Worker app |
| CLI docs index | https://developers.cloudflare.com/cf/llms.txt | Current command/schema discovery and configuration at implementation |
| Cron Triggers | https://developers.cloudflare.com/workers/configuration/cron-triggers/ | Proposed bounded cleanup schedule |
| AppFlowy public repo | https://github.com/AppFlowy-IO/AppFlowy | General engineering inspiration only; no source reuse |

The SPA routing, Firebase ID tokens, D1 API/limits, model catalog/model page, Workers AI data usage, AI Gateway logging and CLI project workflow were checked during preparation. Other links are implementation reading references; exact CLI commands, configuration and service entitlements need runtime verification. No hosted inference result was captured. No real employee message data was used.
