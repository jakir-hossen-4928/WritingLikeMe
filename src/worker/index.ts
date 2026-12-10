import { accountApi } from "./account-api.ts";
import { failure, success } from "./http.ts";
import type { IdentityEnv } from "./identity.ts";

export default {
	async fetch(request: Request, env: IdentityEnv): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname !== "/api" && !url.pathname.startsWith("/api/"))
			return new Response("Not found", { status: 404 });
		const id = crypto.randomUUID();
		try {
			if (url.pathname === "/api/v1/health") return success({ status: "ok" }, id);
			return (
				(await accountApi(request, env, url, id)) ??
				failure("NOT_FOUND", "Unknown API route.", id, 404)
			);
		} catch {
			return failure(
				"SERVICE_UNAVAILABLE",
				"The account service is temporarily unavailable.",
				id,
				503,
			);
		}
	},
} satisfies ExportedHandler<Env>;
