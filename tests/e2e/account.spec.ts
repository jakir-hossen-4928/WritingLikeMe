import { expect, test } from "@playwright/test";
import type { Session } from "../../src/shared/account.ts";
import { firebaseFixture, profile, publicSession } from "./firebase-fixture.ts";

test("renders responsive public Google sign-in and policies in English and Arabic", async ({
	page,
}, info) => {
	await firebaseFixture(page, false);
	await page.goto("/login");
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
	let holdValidation = false;
	let releaseValidation: (() => void) | undefined;
	await page.route("**/api/v1/me", async (route) => {
		expect(route.request().headers().authorization).toBe("Bearer browser-test-token");
		const snapshot = session;
		if (holdValidation) {
			holdValidation = false;
			await new Promise<void>((resolve) => (releaseValidation = resolve));
		}
		return route.fulfill({ json: { data: snapshot } });
	});
	await page.route("**/api/v1/me/profile", async (route) => {
		expect(route.request().postDataJSON()).toMatchObject(updatedProfile);
		session = { ...session, profile: updatedProfile };
		await route.fulfill({ json: { data: { saved: true } } });
		releaseValidation?.();
	});
	await page.goto("/");
	await page.getByRole("main").getByRole("link", { name: "Get started", exact: true }).click();
	await expect(page).toHaveURL(/\/login$/);
	await page.getByRole("button", { name: "Continue with Google" }).click();
	await expect(page).toHaveURL(/\/onboarding$/);
	await expect(page.getByLabel("Full name")).toHaveValue("Test Writer");
	await expect(page.getByLabel("Department")).toHaveCount(0);
	await expect(page.getByRole("heading", { name: "Google Gemini" })).toBeVisible();
	await expect(page.getByLabel("Gemini API key", { exact: true })).toBeDisabled();
	await page.getByLabel("Writing style preferences").fill(styleNotes);
	await page.screenshot({ path: info.outputPath("personal-onboarding.png"), fullPage: true });
	holdValidation = true;
	await page.evaluate(() => window.dispatchEvent(new Event("online")));
	await expect.poll(() => Boolean(releaseValidation)).toBe(true);
	await page.getByRole("button", { name: "Save profile" }).click();
	await expect(page).toHaveURL(/\/workspace$/);
	await page.reload();
	await expect(page.getByRole("heading", { name: "What would you like to write?" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Administration" })).toHaveCount(0);
	await page.getByRole("link", { name: "Style Studio" }).click();
	await expect(page.getByRole("heading", { name: "Writing profile" })).toBeVisible();
	await expect(page.getByText(styleNotes, { exact: true })).toBeVisible();
	await page.getByRole("link", { name: "Edit writing style preferences" }).click();
	await expect(page).toHaveURL(/#writing-style-notes$/);
	await expect(page.getByLabel("Writing style preferences")).toHaveValue(styleNotes);
	await page.getByLabel("Account", { exact: true }).click();
	await page.getByRole("menuitem", { name: "Sign out" }).click();
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole("heading", { name: "AI that writes like you." })).toBeVisible();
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
	await expect(page.locator(".summary-metrics")).toContainText("Suspended");
	await expect(page.locator(".summary-metrics dd")).toHaveText(["2", "1", "1"]);
	await page.screenshot({ path: info.outputPath("platform-admin.png") });
});

test("preserves unsent text and dropdowns through outage and silent token recovery", async ({
	page,
}) => {
	await firebaseFixture(page, true);
	const tokens: (string | undefined)[] = [];
	const expiresAt = Date.now() + 1_800;
	let status: "ready" | "offline" | "expired" | "revoked" = "ready";
	await page.route("**/api/v1/me", (route) => {
		const token = route.request().headers().authorization;
		tokens.push(token);
		if (status === "offline") return route.abort("internetdisconnected");
		if (status === "revoked" || (status === "expired" && token === "Bearer browser-test-token"))
			return route.fulfill({ status: 401, json: { error: { code: "INVALID_TOKEN" } } });
		return route.fulfill({
			json: {
				data: {
					...publicSession,
					expiresAt: status === "ready" ? expiresAt : Date.now() + 360_000,
				},
			},
		});
	});
	let documentRequests = 0;
	page.on("request", (request) => {
		if (request.resourceType() === "document") documentRequests++;
	});
	await page.goto("/workspace");
	const context = page.getByLabel("Message context");
	const unsent = "Keep every character in this unsent draft. ".repeat(50);
	await context.fill(unsent);
	await context.evaluate((field) => field.setAttribute("data-original-field", "yes"));

	status = "offline";
	await page.evaluate(() => window.dispatchEvent(new Event("online")));
	await expect.poll(() => tokens.length).toBe(2);
	await expect.poll(() => Date.now()).toBeGreaterThan(expiresAt);
	await expect(context).toHaveValue(unsent);
	await expect(context).toHaveAttribute("data-original-field", "yes");

	await page.getByRole("combobox", { name: "Output language" }).press("Enter");
	const option = page.getByRole("option", { name: "English" });
	await expect(option).toBeVisible();
	status = "expired";
	const recovered = page.waitForResponse(
		(response) => response.url().endsWith("/api/v1/me") && response.ok(),
	);
	await page.evaluate(() => {
		document.dispatchEvent(new Event("visibilitychange"));
		window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
	});
	await recovered;
	expect(tokens.slice(-2)).toEqual([
		"Bearer browser-test-token",
		"Bearer browser-test-token-renewed",
	]);
	await expect(option).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(context).toHaveValue(unsent);
	await expect(context).toHaveAttribute("data-original-field", "yes");

	status = "revoked";
	await page.evaluate(() => window.dispatchEvent(new Event("online")));
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole("status").filter({ hasText: "Your session ended" })).toBeVisible();
	await expect(context).toHaveCount(0);
	expect(documentRequests).toBe(1);
});

test("never retries a generation write and discards the draft on account switch", async ({
	page,
}) => {
	await firebaseFixture(page, true);
	let otherAccount = false;
	let generationCalls = 0;
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: {
				data: otherAccount
					? {
							...publicSession,
							actor: { ...publicSession.actor, id: "writer-2", email: "other@example.invalid" },
							personalWorkspaceId: "personal-writer-2",
						}
					: publicSession,
			},
		}),
	);
	await page.route("**/api/v1/generate", (route) => {
		generationCalls++;
		return route.fulfill({ status: 401, json: { error: { code: "INVALID_TOKEN" } } });
	});
	await page.goto("/workspace");
	const context = page.getByLabel("Message context");
	await context.fill("Do not send this request twice.");
	await page.getByRole("button", { name: "Generate draft" }).click();
	await expect(page.getByRole("button", { name: "Generate draft" })).toBeEnabled();
	expect(generationCalls).toBe(1);
	await expect(context).toHaveValue("Do not send this request twice.");

	otherAccount = true;
	await page.evaluate(() =>
		window.dispatchEvent(
			new CustomEvent("wlm-test-auth-change", { detail: { uid: "other-user" } }),
		),
	);
	await expect(context).toHaveValue("");
	await expect(page).toHaveURL(/\/workspace$/);
});

test("keeps a dirty profile on resume and signs out a suspended account", async ({ page }) => {
	await firebaseFixture(page, true);
	let suspended = false;
	let serverName: string = profile.fullName;
	await page.route("**/api/v1/me", (route) =>
		suspended
			? route.fulfill({ status: 403, json: { error: { code: "ACCOUNT_SUSPENDED" } } })
			: route.fulfill({
					json: { data: { ...publicSession, profile: { ...profile, fullName: serverName } } },
				}),
	);
	await page.goto("/account");
	const name = page.getByLabel("Full name");
	await name.fill("Unsaved local profile name");
	const otherTab = await page.context().newPage();
	await otherTab.goto("about:blank");
	await page.bringToFront();
	serverName = "Server metadata changed";
	const resuming = page.waitForResponse("**/api/v1/me");
	await page.evaluate(() =>
		window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
	);
	expect((await resuming).status()).toBe(200);
	await expect(name).toHaveValue("Unsaved local profile name");
	await otherTab.close();

	suspended = true;
	await page.evaluate(() => window.dispatchEvent(new Event("online")));
	await expect(page).toHaveURL(/\/$/);
	await expect(
		page.getByRole("status").filter({ hasText: "Your account was suspended" }),
	).toBeVisible();
	await expect(name).toHaveCount(0);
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
			json: {
				data: [
					{
						id: "older",
						input: "Ask Noor to review the checklist.",
						text: "Earlier draft",
						createdAt: createdAt - 50,
					},
				],
			},
		});
	});
	await page.goto("/history");
	await expect(page.getByRole("main").getByText("Draft 0", { exact: true })).toBeVisible();
	await page.getByRole("button", { name: "Search messages" }).click();
	await page.getByRole("searchbox", { name: "Search history" }).fill("review the checklist");
	await page
		.getByRole("dialog", { name: "Search messages" })
		.getByRole("button", { name: "Earlier draft" })
		.click();
	const saved = page.getByRole("dialog", { name: "Saved draft" });
	await expect(saved).toContainText("Earlier draft");
	await expect(saved).toContainText("Ask Noor to review the checklist.");
	await expect(saved.getByRole("heading", { name: "Your input" })).toBeVisible();
	await page.keyboard.press("Escape");
	await page.getByRole("button", { name: "Load older drafts" }).click();
	await expect(page.getByText("Earlier draft", { exact: true })).toBeVisible();
	await expect(page.getByRole("main").getByText("Draft 0", { exact: true })).toBeVisible();
	await expect(page.getByRole("button", { name: "Load older drafts" })).toHaveCount(0);
	const older = page.getByRole("article").filter({ hasText: "Earlier draft" });
	await older.getByRole("button", { name: "Delete draft" }).click();
	await page.getByRole("button", { name: "Cancel" }).click();
	expect(deletions).toEqual([]);
	await older.getByRole("button", { name: "Delete draft" }).click();
	await page.getByRole("button", { name: "Confirm deletion" }).click();
	await expect(older).toHaveCount(0);
	await expect(page.getByRole("main").getByText("Draft 0", { exact: true })).toBeVisible();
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
	await page.getByRole("button", { name: "Writing options" }).click();
	await page.getByRole("combobox", { name: "AI provider" }).click();
	await page.getByRole("option", { name: "Google Gemini" }).click();
	await page.keyboard.press("Escape");
	await page.getByLabel("Message context").fill("Ask the client to check the report.");
	const started = performance.now();
	await page.getByRole("button", { name: "Generate draft" }).click();
	const editor = page.getByLabel("Draft editor");
	await expect(editor).toHaveValue("Draft from");
	await expect(editor).not.toBeEditable();
	const streamingEditor = await editor.elementHandle();
	const previewMs = Math.round(performance.now() - started);
	const refreshDuringStream = page.waitForResponse("**/api/v1/me");
	await page.evaluate(() => window.dispatchEvent(new CustomEvent("wlm-test-auth-change")));
	expect((await refreshDuringStream).status()).toBe(200);
	await expect(editor).toHaveValue("Draft from");
	await expect(page.getByRole("button", { name: "Stop generating" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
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
	const stop = page.getByRole("button", { name: "Stop generating" });
	const initialEditorBox = await editor.boundingBox();
	const initialStopBox = await stop.boundingBox();
	await page.evaluate(() => window.dispatchEvent(new Event("extend-test-draft")));
	await expect(editor).toHaveValue(/A longer line of draft text/);
	expect(await editor.boundingBox()).toEqual(initialEditorBox);
	expect(await stop.boundingBox()).toEqual(initialStopBox);
	await page.getByRole("button", { name: "Stop generating" }).click();
	await expect(page.getByText("Incomplete draft. You can retry.", { exact: true })).toBeVisible();
	await expect(editor).toHaveValue(/A longer line of draft text/);
	await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
	await page.getByRole("button", { name: "More message actions" }).click();
	await page.getByRole("menuitem", { name: "Return to completed draft" }).click();
	await expect(page.getByLabel("Draft editor")).toHaveValue("Draft from Gemini.");
	await page.goto("/account");
	await page.getByRole("button", { name: "Remove key" }).click();
	await expect(page.getByRole("button", { name: "Remove key" })).toHaveCount(0);
});
