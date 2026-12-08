import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

// Playwright owns *.spec.ts (tests/e2e); Vitest owns *.test.ts.
export default defineConfig({
	plugins: [cloudflareTest({ config: true })],
	test: {
		include: ["tests/**/*.test.ts"],
	},
});
