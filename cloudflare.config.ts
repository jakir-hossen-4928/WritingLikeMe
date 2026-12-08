import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker/index.ts" with { type: "cf-worker" };

// Environment worker names come from DEPLOYMENT.md §1. No resource is created
// by this file; only `cf deploy` (which requires explicit approval) provisions.
export default defineConfig(({ mode }) => ({
	worker: {
		name:
			mode === "staging"
				? "writinglikeme-staging"
				: mode === "production"
					? "writinglikeme-prod"
					: "writinglikeme",
		compatibilityDate: "2026-12-03",
		entrypoint,
		// Worker-first API routing with an SPA shell for every other path, so an
		// unknown /api/* request returns JSON 404 instead of index.html.
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: ["/api/*"],
		},
		env: {
			// `AI` is deliberately not declared yet: an unused AI binding makes the
			// local test runtime call out for authentication, and PR checks must run
			// with no Cloudflare credentials (SECURITY.md §3, TESTING.md §5).
			// Add it together with the Workers AI adapter in WLM-008.
			DB: bindings.d1({ name: "writinglikeme" }),
		},
	},
}));
