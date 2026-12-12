import { afterEach, expect, test, vi } from "vitest";
import { getGoogleToken } from "../../../src/client/account/firebase-auth.ts";

const { client, getIdToken } = vi.hoisted(() => {
	const getIdToken = vi.fn<(force?: boolean) => Promise<string>>();
	const client = { currentUser: { getIdToken }, authStateReady: async () => {} };
	return { client, getIdToken };
});

vi.mock("firebase/app", () => ({ getApps: () => [{ name: "writinglikeme" }] }));
vi.mock("firebase/auth", () => ({ getAuth: () => client }));

afterEach(() => vi.unstubAllEnvs());

test("shares a forced renewal and reuses the renewed token for late rejections", async () => {
	vi.stubEnv("VITE_FIREBASE_API_KEY", "test-key");
	vi.stubEnv("VITE_FIREBASE_AUTH_DOMAIN", "example.invalid");
	vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "writinglikeme-contributor-test");
	vi.stubEnv("VITE_FIREBASE_APP_ID", "test-app");
	let token = "old";
	let complete = () => {};
	getIdToken.mockImplementation((force) =>
		force
			? new Promise((resolve) => {
					complete = () => resolve((token = "new"));
				})
			: Promise.resolve(token),
	);

	const first = getGoogleToken("old");
	const second = getGoogleToken("old");
	await vi.waitFor(() => expect(getIdToken).toHaveBeenCalledWith(true));
	const concurrentRead = getGoogleToken();
	complete();
	await expect(Promise.all([first, second, concurrentRead])).resolves.toEqual([
		"new",
		"new",
		"new",
	]);
	await expect(getGoogleToken("old")).resolves.toBe("new");
	expect(getIdToken.mock.calls.filter(([force]) => force)).toHaveLength(1);
});
