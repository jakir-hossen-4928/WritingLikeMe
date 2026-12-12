import { expect, test } from "@playwright/test";
import { firebaseFixture } from "./firebase-fixture.ts";

test("renders the root route in the browser", async ({ page }) => {
	await firebaseFixture(page, false);
	await page.goto("/");
	await expect(
		page.getByRole("heading", { level: 1, name: "AI that writes like you." }),
	).toBeVisible();
});

test("returns a server-rendered HTML 404 for an unknown page", async ({ request }) => {
	const response = await request.get("/some/client/route");
	expect(response.status()).toBe(404);
	expect(response.headers()["content-type"]).toContain("text/html");
	expect(await response.text()).not.toContain("Draft editor");
});

test("server renders the application before JavaScript runs", async ({ request }) => {
	const response = await request.get("/");
	expect(response.status()).toBe(200);
	expect(await response.text()).toContain("AI that writes");
	expect(await response.text()).not.toContain("Draft editor");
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

test("returns a JSON 404 for unknown API routes", async ({ request }) => {
	const response = await request.get("/api/v1/does-not-exist");

	expect(response.status()).toBe(404);
	expect(response.headers()["content-type"]).toContain("application/json");

	const body = (await response.json()) as { error: { code: string } };
	expect(body.error.code).toBe("NOT_FOUND");
});

test("applies saved appearance before client hydration", async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem("wlm-theme", "dark");
		localStorage.setItem("wlm-locale", "ar");
	});
	await page.route("**/*", (route) =>
		route.request().resourceType() === "script" ? route.abort() : route.continue(),
	);
	await page.goto("/");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
