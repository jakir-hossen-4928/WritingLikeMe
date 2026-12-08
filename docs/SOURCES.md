# Official References and Verification Notes

Reviewed for this specification on 2026-12-08. The package uses original proposed design, not copied implementation. Links are authoritative starting points; product capabilities, schema, pricing, limits and account entitlements may change. Recheck before implementation/deployment.

| Topic | Official source | How used |
|---|---|---|
| Workers Static Assets SPA | https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/ | Worker-first API routes, SPA shell for client navigation |
| Workers routing | https://developers.cloudflare.com/workers/static-assets/routing/worker-script/ | Access context caveat with static assets; verify JWT in API |
| Access JWT validation | https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ | Verify header token signature, issuer, audience and time claims |
| Access applications | https://developers.cloudflare.com/cloudflare-one/access-controls/ | Employee-only internal app policy |
| D1 binding | https://developers.cloudflare.com/d1/worker-api/d1-database/ | Prepared statements, binding API and transactional batches |
| D1 limits | https://developers.cloudflare.com/d1/platform/limits/ | Capacity and migration planning; no hardcoded plan assumption |
| D1 recovery | https://developers.cloudflare.com/d1/reference/time-travel/ | Verify current restore/backup features and retention before release |
| Workers AI catalog | https://developers.cloudflare.com/workers-ai/models/ | Select a hosted text model and benchmark |
| Qwen3 candidate | https://developers.cloudflare.com/workers-ai/models/qwen3-30b-a3b-fp8/ | Candidate model ID and native binding examples; no language quality claim |
| Workers AI data usage | https://developers.cloudflare.com/workers-ai/platform/data-usage/ | Privacy terms, third-party model license review |
| Workers AI pricing | https://developers.cloudflare.com/workers-ai/platform/pricing/ | Recheck current charges and estimate account budget |
| AI Gateway logging | https://developers.cloudflare.com/ai-gateway/observability/logging/ | Optional gateway requires explicit body-log/cache privacy controls |
| Cloudflare CLI project workflow | https://developers.cloudflare.com/cf/projects/ | Local development, modes, build/deploy of Worker app |
| CLI docs index | https://developers.cloudflare.com/cf/llms.txt | Current command/schema discovery and configuration at implementation |
| Cron Triggers | https://developers.cloudflare.com/workers/configuration/cron-triggers/ | Proposed bounded cleanup schedule |
| AppFlowy public repo | https://github.com/AppFlowy-IO/AppFlowy | General engineering inspiration only; no source reuse |

The SPA routing, Access JWT, D1 API/limits, model catalog/model page, Workers AI data usage, AI Gateway logging and CLI project workflow were checked during preparation. Other links are implementation reading references; exact CLI commands, configuration and service entitlements need runtime verification. No Cloudflare account, actual deployed resource or inference result was inspected or created. No real employee message data was used.
