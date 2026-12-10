import { expect, test } from "@playwright/test";
import type { Session } from "../../src/shared/account.ts";
import { firebaseFixture, profile, publicSession } from "./firebase-fixture.ts";

test("renders responsive public Google sign-in and policies in English and Arabic", async ({
	page,
}, info) => {
	await firebaseFixture(page, false);
	await page.goto("/sign-in");
	await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Privacy Policy" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Terms of Service" })).toBeVisible();
	await expect(page.locator("input[type=password],input[autocomplete=one-time-code]")).toHaveCount(
		0,
	);
	await page.screenshot({ path: info.outputPath("google-sign-in.png") });
	await page.setViewportSize({ width: 375, height: 800 });
	await page.getByRole("button", { name: "واجهة عربية" }).click();
	await expect(page.getByRole("button", { name: "تابع باستخدام Google" })).toBeVisible();
	await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
	expect(await page.locator("body").evaluate((body) => body.scrollWidth)).toBe(375);
	await page.screenshot({ path: info.outputPath("google-sign-in-mobile-ar.png") });
	await page.getByRole("link", { name: "سياسة الخصوصية" }).click();
	await expect(page.getByRole("heading", { name: "سياسة الخصوصية" })).toBeVisible();
});

test("onboards a first-time Google user, restores the session on reload and signs out", async ({
	page,
}, info) => {
	await firebaseFixture(page, false);
	let session: Session = { ...publicSession, profile: null };
	const styleNotes =
		"### English\n" + "- Use concise, conversational language.\n".repeat(20).trim();
	const updatedProfile = { ...profile, styleNotes };
	await page.route("**/api/v1/me", (route) => {
		expect(route.request().headers().authorization).toBe("Bearer browser-test-token");
		return route.fulfill({ json: { data: session } });
	});
	await page.route("**/api/v1/me/profile", (route) => {
		expect(route.request().postDataJSON()).toMatchObject(updatedProfile);
		session = { ...session, profile: updatedProfile };
		return route.fulfill({ json: { data: { saved: true } } });
	});
	await page.goto("/");
	await page.getByRole("button", { name: "Continue with Google" }).click();
	await page.getByRole("link", { name: "Continue setup" }).click();
	await expect(page.getByLabel("Full name")).toHaveValue("Test Writer");
	await expect(page.getByLabel("Department")).toHaveCount(0);
	await expect(page.getByRole("heading", { name: "Google Gemini" })).toBeVisible();
	await expect(page.getByLabel("Gemini API key", { exact: true })).toBeDisabled();
	await page.getByLabel("Writing style preferences").fill(styleNotes);
	await page.screenshot({ path: info.outputPath("personal-onboarding.png"), fullPage: true });
	await page.getByRole("button", { name: "Save profile" }).click();
	await expect(page.getByRole("status").filter({ hasText: "Profile saved" })).toBeVisible();
	await page.getByRole("link", { name: "Open workspace" }).click();
	await page.reload();
	await expect(page.getByRole("heading", { name: "What do you want to say?" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Administration" })).toHaveCount(0);
	await page.getByRole("link", { name: "Style Studio" }).click();
	await expect(page.getByRole("heading", { name: "Writing profile" })).toBeVisible();
	await expect(page.getByText(styleNotes, { exact: true })).toBeVisible();
	await page.getByRole("link", { name: "Edit writing style preferences" }).click();
	await expect(page.getByLabel("Writing style preferences")).toHaveValue(styleNotes);
	await page.getByLabel("Account", { exact: true }).click();
	await page.getByRole("button", { name: "Sign out" }).click();
	await expect(page).toHaveURL(/\/sign-in$/);
	await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});

test("loads the platform dashboard for an administrator", async ({ page }, info) => {
	await firebaseFixture(page, true);
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: { data: { ...publicSession, actor: { ...publicSession.actor, role: "admin" } } },
		}),
	);
	await page.route("**/api/v1/platform/admin?*", (route) =>
		route.fulfill({
			json: {
				data: {
					users: [],
					audit: [],
					totals: { total: 2, active: 1, suspended: 1 },
					usage: { attempts: 0, successful: 0 },
					database: "ok",
					aiConfigured: false,
				},
			},
		}),
	);
	await page.goto("/admin");
	await expect(page.getByRole("heading", { name: "Platform administration" })).toBeVisible();
	await expect(page.getByText("Total 2 · Active 1 · Suspended 1")).toBeVisible();
	await page.screenshot({ path: info.outputPath("platform-admin.png") });
});

test("keeps the workspace mounted during background session checks", async ({ page }) => {
	await firebaseFixture(page, true);
	let status = 200;
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			status,
			json:
				status === 200
					? { data: publicSession }
					: { error: { code: status === 503 ? "SERVICE_UNAVAILABLE" : "INVALID_TOKEN" } },
		}),
	);
	await page.goto("/");
	const context = page.getByLabel("Message context");
	await context.fill("Keep this unsent text in the workspace.");
	await context.evaluate((field) => field.setAttribute("data-original-field", "yes"));

	status = 503;
	const failedCheck = page.waitForResponse("**/api/v1/me");
	await page.evaluate(() => window.dispatchEvent(new Event("focus")));
	expect((await failedCheck).status()).toBe(503);
	await expect(context).toHaveValue("Keep this unsent text in the workspace.");
	await expect(context).toHaveAttribute("data-original-field", "yes");

	status = 200;
	const restoredCheck = page.waitForResponse("**/api/v1/me");
	await page.evaluate(() =>
		window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
	);
	expect((await restoredCheck).status()).toBe(200);
	await expect(context).toHaveAttribute("data-original-field", "yes");

	status = 401;
	const invalidCheck = page.waitForResponse("**/api/v1/me");
	await page.evaluate(() => window.dispatchEvent(new Event("focus")));
	expect((await invalidCheck).status()).toBe(401);
	await expect(page.getByRole("heading", { name: "Your session has expired" })).toBeVisible();
	await expect(context).toHaveCount(0);
});

test("loads older automatically saved drafts in message history", async ({ page }) => {
	await firebaseFixture(page, true);
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: { data: { ...publicSession, profile: { ...profile, historyEnabled: true } } },
		}),
	);
	const createdAt = Date.UTC(2026, 11, 10);
	const records = Array.from({ length: 50 }, (_, i) => ({
		id: `draft-${i}`,
		text: `Draft ${i}`,
		createdAt: createdAt - i,
	}));
	const deletions: unknown[] = [];
	await page.route("**/api/v1/me/history**", (route) => {
		if (route.request().method() === "DELETE") {
			deletions.push(route.request().postDataJSON());
			return route.fulfill({ json: { data: { deleted: 1 } } });
		}
		const before = new URL(route.request().url()).searchParams.get("before");
		if (before === null) return route.fulfill({ json: { data: records } });
		expect(before).toBe(`${createdAt - 49}:draft-49`);
		return route.fulfill({
			json: { data: [{ id: "older", text: "Earlier draft", createdAt: createdAt - 50 }] },
		});
	});
	await page.goto("/history");
	await expect(page.getByText("Draft 0", { exact: true })).toBeVisible();
	await page.getByRole("button", { name: "Load older drafts" }).click();
	await expect(page.getByText("Earlier draft", { exact: true })).toBeVisible();
	await expect(page.getByText("Draft 0", { exact: true })).toBeVisible();
	await expect(page.getByRole("button", { name: "Load older drafts" })).toHaveCount(0);
	const older = page.getByRole("article").filter({ hasText: "Earlier draft" });
	await older.getByRole("button", { name: "Delete draft" }).click();
	await page.getByRole("button", { name: "Cancel" }).click();
	expect(deletions).toEqual([]);
	await older.getByRole("button", { name: "Delete draft" }).click();
	await page.getByRole("button", { name: "Confirm deletion" }).click();
	await expect(older).toHaveCount(0);
	await expect(page.getByText("Draft 0", { exact: true })).toBeVisible();
	await page.getByRole("button", { name: "Clear history" }).click();
	await page.getByRole("button", { name: "Confirm deletion" }).click();
	await expect(page.getByText("No saved drafts.")).toBeVisible();
	expect(deletions).toEqual([{ id: "older" }, { all: true }]);
});

test("saves a personal Gemini key and selects Gemini for a draft", async ({ page }, info) => {
	await firebaseFixture(page, true);
	let geminiAvailable = false;
	const apiKey = "AQ.synthetic_gemini_key_for_browser_test";
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: { data: { ...publicSession, geminiKeyStorageEnabled: true, geminiAvailable } },
		}),
	);
	await page.route("**/api/v1/me/gemini-key", (route) => {
		geminiAvailable = route.request().method() === "PUT";
		if (geminiAvailable) expect(route.request().postDataJSON()).toEqual({ apiKey });
		return route.fulfill({ json: { data: { configured: geminiAvailable } } });
	});
	await page.addInitScript(() => {
		const fetchOriginal = window.fetch;
		window.fetch = async (input, init) => {
			if (input !== "/api/v1/generate") return fetchOriginal(input, init);
			if (typeof init?.body !== "string") throw new Error("Expected a JSON draft request");
			const data = JSON.parse(init.body);
			if (data.provider !== "gemini") throw new Error("Expected Gemini");
			const encoder = new TextEncoder();
			const body = new ReadableStream({
				start(controller) {
					controller.enqueue(encoder.encode('{"preview":"Draft from"}\n'));
					window.addEventListener(
						"extend-test-draft",
						() => {
							controller.enqueue(
								encoder.encode(
									JSON.stringify({
										preview: "Draft from\n" + "A longer line of draft text.\n".repeat(20),
									}) + "\n",
								),
							);
						},
						{ once: true, signal: init?.signal ?? undefined },
					);
					window.addEventListener(
						"complete-test-draft",
						() => {
							controller.enqueue(
								encoder.encode('{"message":"Draft from Gemini.","saved":false}\n'),
							);
							controller.close();
						},
						{ once: true, signal: init?.signal ?? undefined },
					);
					init?.signal?.addEventListener(
						"abort",
						() => controller.error(new DOMException("Aborted", "AbortError")),
						{ once: true },
					);
				},
			});
			return new Response(body, { headers: { "content-type": "application/x-ndjson" } });
		};
	});

	await page.goto("/account");
	const keyInput = page.getByLabel("Gemini API key", { exact: true });
	await expect(keyInput).toHaveAttribute("type", "password");
	await keyInput.fill("https://aistudio.google.com/apikey");
	await page.getByRole("button", { name: "Save key" }).click();
	await expect(page.getByRole("alert")).toContainText("Paste only the API key");
	await keyInput.fill(" " + apiKey.slice(0, 12) + " " + apiKey.slice(12) + " ");
	await expect(keyInput).toHaveValue(apiKey);
	await page.getByRole("button", { name: "Show API key" }).click();
	await expect(keyInput).toHaveAttribute("type", "text");
	await page.getByRole("button", { name: "Hide API key" }).click();
	await expect(keyInput).toHaveAttribute("type", "password");
	await page.getByRole("button", { name: "Save key" }).click();
	await expect(page.getByText("API key saved", { exact: true })).toBeVisible();
	await expect(keyInput).toHaveValue("");
	await page.getByRole("link", { name: "Open workspace" }).click();
	await page.getByLabel("AI provider").selectOption("gemini");
	await page.getByLabel("Message context").fill("Ask the client to check the report.");
	const started = performance.now();
	await page.getByRole("button", { name: "Generate draft" }).click();
	const editor = page.getByLabel("Draft editor");
	await expect(editor).toHaveValue("Draft from");
	await expect(editor).not.toBeEditable();
	const streamingEditor = await editor.elementHandle();
	const previewMs = Math.round(performance.now() - started);
	await expect(page.getByRole("button", { name: "Approve" })).toBeDisabled();
	await page.screenshot({ path: info.outputPath("streaming-desktop.png") });
	await page.evaluate(() => window.dispatchEvent(new Event("complete-test-draft")));
	await expect(page.getByLabel("Draft editor")).toHaveValue("Draft from Gemini.");
	await expect(editor).toBeEditable();
	expect(await editor.evaluate((current, initial) => current === initial, streamingEditor)).toBe(
		true,
	);
	await expect(page.getByRole("button", { name: "Approve" })).toBeEnabled();
	await page.setViewportSize({ width: 375, height: 800 });
	const mobileStarted = performance.now();
	await page.getByRole("button", { name: "Generate draft" }).click();
	await expect(editor).toHaveValue("Draft from");
	console.log(
		`Fixture time to visible preview: desktop ${previewMs}ms, mobile ${Math.round(performance.now() - mobileStarted)}ms`,
	);
	await page.screenshot({ path: info.outputPath("streaming-mobile.png") });
	const approve = page.getByRole("button", { name: "Approve" });
	const initialEditorBox = await editor.boundingBox();
	const initialApproveBox = await approve.boundingBox();
	await page.evaluate(() => window.dispatchEvent(new Event("extend-test-draft")));
	await expect(editor).toHaveValue(/A longer line of draft text/);
	expect(await editor.boundingBox()).toEqual(initialEditorBox);
	expect(await approve.boundingBox()).toEqual(initialApproveBox);
	await page.getByRole("button", { name: "Stop generating" }).click();
	await expect(page.getByText("Incomplete draft", { exact: true })).toBeVisible();
	await expect(editor).toHaveValue(/A longer line of draft text/);
	await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
	await page.getByRole("button", { name: "View original" }).click();
	await expect(page.getByLabel("Draft editor")).toHaveValue("Draft from Gemini.");
	await page.goto("/account");
	await page.getByRole("button", { name: "Remove key" }).click();
	await expect(page.getByRole("button", { name: "Remove key" })).toHaveCount(0);
});
