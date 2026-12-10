import { defineConfig } from "@playwright/test";

// Config files run under Node, but tsconfig omits Node types on purpose so
// Worker code cannot reach for Node globals.
declare const process: { env: Record<string, string | undefined> };
const existingServer = process.env.PLAYWRIGHT_BASE_URL;

export default defineConfig({
	testDir: "tests/e2e",
	fullyParallel: true,
	reporter: "list",
	use: {
		baseURL: existingServer ?? "http://127.0.0.1:5173",
		trace: "on-first-retry",
	},
	// CI starts `cf dev` in its own step: on the Linux runner workerd keeps the
	// inherited stdio pipe open, so a Playwright-managed webServer never shuts
	// down and the job hangs after the tests pass. Locally webServer is kept for
	// convenience.
	...(process.env.CI || existingServer
		? {}
		: {
				webServer: {
					command: "npm run dev -- --host 127.0.0.1",
					url: "http://127.0.0.1:5173",
					reuseExistingServer: true,
					timeout: 60_000,
				},
			}),
});
