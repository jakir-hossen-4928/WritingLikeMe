import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/server.ts" with { type: "cf-worker" };

declare const process: { env: Record<string, string | undefined> };

// Hosted D1 bindings use the databases recorded in DEPLOYMENT.md. CI uses synthetic AI.
export default defineConfig(({ mode }) => ({
	worker: {
		name:
			mode === "staging"
				? "writinglikeme-staging"
				: mode === "production"
					? "writinglikeme-prod"
					: "writinglikeme-dev",
		compatibilityDate: "2026-12-03",
		entrypoint,
		workersDev: mode === "production",
		previewUrls: false,
		observability: {
			enabled: true,
			redactQueryString: true,
			logs: { enabled: true, invocationLogs: false },
			traces: { enabled: false },
		},
		assets: {
			runWorkerFirst: ["/api", "/api/*"],
		},
		env: {
			GEMINI_KEY_ENCRYPTION_SECRET: bindings.secret(),
			...(process.env.WLM_ENABLE_CLOUDFLARE_ANALYTICS === "1" &&
			(mode === "production" || mode === "staging")
				? {
						CF_ANALYTICS_TOKEN: bindings.secret(),
						CF_ANALYTICS_ACCOUNT_ID: bindings.secret(),
						CF_ANALYTICS_SCRIPT: bindings.text(
							mode === "production" ? "writinglikeme-prod" : "writinglikeme-staging",
						),
					}
				: {}),
			...(mode === "production"
				? {
						APP_ORIGIN: bindings.text("https://writinglikeme-prod.almukhtaritech-sa.workers.dev"),
					}
				: mode === "staging"
					? {
							APP_ORIGIN: bindings.secret(),
						}
					: {}),
			AI:
				mode === "production" || mode === "staging"
					? bindings.ai()
					: mode === "development" && !process.env.CI && process.env.WLM_ENABLE_WORKERS_AI === "1"
						? bindings.ai({ dev: { remote: true } })
						: undefined,
			DB: bindings.d1({
				...(mode === "production"
					? { id: "0b96dccb-0982-4e13-8481-4d81b894b143" }
					: mode === "staging"
						? { id: "c47c49ab-4104-42d1-85a4-b35d3e06ab1d" }
						: mode === "development" && process.env.WLM_LOCAL_D1_ID
							? { id: process.env.WLM_LOCAL_D1_ID }
							: {}),
				name:
					mode === "production"
						? "writinglikeme-prod"
						: mode === "staging"
							? "writinglikeme-staging"
							: "writinglikeme-dev",
			}),
		},
	},
}));
