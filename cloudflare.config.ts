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
		workersDev: false,
		previewUrls: false,
		...(mode === "production" ? { domains: ["writinglikeme.inventortech.sa"] } : {}),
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
						APP_ORIGIN: bindings.text("https://writinglikeme.inventortech.sa"),
					}
				: mode === "staging"
					? {
							APP_ORIGIN: bindings.secret(),
						}
					: {}),
			AI:
				mode === "production" || mode === "staging"
					? bindings.ai()
					: mode === "development" && !process.env.CI
						? bindings.ai({ dev: { remote: true } })
						: undefined,
			DB: bindings.d1({
				...(mode === "production"
					? { id: "0b96dccb-0982-4e13-8481-4d81b894b143" }
					: mode === "staging"
						? { id: "c47c49ab-4104-42d1-85a4-b35d3e06ab1d" }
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
