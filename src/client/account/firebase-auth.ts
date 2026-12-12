import { getApps, initializeApp } from "firebase/app";
import {
	browserLocalPersistence,
	browserPopupRedirectResolver,
	getAuth,
	GoogleAuthProvider,
	initializeAuth,
	onIdTokenChanged,
	reauthenticateWithPopup,
	signInWithPopup,
	signOut,
	type User,
} from "firebase/auth";

const refreshes = new WeakMap<User, Promise<string>>();
const tokenReads = new WeakMap<User, Promise<string>>();

function auth() {
	const config = {
		apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
		authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
		projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
		appId: import.meta.env.VITE_FIREBASE_APP_ID,
		messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
	};
	if (
		!config.apiKey ||
		!config.authDomain ||
		config.projectId !== "writinglikeme-inventortech" ||
		!config.appId
	)
		throw new Error("Firebase Auth configuration is incomplete");
	const existing = getApps().find((app) => app.name === "writinglikeme");
	return existing
		? getAuth(existing)
		: initializeAuth(initializeApp(config, "writinglikeme"), {
				persistence: browserLocalPersistence,
				popupRedirectResolver: browserPopupRedirectResolver,
			});
}

export function watchGoogleSession(watch: (uid: string | null) => void, failure: () => void) {
	return onIdTokenChanged(auth(), (user) => watch(user?.uid ?? null), failure);
}
export async function getGoogleToken(rejectedToken?: string) {
	const client = auth();
	await client.authStateReady();
	const user = client.currentUser;
	if (!user) return undefined;
	const pending = refreshes.get(user);
	if (pending) return pending;
	let reading = tokenReads.get(user);
	if (!reading) {
		reading = user.getIdToken().finally(() => tokenReads.delete(user));
		tokenReads.set(user, reading);
	}
	const token = await reading;
	if (client.currentUser !== user) return undefined;
	const existing = refreshes.get(user);
	if (existing) return existing;
	if (rejectedToken !== token) return token;
	const renewal = user.getIdToken(true).finally(() => refreshes.delete(user));
	refreshes.set(user, renewal);
	return renewal;
}
export async function signInGoogle() {
	const client = auth();
	await signInWithPopup(client, new GoogleAuthProvider());
}
export async function reauthenticateGoogle() {
	const user = auth().currentUser;
	if (!user) throw new Error("Sign in first");
	await reauthenticateWithPopup(user, new GoogleAuthProvider());
	await user.getIdToken(true);
}
export async function signOutGoogle() {
	await signOut(auth());
}
