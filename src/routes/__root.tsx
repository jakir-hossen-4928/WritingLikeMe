import { createRootRoute, HeadContent, Link, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { App } from "../client/App.tsx";
import "../client/styles.css";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ name: "robots", content: "noindex, nofollow" },
			{ title: "WritingLikeMe" },
		],
	}),
	shellComponent: RootDocument,
	notFoundComponent: () => (
		<div>
			<h1>Page not found</h1>
			<Link to="/">Go to the writing workspace</Link>
		</div>
	),
});

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body>
				<App>{children}</App>
				<Scripts />
			</body>
		</html>
	);
}
