import { expect, test } from "@playwright/test";

test("serves the SPA shell for the root route", async ({ page }) => {
	await page.goto("/");
	await expect(page.getByRole("heading", { level: 1, name: "WritingLikeMe" })).toBeVisible();
});

test("falls back to index.html for unknown client routes", async ({ request }) => {
	const response = await request.get("/some/client/route");

	expect(response.status()).toBe(200);
	expect(response.headers()["content-type"]).toContain("text/html");
	expect(await response.text()).toContain('<div id="root">');
});

test("serves the health endpoint as a JSON envelope", async ({ request }) => {
	const response = await request.get("/api/v1/health");

	expect(response.status()).toBe(200);
	expect(response.headers()["cache-control"]).toBe("no-store");

	const body = (await response.json()) as {
		data: { status: string };
		requestId: string;
	};
	expect(body.data.status).toBe("ok");
	expect(body.requestId).toBeTruthy();
});

test("returns a JSON 404, not the SPA shell, for unknown API routes", async ({ request }) => {
	const response = await request.get("/api/v1/does-not-exist");

	expect(response.status()).toBe(404);
	expect(response.headers()["content-type"]).toContain("application/json");

	const body = (await response.json()) as { error: { code: string } };
	expect(body.error.code).toBe("NOT_FOUND");
});
