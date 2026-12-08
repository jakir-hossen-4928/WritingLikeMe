import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
	plugins: [react(), cloudflare()],
	fmt: {
		useTabs: true,
		// The specification documents are authored baseline inputs that AGENTS.md
		// §1 forbids changing as a side effect, so tooling must not reformat them.
		ignorePatterns: ["*.md", "**/*.md", "docs/**", "examples/**"],
	},
	lint: {
		options: { typeAware: true, typeCheck: true },
	},
});
