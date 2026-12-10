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
	await page.route(/\/src\/client\/account\/firebase-auth\.ts(?:\?.*)?$/, (route) =>
		route.fulfill({
			contentType: "application/javascript",
			body: `
		let callback;
		const signedIn = () => sessionStorage.getItem("wlm-fixture") === "yes";
		if (sessionStorage.getItem("wlm-fixture") === null) sessionStorage.setItem("wlm-fixture", "${signedIn ? "yes" : "no"}");
		export const watchGoogleSession = (watch) => { callback=watch; queueMicrotask(()=>watch(signedIn()?"browser-test-user":null)); return ()=>{callback=undefined;}; };
		export const getGoogleToken = () => Promise.resolve(signedIn()?"browser-test-token":undefined);
		export const signInGoogle = async () => {sessionStorage.setItem("wlm-fixture","yes");callback?.("browser-test-user");};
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
