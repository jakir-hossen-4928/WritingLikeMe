import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { signedWorkspace } from "./firebase-fixture.ts";

test("validates form, edits an example, and copies the approved draft", async ({
	page,
	context,
}, testInfo) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.setViewportSize({ width: 1920, height: 900 });
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await signedWorkspace(page);
	await page.goto("/");
	expect(await page.locator(".app-shell").boundingBox()).toEqual({
		x: 0,
		y: 0,
		width: 1920,
		height: 900,
	});
	expect(
		(await page.getByRole("region", { name: "Your message" }).boundingBox())?.width,
	).toBeGreaterThan(1600);
	await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeDisabled();
	await page.getByRole("button", { name: "Generate draft", exact: true }).click();
	await expect(page.getByRole("alert")).toHaveText("Enter the context for your message.");
	const messageContext = page.getByRole("textbox", { name: "Message context" });
	await expect(messageContext).toBeFocused();
	await expect(page.getByLabel("Output language")).toHaveValue("en");
	const composer = await messageContext.boundingBox();
	const messagePanel = await page.getByRole("region", { name: "Your message" }).boundingBox();
	expect(messagePanel?.y).toBeGreaterThan((composer?.y ?? 0) + (composer?.height ?? 0));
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
	await page.getByRole("button", { name: "View original" }).click();
	await expect(page.getByRole("textbox", { name: "Original sample" })).toHaveValue(full);
	await page.getByRole("button", { name: "Show edited draft" }).click();
	await page.getByRole("button", { name: "Approve", exact: true }).click();
	await expect(page.getByRole("button", { name: "Approved" })).toBeVisible();
	await page.getByRole("button", { name: "Copy", exact: true }).click();
	await expect(page.getByRole("status")).toHaveText("Draft copied");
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
	await page.goto("/");
	await page.getByRole("button", { name: "Dark theme" }).click();
	await page.getByRole("button", { name: "واجهة عربية" }).click();
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(page.locator("html")).toHaveAttribute("lang", "ar");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.getByRole("button", { name: "استخدم مثالًا" }).click();
	await page.getByLabel("لغة الرسالة").selectOption("ar");
	await page.getByLabel("اللهجة العربية").selectOption("sa");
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
