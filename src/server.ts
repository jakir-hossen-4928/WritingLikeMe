import start from "@tanstack/react-start/server-entry";
import { isLocalPreview, matchesAppOrigin } from "./worker/access-gate.ts";
import { securityHeaders } from "./worker/http.ts";
import api from "./worker/index.ts";

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		let pathname: string;
		try {
			pathname = decodeURI(url.pathname).replace(/\/+$/, "").toLowerCase() || "/";
		} catch {
			return new Response("Invalid path", { status: 400, headers: securityHeaders });
		}
		const localPreview = isLocalPreview(url, import.meta.env.DEV);
		if (
			!localPreview &&
			!matchesAppOrigin(
				url,
				"APP_ORIGIN" in env && typeof env.APP_ORIGIN === "string" ? env.APP_ORIGIN : undefined,
			)
		) {
			return new Response("Not found", { status: 404, headers: securityHeaders });
		}
		if (pathname === "/api" || pathname.startsWith("/api/")) {
			return api.fetch(request, { ...env, ...(localPreview ? { APP_ORIGIN: url.origin } : {}) });
		}
		if (request.method !== "GET" && request.method !== "HEAD") {
			return new Response("Method not allowed", { status: 405, headers: securityHeaders });
		}
		const response = await start.fetch(request);
		const status =
			pathname === "/access-denied" || pathname === "/suspended"
				? 403
				: pathname === "/session-expired"
					? 401
					: pathname === "/auth-unavailable"
						? 503
						: response.status;
		const protectedResponse = new Response(response.body, { status, headers: response.headers });
		for (const [name, value] of Object.entries(securityHeaders))
			protectedResponse.headers.set(name, value);
		if (pathname !== "/" || status !== 200)
			protectedResponse.headers.set("x-robots-tag", "noindex, nofollow");
		protectedResponse.headers.set(
			"content-security-policy",
			"frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
		);
		protectedResponse.headers.set("cross-origin-opener-policy", "same-origin-allow-popups");
		if (!localPreview)
			protectedResponse.headers.set("strict-transport-security", "max-age=31536000");
		return protectedResponse;
	},
} satisfies ExportedHandler<Env>;
