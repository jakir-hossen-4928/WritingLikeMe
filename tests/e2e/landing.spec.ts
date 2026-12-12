import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { firebaseFixture, signedWorkspace } from "./firebase-fixture.ts";

test("serves indexable public content and keeps private responses out of indexing", async ({
	request,
}) => {
	const landing = await request.get("/");
	const html = await landing.text();
	expect(landing.status()).toBe(200);
	expect(landing.headers()["x-robots-tag"]).toBeUndefined();
	expect(html).toContain("WritingLikeMe — AI That Writes Like You");
	expect(html).toContain(
		'rel="canonical" href="https://writinglikeme-prod.almukhtaritech-sa.workers.dev/"',
	);
	expect(html).toContain("application/ld+json");
	expect(html).toContain("Get started with Google");
	expect(html).toContain("og:image");
	const workspace = await request.get("/workspace");
	expect(workspace.headers()["x-robots-tag"]).toContain("noindex");
	expect(await workspace.text()).not.toContain("Message context");
	for (const path of ["/login", "/account", "/admin", "/history"]) {
		expect((await request.get(path)).headers()["x-robots-tag"]).toContain("noindex");
	}
	expect((await request.get("/api/v1/me")).status()).toBe(401);
	expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /api/");
	expect(await (await request.get("/sitemap.xml")).text()).toContain(
		"https://writinglikeme-prod.almukhtaritech-sa.workers.dev/",
	);
});

test("offers accessible demos, navigation and appearance at all requested widths", async ({
	page,
}, info) => {
	await firebaseFixture(page, false);
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
	await page.setViewportSize({ width: 1440, height: 960 });
	await page.goto("/");
	await expect(page.getByRole("heading", { name: "AI that writes like you." })).toBeVisible();
	await page.screenshot({ path: info.outputPath("landing-desktop.png"), fullPage: true });
	for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
		await page.setViewportSize({ width, height: 875 });
		expect(await page.locator("body").evaluate((el) => el.scrollWidth), `width ${width}`).toBe(
			width,
		);
	}
	await page
		.getByRole("group", { name: "Demo language" })
		.getByRole("button", { name: "العربية" })
		.click();
	await expect(page.locator(".voice-personal p")).toHaveAttribute("lang", "ar");
	await expect(page.locator(".voice-personal p")).toContainText("خلصنا المشروع");
	await page.getByRole("button", { name: "বাংলা" }).click();
	await expect(page.locator(".voice-personal p")).toHaveAttribute("lang", "bn");
	await page
		.getByRole("group", { name: "Product screens" })
		.getByRole("button", { name: "Learning Center" })
		.click();
	const screenshot = page.getByRole("img", {
		name: "Learning Center screen with illustrative data",
	});
	await expect(screenshot).toBeVisible();
	await screenshot.scrollIntoViewIfNeeded();
	await expect
		.poll(() => screenshot.evaluate((el) => (el as HTMLImageElement).naturalWidth))
		.toBeGreaterThan(0);
	await page
		.locator("summary")
		.filter({ hasText: "Do I need to provide writing samples?" })
		.click();
	await expect(page.getByText("Samples are optional.", { exact: false })).toBeVisible();
	expect(
		(
			await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
		).violations.map((v) => v.id),
	).toEqual([]);
	await page.setViewportSize({ width: 390, height: 850 });
	await expect(page.getByRole("combobox", { name: "Appearance" })).toHaveCount(0);
	await page.getByRole("button", { name: "Switch to dark mode" }).press("Enter");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.getByRole("button", { name: "Switch to light mode" }).click();
	await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
	await page.getByRole("button", { name: "Switch to dark mode" }).click();
	await page.getByRole("button", { name: "واجهة عربية" }).click();
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
	await page.locator(".voice-languages").getByRole("button", { name: "العربية" }).click();
	await page.evaluate(() => window.scrollTo(0, 0));
	await page.screenshot({
		path: info.outputPath("landing-mobile-arabic-dark.png"),
		fullPage: true,
	});
	const trigger = page.getByRole("button", { name: "افتح القائمة" });
	await trigger.click();
	const menu = page.getByRole("dialog", { name: "التنقل" });
	await expect(menu).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(trigger).toBeFocused();
	await trigger.click();
	await menu.getByRole("link", { name: "الأسئلة الشائعة" }).click();
	await expect(page).toHaveURL(/#faq$/);
	await expect(menu).toBeHidden();
	expect(errors).toEqual([]);
});

test("takes guests to sign-in and returning users directly to the workspace", async ({ page }) => {
	await firebaseFixture(page, false);
	await page.goto("/workspace");
	await expect(page).toHaveURL(/\/login$/);
	await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
	await expect(page.getByRole("textbox", { name: "Message context" })).toHaveCount(0);
	await signedWorkspace(page);
	await page.evaluate(() => sessionStorage.setItem("wlm-fixture", "yes"));
	await page.goto("/");
	await expect(page).toHaveURL(/\/workspace$/);
	await expect(page.getByRole("textbox", { name: "Message context" })).toBeVisible();
	await page.reload();
	await expect(page.getByRole("textbox", { name: "Message context" })).toBeVisible();
});
