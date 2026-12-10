import { expect, test } from "@playwright/test";
import type { LearningOverview, LearningRecord } from "../../src/shared/learning.ts";
import { firebaseFixture, profile, publicSession } from "./firebase-fixture.ts";

test("reviews an English correction and shows the approved rule in Style Studio", async ({
	page,
}, info) => {
	await firebaseFixture(page, true);
	await page.route("**/api/v1/me", (route) =>
		route.fulfill({
			json: { data: { ...publicSession, profile: { ...profile, learningEnabled: true } } },
		}),
	);
	const correction: LearningRecord = {
		id: "1027f8a6-f3df-4f93-be24-17cc59f65f47",
		language: "en",
		original: "Please review the revised draft.",
		edited: "please review the revised draft.",
		rule: "lowercase",
		updatedRule: "lowercase",
		status: "pending",
		reason: null,
		createdAt: Date.now(),
	};
	const overview: LearningOverview = {
		enabled: true,
		retentionDays: 30,
		corrections: [],
		versions: [],
		counts: { approved: 0, pending: 0, accepted: 0, rejected: 0, active: 0 },
	};
	await page.route("**/api/v1/generate", (route) =>
		route.fulfill({
			contentType: "application/x-ndjson",
			body: JSON.stringify({ message: correction.original, saved: false }) + "\n",
		}),
	);
	await page.route("**/api/v1/me/learning*", (route) => {
		if (route.request().method() === "POST") {
			const body = route.request().postDataJSON();
			if (body.action === "analyze") {
				expect(body).toMatchObject({
					language: "en",
					original: correction.original,
					edited: correction.edited,
					consent: true,
				});
				correction.id = body.id;
				overview.corrections.push(correction);
				overview.counts = { ...overview.counts, approved: 1, pending: 1 };
				return route.fulfill({ json: { data: { status: "pending" } } });
			}
			expect(route.request().postDataJSON()).toEqual({
				action: "accept",
				id: correction.id,
				revision: 0,
			});
			correction.status = "accepted";
			overview.counts = { ...overview.counts, pending: 0, accepted: 1, active: 1 };
			overview.versions.push({
				language: "en",
				revision: 1,
				rules: ["lowercase"],
				correctionId: correction.id,
				createdAt: Date.now(),
			});
			return route.fulfill({ json: { data: { updated: true } } });
		}
		return route.fulfill({ json: { data: overview } });
	});
	await page.goto("/");
	await page.getByLabel("Message context").fill("Ask the team to review the draft.");
	await page.getByRole("button", { name: "Generate draft" }).click();
	const editor = page.getByLabel("Draft editor");
	await expect(editor).toHaveValue(correction.original);
	await editor.fill(correction.edited);
	await page.getByRole("button", { name: "Learn from this correction" }).click();
	await expect(page.getByRole("status").filter({ hasText: "Correction submitted" })).toBeVisible();
	await page.getByRole("link", { name: "Learning Center", exact: true }).click();
	await page.getByText("View evidence").click();
	await expect(
		page.getByRole("article").getByText(correction.edited, { exact: true }),
	).toBeVisible();
	await page.screenshot({ path: info.outputPath("learning-review.png"), fullPage: true });
	await page.getByRole("button", { name: "Accept", exact: true }).click();
	await expect(page.getByText("No suggestions to review.")).toBeVisible();
	await page.getByRole("link", { name: "Style Studio" }).click();
	await expect(
		page.getByText("Prefer lowercase sentence openings", { exact: false }),
	).toBeVisible();
	await page.screenshot({ path: info.outputPath("learned-preferences.png"), fullPage: true });
});
