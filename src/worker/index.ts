import { apiFailure, apiSuccess } from "../shared/api.ts";

const API_PREFIX = "/api/";

function json(body: unknown, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store",
		},
	});
}

/**
 * Requests reaching this handler are limited to `/api/*` by
 * `assets.runWorkerFirst` in cloudflare.config.ts; static assets and the SPA
 * shell are served without invoking the Worker. Access JWT verification is
 * WLM-005 and is not implemented yet, so this handler must never be deployed
 * to a protected hostname before that lands.
 */
export default {
	fetch(request: Request): Response {
		const { pathname } = new URL(request.url);
		const requestId = crypto.randomUUID();

		if (pathname === "/api/v1/health") {
			return json(apiSuccess({ status: "ok" }, requestId), 200);
		}

		if (pathname.startsWith(API_PREFIX)) {
			return json(apiFailure("NOT_FOUND", "Unknown API route.", requestId), 404);
		}

		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;
