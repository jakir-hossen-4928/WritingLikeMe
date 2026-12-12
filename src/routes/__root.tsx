import { SearchX } from "lucide-react";
import { createRootRoute, HeadContent, Link, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { App } from "../client/App.tsx";
import "../client/styles.css";

export const Route = createRootRoute({
	head: () => ({
		links: [{ rel: "icon", type: "image/png", href: "/favicon.png" }],
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content:
					"width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
			},
			{ title: "WritingLikeMe" },
		],
	}),
	shellComponent: RootDocument,
	notFoundComponent: () => (
		<section className="error-page">
			<SearchX size={24} aria-hidden="true" />
			<h1>Page not found</h1>
			<Link className="control primary" to="/workspace">
				Go to the writing workspace
			</Link>
		</section>
	),
});

// Apply saved appearance before the first paint. The script reads only browser preferences.
const initialAppearance = `try {
 const root = document.documentElement;
 const saved = localStorage.getItem("wlm-theme");
 const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
 root.dataset.theme = dark ? "dark" : "light";
 root.classList.toggle("dark", dark);
 if (localStorage.getItem("wlm-locale") === "ar") {
  root.lang = "ar";
  root.dir = "rtl";
 }
} catch {}`;

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<script dangerouslySetInnerHTML={{ __html: initialAppearance }} />
				<HeadContent />
			</head>
			<body>
				<App>{children}</App>
				<Scripts />
			</body>
		</html>
	);
}
