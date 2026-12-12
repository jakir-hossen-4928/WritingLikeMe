import { expect, test } from "@playwright/test";
import { firebaseFixture, publicSession } from "./firebase-fixture.ts";
import { pricing, utcDay } from "../../src/worker/ai-pricing.ts";
import type { PlatformSettings } from "../../src/shared/platform.ts";

test("redirects guests to administrative sign-in and denies regular users", async ({ page }) => {
	await firebaseFixture(page, false);
	await page.goto("/admin");
	await expect(page).toHaveURL(/\/admin\/login$/);
	await expect(page.getByRole("heading", { name: "Administration sign-in" })).toBeVisible();
	await page.route("**/api/v1/me", (route) => route.fulfill({ json: { data: publicSession } }));
	await page.getByRole("button", { name: "Continue with Google" }).click();
	await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
	await page.goto("/admin");
	await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
	await expect(page.getByRole("navigation", { name: "Administration sections" })).toHaveCount(0);
});

test("renders administration views and confirms a budget update with fresh authentication", async ({
	page,
}, info) => {
	test.setTimeout(90_000);
	await firebaseFixture(page, true);
	const settings: PlatformSettings = {
		registration: true,
		generation: true,
		learning: true,
		history: true,
		workers_ai: true,
		gemini: true,
		maintenance: false,
		free_protection: false,
		day_neurons: 8000,
		month_budget_cents: 0,
		monthly_requests: 0,
		daily_tokens: 0,
		workers_daily: 0,
		gemini_daily: 0,
		feature_daily: 0,
		concurrent_requests: 2,
		max_input: 4000,
		max_output: 600,
		revision: 0,
	};
	const today = utcDay(Date.now());
	const row = {
		day: today,
		requests: 12,
		successful: 9,
		failed: 2,
		cancelled: 1,
		inputTokens: 4020,
		outputTokens: 900,
		neurons: 64,
		unmeasured: 2,
		latencyMs: 380,
		firstTokenMs: 170,
	};
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: { data: { ...publicSession, actor: { ...publicSession.actor, role: "super_admin" } } },
		}),
	);
	await page.route("**/api/v1/platform/admin?*", (route) =>
		route.fulfill({
			json: {
				data: {
					users: [],
					totals: { total: 46, active: 43, suspended: 3 },
					aiConfigured: true,
					geminiConfigured: true,
					audit: [
						{
							id: "fixture-audit",
							action: "settings.updated",
							actorId: "fixture-admin",
							targetId: "platform",
							requestId: "fixture-request",
							createdAt: today,
						},
					],
					settings,
					cloudflare: { status: "not-configured" },
					metrics: {
						checkedAt: today + 1000,
						resetAt: today + 86_400_000,
						accounts: { newToday: 2, newMonth: 10, activeToday: 9, activeMonth: 24 },
						generations: { total: 40, today: 11, successful: 29, failed: 4, latencyMs: 380 },
						invocations: row,
						daily: [row],
						models: [{ ...row, label: pricing.model }],
						features: [{ ...row, label: "translate" }],
						providers: [{ ...row, label: "workers-ai" }],
						people: [],
						learning: {
							enabled: 8,
							profiles: 32,
							corrections: 9,
							suggestions: 5,
							accepted: 2,
							rejected: 1,
						},
						languages: [{ language: "ar", corrections: 3 }],
						billing: {
							pricing,
							neuronsToday: 64,
							unknownToday: 2,
							freeRemainingToday: 9936,
							grossCostToday: 0.000704,
							overageToday: 0,
							overageMonth: 0,
							overageLastMonth: 0,
							previousMonthNeurons: 90,
							projected: 0,
							days: [{ ...row, estimatedOverage: 0 }],
						},
					},
				},
			},
		}),
	);
	await page.route("**/api/v1/platform/admin/settings", async (route) => {
		expect(route.request().method()).toBe("PATCH");
		expect(route.request().postDataJSON()).toMatchObject({ free_protection: true, revision: 0 });
		settings.free_protection = true;
		settings.revision++;
		await route.fulfill({ json: { data: { updated: true } } });
	});
	await page.goto("/admin");
	const nav = page.getByRole("navigation", { name: "Administration sections" });
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 940 });
		for (const [tab, heading] of [
			["Overview", "Platform activity"],
			["Users", "Registered users"],
			["AI usage", "AI usage"],
			["AI models", "AI models"],
			["Costs & billing", "Costs & billing"],
			["Usage limits", "Usage limits"],
			["Learning analytics", "Learning analytics"],
			["System health", "System health"],
			["Feature management", "Feature management"],
			["Audit logs", "Account audit events"],
			["Platform settings", "Platform settings"],
		]) {
			await nav.getByRole("button", { name: tab, exact: true }).click();
			await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
			expect(await page.locator("body").evaluate((el) => el.scrollWidth)).toBe(width);
			if (["Overview", "Costs & billing", "Usage limits"].includes(tab))
				await page.screenshot({
					path: info.outputPath(tab.replaceAll(/[^a-z]/gi, "-") + "-" + width + ".png"),
					fullPage: true,
				});
		}
	}
	await nav.getByRole("button", { name: "Usage limits", exact: true }).click();
	await page.getByRole("checkbox", { name: "Free Plan Protection" }).check();
	await page.getByRole("button", { name: "Review changes" }).click();
	await page.getByRole("button", { name: "Confirm and save" }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await expect(page.getByRole("checkbox", { name: "Free Plan Protection" })).toBeChecked();
});
