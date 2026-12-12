import type { Page } from "@playwright/test";
import type { Session } from "../../src/shared/account.ts";

export const profile = {
	fullName: "Test Writer",
	jobTitle: "",
	department: "",
	interfaceLanguage: "en",
	outputLanguage: "en",
	styleNotes: "",
	historyEnabled: false,
	learningEnabled: false,
} as const;
export const publicSession: Session = {
	actor: {
		id: "writer-1",
		email: "writer@example.invalid",
		name: "Test Writer",
		photo: null,
		role: "user",
	},
	personalWorkspaceId: "personal-writer-1",
	memberships: [
		{
			orgId: "personal-writer-1",
			organizationName: "Personal workspace",
			role: "member",
			capabilities: { administerOrganization: false },
		},
	],
	profile,
	expiresAt: Date.now() + 3600000,
};

export async function firebaseFixture(page: Page, signedIn: boolean) {
	await page.route("**/api/v1/me/learning?view=profiles", (route) =>
		route.fulfill({ json: { data: { versions: [] } } }),
	);
	await page.route("**/api/v1/me/usage", (route) =>
		route.fulfill({
			json: {
				data: {
					dailyLimit: 15,
					requests: 0,
					completed: 0,
					remaining: 15,
					resetAt: Date.now() + 3600000,
				},
			},
		}),
	);
	await page.route(/\/src\/client\/account\/firebase-auth\.ts(?:\?.*)?$/, (route) =>
		route.fulfill({
			contentType: "application/javascript",
			body: `
		let callback;
		let uid = "browser-test-user";
		let token = "browser-test-token";
		const signedIn = () => sessionStorage.getItem("wlm-fixture") === "yes";
		if (sessionStorage.getItem("wlm-fixture") === null) sessionStorage.setItem("wlm-fixture", "${signedIn ? "yes" : "no"}");
		window.addEventListener("wlm-test-auth-change", ({detail}) => {
			if (detail?.uid) uid = detail.uid;
			token = detail?.token ?? "browser-test-token-renewed";
			callback?.(uid);
		});
		export const watchGoogleSession = (watch) => { callback=watch; queueMicrotask(()=>watch(signedIn()?uid:null)); return ()=>{callback=undefined;}; };
		export const getGoogleToken = async (rejected) => {
			if (!signedIn()) return undefined;
			if (rejected === token) {
				token = "browser-test-token-renewed";
				callback?.(uid);
			}
			return token;
		};
		export const signInGoogle = async () => {sessionStorage.setItem("wlm-fixture","yes");callback?.(uid);};
		export const signOutGoogle = async () => {sessionStorage.setItem("wlm-fixture","no");callback?.(null);};
		export const reauthenticateGoogle = () => Promise.resolve();
		`,
		}),
	);
}

export async function signedWorkspace(page: Page) {
	await firebaseFixture(page, true);
	await page.route("**/api/v1/me", (route) => route.fulfill({ json: { data: publicSession } }));
	await page.route("**/api/v1/me/history", (route) => route.fulfill({ json: { data: [] } }));
	await page.route("**/api/v1/generate", (route) =>
		route.fulfill({ status: 503, json: { error: { code: "AI_UNAVAILABLE" } } }),
	);
}
