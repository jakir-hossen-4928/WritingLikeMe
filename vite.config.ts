import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
	plugins: [
		cloudflare({ viteEnvironment: { name: "ssr" } }),
		tailwindcss(),
		tanstackStart(),
		react(),
	],
	fmt: {
		useTabs: true,
		// The specification documents are authored baseline inputs that AGENTS.md
		// §1 forbids changing as a side effect, so tooling must not reformat them.
		ignorePatterns: ["*.md", "**/*.md", "docs/**", "examples/**", "src/routeTree.gen.ts"],
	},
	lint: {
		options: { typeAware: true, typeCheck: true },
	},
});
