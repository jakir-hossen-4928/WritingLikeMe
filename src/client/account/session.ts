import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Session } from "../../shared/account.ts";
import { getGoogleToken, signOutGoogle, watchGoogleSession } from "./firebase-auth.ts";

export type AccountState =
	| "loading"
	| "sign-in"
	| "session-expired"
	| "access-denied"
	| "suspended"
	| "deletion-pending"
	| "auth-unavailable";
export const accountStates = new Set<AccountState>([
	"sign-in",
	"session-expired",
	"access-denied",
	"suspended",
	"deletion-pending",
	"auth-unavailable",
]);

export class AccountError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
	) {
		super(code);
	}
}

export async function accountRequest<T>(
	path: string,
	method = "GET",
	body?: unknown,
	signal?: AbortSignal,
): Promise<T> {
	return readAccountResponse<T>(await accountFetch(path, method, body, signal));
}

export async function accountFetch(
	path: string,
	method: string,
	body?: unknown,
	signal?: AbortSignal,
	accept?: string,
) {
	if (!path.startsWith("/api/v1/") || path.includes("\\")) throw new Error("Invalid account URL");
	const token = await getGoogleToken();
	if (!token) throw new AccountError(401, "AUTH_REQUIRED");
	const response = await fetch(path, {
		method,
		signal,
		cache: "no-store",
		redirect: "manual",
		credentials: "omit",
		headers: {
			authorization: "Bearer " + token,
			...(accept ? { accept } : {}),
			...(body === undefined ? {} : { "content-type": "application/json" }),
		},
		...(body === undefined ? {} : { body: JSON.stringify(body) }),
	});
	if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400))
		throw new AccountError(401, "AUTH_REQUIRED");
	return response;
}

export async function readAccountResponse<T>(response: Response): Promise<T> {
	if (!response.headers.get("content-type")?.includes("application/json"))
		throw new AccountError(response.ok ? 503 : response.status, "SERVICE_UNAVAILABLE");
	const result = (await response.json()) as { data?: T; error?: { code: string } };
	if (!response.ok || result.data === undefined)
		throw new AccountError(response.status, result.error?.code ?? "SERVICE_UNAVAILABLE");
	return result.data;
}

export function useAccountSession() {
	const [session, setSession] = useState<Session | null>(null);
	const [state, setState] = useState<AccountState>("loading");
	const previous = useRef(false);
	const pending = useRef<AbortController | null>(null);
	const accepted = useRef<Session | null>(null);
	const clearSession = useCallback((next: AccountState) => {
		accepted.current = null;
		setSession(null);
		setState(next);
	}, []);
	const refresh = useCallback(async () => {
		pending.current?.abort();
		const controller = new AbortController();
		pending.current = controller;
		try {
			const current = await accountRequest<Session>(
				"/api/v1/me",
				"GET",
				undefined,
				controller.signal,
			);
			if (controller.signal.aborted) return;
			previous.current = true;
			accepted.current = current;
			setSession((existing) =>
				JSON.stringify(existing) === JSON.stringify(current) ? existing : current,
			);
		} catch (error) {
			if (controller.signal.aborted) return;
			const code = error && typeof error === "object" && "code" in error ? error.code : "";
			const status = error instanceof AccountError ? error.status : 0;
			if (code === "DELETION_PENDING") clearSession("deletion-pending");
			else if (code === "ACCOUNT_SUSPENDED" || code === "auth/user-disabled")
				clearSession("suspended");
			else if (status === 403) clearSession("access-denied");
			else if (
				status === 401 ||
				code === "auth/user-token-expired" ||
				code === "auth/invalid-user-token" ||
				code === "auth/user-not-found"
			)
				clearSession(previous.current ? "session-expired" : "sign-in");
			else if (!accepted.current || accepted.current.expiresAt <= Date.now())
				clearSession("auth-unavailable");
		} finally {
			if (pending.current === controller) pending.current = null;
		}
	}, [clearSession]);
	useEffect(() => {
		let unsubscribe: (() => void) | undefined;
		let currentUid: string | null = null;
		try {
			unsubscribe = watchGoogleSession(
				(uid) => {
					if (uid && uid !== currentUid) {
						previous.current = false;
						clearSession("loading");
					}
					currentUid = uid;
					if (uid) void refresh();
					else {
						pending.current?.abort();
						pending.current = null;
						clearSession("sign-in");
					}
				},
				() => {
					if (!accepted.current || accepted.current.expiresAt <= Date.now())
						clearSession("auth-unavailable");
				},
			);
		} catch {
			setState("auth-unavailable");
		}
		const verify = () => {
			if (currentUid && !pending.current && document.visibilityState !== "hidden") void refresh();
		};
		const restore = (event: PageTransitionEvent) => {
			if (event.persisted) verify();
		};
		window.addEventListener("focus", verify);
		window.addEventListener("pageshow", restore);
		const poll = window.setInterval(verify, 60_000);
		return () => {
			pending.current?.abort();
			unsubscribe?.();
			window.clearInterval(poll);
			window.removeEventListener("focus", verify);
			window.removeEventListener("pageshow", restore);
		};
	}, [refresh, clearSession]);
	useEffect(() => {
		if (!session) return;
		const remaining = session.expiresAt - Date.now();
		if (remaining <= 0) {
			clearSession("session-expired");
			return;
		}
		const timer = window.setTimeout(
			() => {
				if (Date.now() < session.expiresAt) return void refresh();
				if (accepted.current?.expiresAt === session.expiresAt) clearSession("session-expired");
			},
			Math.min(remaining, 2_147_483_647),
		);
		return () => window.clearTimeout(timer);
	}, [session, refresh, clearSession]);
	async function logout() {
		pending.current?.abort();
		pending.current = null;
		clearSession("sign-in");
		try {
			await signOutGoogle();
			location.replace("/sign-in");
		} catch {
			setState("auth-unavailable");
		}
	}
	return { session, state, refresh, logout };
}

export const AccountContext = createContext<ReturnType<typeof useAccountSession> | null>(null);
export function useAccount() {
	const account = useContext(AccountContext);
	if (!account) throw new Error("Missing account session");
	return account;
}
