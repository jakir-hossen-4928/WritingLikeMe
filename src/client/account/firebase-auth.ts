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
} from "firebase/auth";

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
export async function getGoogleToken() {
	const client = auth();
	await client.authStateReady();
	return client.currentUser?.getIdToken();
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
