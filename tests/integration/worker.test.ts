import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../../src/worker/index.ts";

function call(path: string): Promise<Response> {
	return worker.fetch(new Request(`https://example.invalid${path}`), env);
}

describe("Worker API handler", () => {
	it("returns a JSON envelope for the health route", async () => {
		const response = await call("/api/v1/health");

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toContain("application/json");
		expect(response.headers.get("cache-control")).toBe("no-store");

		const body = (await response.json()) as {
			data: { status: string };
			requestId: string;
		};
		expect(body.data.status).toBe("ok");
		expect(body.requestId).toMatch(
			/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
		);
	});

	it("answers unknown API routes with a JSON 404 envelope", async () => {
		const response = await call("/api/v1/does-not-exist");

		expect(response.status).toBe(404);
		expect(response.headers.get("content-type")).toContain("application/json");

		const body = (await response.json()) as {
			error: { code: string; message: string };
			requestId: string;
		};
		expect(body.error.code).toBe("NOT_FOUND");
		expect(body.requestId).toBeTruthy();
	});

	it("refuses non-API paths instead of serving the SPA shell", async () => {
		// Static assets own these paths in production; this is a guard for
		// direct handler invocation and misrouted requests.
		const response = await call("/write");

		expect(response.status).toBe(404);
		expect(await response.text()).toBe("Not found");
	});
});
