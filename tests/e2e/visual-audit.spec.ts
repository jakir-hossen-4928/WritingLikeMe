import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { firebaseFixture, profile, publicSession } from "./firebase-fixture.ts";

const screens = [
	["workspace", "/workspace", "What would you like to write?"],
	["style-studio", "/profiles", "Style Studio"],
	["learning", "/feedback", "Learning Center"],
	["history", "/history", "Message History"],
	["settings", "/settings", "Settings"],
	["profile-and-provider", "/account", "My profile"],
	["teams", "/teams", "Organization administration"],
	["administration", "/admin", "Platform administration"],
	["privacy", "/privacy", "Privacy Policy"],
	["terms", "/terms", "Terms of Service"],
	["expired", "/session-expired", "Your session has expired"],
	["restricted", "/access-denied", "Access denied"],
	["unavailable", "/auth-unavailable", "Sign-in is unavailable"],
	["not-found", "/unknown-visual-audit", "Page not found"],
	["onboarding", "/onboarding", "Set up your profile"],
	["sign-in", "/login", "Welcome to WritingLikeMe"],
] as const;

test("renders representative routes on desktop and mobile", async ({ page }, info) => {
	test.setTimeout(120_000);
	const errors: string[] = [];
	await page.addInitScript(() =>
		sessionStorage.setItem("wlm-fixture", location.pathname === "/login" ? "no" : "yes"),
	);
	page.on("pageerror", (error) => errors.push(error.message));
	await firebaseFixture(page, true);
	const member = {
		...publicSession.actor,
		id: "fixture-colleague",
		name: "Amina Rahman",
		email: "amina@example.invalid",
		status: "active",
		onboarded: 1,
		lastLoginAt: Date.UTC(2026, 11, 11),
	} as const;
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: {
				data: {
					...publicSession,
					actor: { ...publicSession.actor, role: "super_admin" },
					profile: page.url().endsWith("/onboarding")
						? null
						: { ...profile, historyEnabled: true, learningEnabled: true },
					memberships: [
						{
							orgId: "fixture-team",
							organizationName: "Editorial team",
							role: "owner",
							capabilities: { administerOrganization: true },
						},
					],
					geminiAvailable: true,
					geminiKeyStorageEnabled: true,
				},
			},
		}),
	);
	const usage = { attempts: 162, successful: 153 };
	await page.route("**/api/v1/orgs/**/admin/dashboard?*", (route) =>
		route.fulfill({
			json: {
				data: { employees: [{ ...member, role: "member" }], invitations: [], audit: [], usage },
			},
		}),
	);
	await page.route("**/api/v1/platform/admin?*", (route) =>
		route.fulfill({
			json: {
				data: {
					users: [{ ...member, dailyLimit: 40 }],
					totals: { total: 22, active: 20, suspended: 2 },
					usage,
					audit: [],
					database: "ok",
					aiConfigured: true,
				},
			},
		}),
	);
	await page.route("**/api/v1/me/history*", (route) =>
		route.fulfill({
			json: {
				data: [
					{
						id: "fixture-draft",
						text: "The updated report is ready for review. Please send your comments by Thursday.",
						createdAt: Date.UTC(2026, 11, 11),
					},
				],
			},
		}),
	);
	await page.route("**/api/v1/me/learning*", (route) =>
		route.fulfill({
			json: {
				data: {
					enabled: true,
					retentionDays: 30,
					corrections: [],
					versions: [],
					counts: { pending: 0, approved: 0, accepted: 0, rejected: 0, active: 0 },
				},
			},
		}),
	);
	for (const [theme, width] of [
		["light", 1440],
		["dark", 390],
	] as const) {
		await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
		await page.setViewportSize({ width, height: 900 });
		for (const [screen, path, title] of screens) {
			await page.setViewportSize({ width, height: 900 });
			await page.goto(path);
			await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
			await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
			await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
			const content = page.getByRole("main");
			for (const available of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
				await page.setViewportSize({ width: available, height: 900 });
				expect(
					await content.evaluate((el) => el.scrollWidth - el.clientWidth),
					screen + " at " + available + " px",
				).toBe(0);
			}
			await page.setViewportSize({ width, height: 900 });
			await page.screenshot({
				path: info.outputPath(`${screen}-${theme}-${width}.png`),
				fullPage: true,
			});
			const accessibility = await new AxeBuilder({ page })
				.include("#content")
				.withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
				.analyze();
			expect
				.soft(
					accessibility.violations.map((issue) => ({
						rule: issue.id,
						elements: issue.nodes.map((node) => node.target),
					})),
					screen + " " + theme,
				)
				.toEqual([]);
			if (screen === "profile-and-provider") {
				await page.getByRole("heading", { name: "Google Gemini" }).scrollIntoViewIfNeeded();
				const key = page.getByLabel("Gemini API key", { exact: true });
				await key.scrollIntoViewIfNeeded();
				await expect(key).toHaveAttribute("type", "password");
				await page.screenshot({ path: info.outputPath(`api-key-${theme}-${width}.png`) });
			}
		}
	}
	expect(errors).toEqual([]);
});
