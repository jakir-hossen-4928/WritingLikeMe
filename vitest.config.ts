import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

// Playwright owns *.spec.ts (tests/e2e); Vitest owns *.test.ts.
export default defineConfig({
	plugins: [
		cloudflareTest(async () => ({
			config: true,
			main: "./src/worker/index.ts",
			miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations("./migrations") } },
		})),
	],
	test: {
		include: ["tests/**/*.test.ts"],
	},
});
