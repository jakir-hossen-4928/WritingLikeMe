import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { publicSession, signedWorkspace } from "./firebase-fixture.ts";

test("keeps the Settings and account controls inside narrow sidebars", async ({ page }) => {
	await signedWorkspace(page);
	const email = "long-account-address-that-exceeds-the-sidebar-width@example.invalid";
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: {
				data: {
					...publicSession,
					actor: { ...publicSession.actor, email, role: "admin" },
					profile: {
						...publicSession.profile,
						fullName: "An unusually long display name for the sidebar",
					},
				},
			},
		}),
	);
	await page.setViewportSize({ width: 920, height: 640 });
	await page.goto("/settings");
	const footer = page.locator(".sidebar-bottom:visible");
	const account = footer.getByRole("button", { name: "Account" });
	for (const width of [920, 320]) {
		await page.setViewportSize({ width, height: 640 });
		if (width === 320) await page.getByRole("button", { name: "Open navigation" }).click();
		await expect(account).toBeVisible();
		await expect(account.getByText(email)).toHaveText(email);
		expect(await footer.evaluate((el) => el.scrollWidth)).toBe(
			await footer.evaluate((el) => el.clientWidth),
		);
		await account.press("Enter");
		await expect(page.getByRole("menuitem", { name: "My profile" })).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(account).toBeFocused();
	}
});

test("validates form, edits an example, and copies the approved draft", async ({
	page,
	context,
}, testInfo) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.setViewportSize({ width: 1920, height: 900 });
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await signedWorkspace(page);
	await page.goto("/workspace");
	expect(await page.locator(".app-shell").boundingBox()).toEqual({
		x: 0,
		y: 0,
		width: 1920,
		height: 900,
	});
	await expect(page.getByRole("region", { name: "Your message" })).toHaveCount(0);
	await page.getByRole("button", { name: "Generate draft", exact: true }).click();
	await expect(page.getByRole("alert")).toHaveText("Enter the context for your message.");
	const messageContext = page.getByRole("textbox", { name: "Message context" });
	await expect(messageContext).toBeFocused();
	await expect(page.getByLabel("Output language")).toHaveText("English");
	await messageContext.fill("User-entered test context");
	await page.getByRole("button", { name: "Generate draft", exact: true }).click();
	await expect(page.getByRole("alert")).toContainText("Live generation is unavailable");
	await page.getByRole("button", { name: "Use sample context" }).click();
	await messageContext.press("Control+Enter");
	const draft = page.getByRole("textbox", { name: "Draft editor" });
	await expect(draft).toHaveValue(/ABC-123/);
	const full = await draft.inputValue();
	await page.getByRole("button", { name: "Make shorter" }).click();
	expect((await draft.inputValue()).length).toBeLessThan(full.length);
	await page.getByRole("button", { name: "Regenerate" }).click();
	await expect(draft).toHaveValue(full);
	const edited = "Noor, the revised proposal is ready.\nRef ABC-123";
	await draft.fill(edited);
	await page.getByRole("button", { name: "More message actions" }).click();
	await page.getByRole("menuitem", { name: "View original" }).click();
	await expect(page.getByRole("textbox", { name: "Original sample" })).toHaveValue(full);
	await page.getByRole("button", { name: "More message actions" }).click();
	await page.getByRole("menuitem", { name: "Show edited draft" }).click();
	await page.getByRole("button", { name: "Approve", exact: true }).click();
	await expect(page.getByRole("button", { name: "Approved" })).toBeVisible();
	await page.getByRole("button", { name: "Copy", exact: true }).click();
	await expect(page.getByRole("status")).toHaveText("Message copied");
	const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
	expect(clipboardText.replaceAll("\r\n", "\n")).toBe(edited);
	expect(
		(await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze())
			.violations,
	).toEqual([]);
	await page.screenshot({ path: testInfo.outputPath("desktop-workspace.png"), fullPage: true });
	await page.getByRole("link", { name: "New message" }).click();
	await expect(messageContext).toBeEmpty();
	expect(errors).toEqual([]);
});

test("supports Arabic RTL and dark theme at 320px and navigates by menu", async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 320, height: 820 });
	await signedWorkspace(page);
	await page.goto("/workspace");
	await page.getByRole("button", { name: "Dark theme" }).click();
	await page.getByRole("button", { name: "واجهة عربية" }).click();
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.getByRole("button", { name: "استخدم مثالًا" }).click();
	await page.getByRole("combobox", { name: "لغة الرسالة" }).click();
	await page.getByRole("option", { name: "العربية" }).click();
	await page.getByRole("button", { name: "خيارات الكتابة" }).click();
	await page.getByRole("combobox", { name: "اللهجة العربية" }).click();
	await page.getByRole("option", { name: "اللهجة السعودية" }).click();
	await page.keyboard.press("Escape");
	await page.getByRole("button", { name: "أنشئ مسودة تجريبية" }).click();
	const draft = page.getByRole("textbox", { name: "محرر المسودة" });
	await expect(draft).toHaveAttribute("dir", "rtl");
	await expect(draft).toHaveValue(/هلا نور.*ABC-123/);
	expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBe(320);
	expect(
		(await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze())
			.violations,
	).toEqual([]);
	await page.screenshot({ path: testInfo.outputPath("mobile-arabic-dark.png"), fullPage: true });
	await page.getByRole("button", { name: "القائمة" }).click();
	await page.getByRole("link", { name: "سجل الرسائل" }).click();
	await expect(page.getByText("سجل الرسائل متوقف")).toBeVisible();
	await page.reload();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("admin and unimplemented private API routes disclose no records", async ({ request }) => {
	const admin = await request.get("/api/v1/platform/admin");
	expect(admin.status()).toBe(401);
	const session = await request.get("/api/v1/me");
	expect(session.status()).toBe(401);
	expect(session.headers()["cache-control"]).toBe("no-store");
	for (const path of ["/api/v1/history", "/api/v1/admin", "/api/v1/samples"]) {
		const response = await request.get(path);
		expect(response.status()).toBe(404);
		expect(response.headers()["cache-control"]).toBe("no-store");
	}
});

test("fits all requested widths and keeps drawer, search and theme controls accessible", async ({
	page,
}, testInfo) => {
	await signedWorkspace(page);
	await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto("/workspace");
	for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
		await page.setViewportSize({ width, height: 820 });
		const content = page.locator("#content");
		await expect(page.getByRole("textbox", { name: "Message context" })).toBeVisible();
		expect(await content.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
		if (width < 768) {
			const trigger = page.getByRole("button", { name: "Open navigation" });
			await trigger.click();
			const drawer = page.getByRole("dialog", { name: "Navigation" });
			await expect(drawer).toBeVisible();
			await page.keyboard.press("Escape");
			await expect(drawer).toBeHidden();
			await expect(trigger).toBeFocused();
		}
		if (width === 390 || width === 1440)
			await page.screenshot({ path: testInfo.outputPath("after-" + width + ".png") });
	}
	const language = page.getByRole("combobox", { name: "Output language" });
	const english = page.getByRole("option", { name: "English" });
	await expect(async () => {
		if (!(await english.isVisible())) await language.press("Enter", { timeout: 1_000 });
		await expect(english).toHaveAttribute("data-state", "checked", { timeout: 500 });
	}).toPass({ timeout: 5_000 });
	await expect(english).toBeFocused();

	await page.keyboard.press("ArrowDown");
	await expect(page.getByRole("option", { name: "العربية" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(language).toHaveText("العربية");
	await expect(language).toBeFocused();
	await page.getByRole("button", { name: "Collapse sidebar" }).click();
	await page.getByRole("button", { name: "Expand sidebar" }).click();
	await page.keyboard.press("Control+k");
	await expect(page.getByRole("dialog", { name: "Search messages" })).toBeVisible();
	await page.keyboard.press("Escape");
	await page.goto("/settings");
	await expect(page.getByText("Requests remaining", { exact: false })).toBeVisible();
	const appearance = page.getByRole("combobox", { name: "Appearance" });
	await appearance.focus();
	await page.keyboard.press("Enter");
	await page.getByRole("option", { name: "System" }).click();
	await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	expect(errors).toEqual([]);
});
