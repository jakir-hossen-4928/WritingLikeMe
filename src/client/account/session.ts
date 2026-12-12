import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Session } from "../../shared/account.ts";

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

type SessionExit = "manual" | "session-expired" | "suspended";
const invalidCredentials = new Set([
	"auth/user-token-expired",
	"auth/invalid-user-token",
	"auth/user-not-found",
	"auth/invalid-refresh-token",
]);
let requestScope: AbortController | undefined;
let reportSessionFailure: ((reason: SessionExit) => void) | undefined;
let checkSession: (() => void) | undefined;

function endReason(code: unknown): SessionExit | undefined {
	if (code === "ACCOUNT_SUSPENDED" || code === "auth/user-disabled") return "suspended";
	if (typeof code === "string" && invalidCredentials.has(code)) return "session-expired";
}

async function responseErrorCode(response: Response): Promise<string | undefined> {
	if (!response.headers.get("content-type")?.includes("application/json")) return;
	const result = (await response
		.clone()
		.json()
		.catch(() => null)) as { error?: { code?: string } } | null;
	return result?.error?.code;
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
	const scope = requestScope?.signal;
	const requestSignal = scope && signal ? AbortSignal.any([scope, signal]) : (scope ?? signal);
	const { getGoogleToken } = await import("./firebase-auth.ts");
	async function tokenForRequest(rejected?: string) {
		requestSignal?.throwIfAborted();
		try {
			const token = await getGoogleToken(rejected);
			requestSignal?.throwIfAborted();
			if (!token) throw new AccountError(401, "AUTH_REQUIRED");
			return token;
		} catch (error) {
			const reason = endReason(
				error && typeof error === "object" && "code" in error ? error.code : "",
			);
			if (reason && !scope?.aborted) reportSessionFailure?.(reason);
			throw error;
		}
	}
	async function send(token: string) {
		const response = await fetch(path, {
			method,
			signal: requestSignal,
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
			throw new AccountError(503, "SERVICE_UNAVAILABLE");
		return response;
	}
	const token = await tokenForRequest();
	let response = await send(token);
	if (response.status === 401 && (await responseErrorCode(response)) === "INVALID_TOKEN") {
		const fresh = await tokenForRequest(token);
		if (method === "GET" || method === "HEAD") {
			response = await send(fresh);
			if (
				response.status === 401 &&
				(await responseErrorCode(response)) === "INVALID_TOKEN" &&
				!scope?.aborted
			)
				reportSessionFailure?.("session-expired");
		} else {
			// Recover credentials for the next action. A write or inference may have side effects.
			if (!scope?.aborted) checkSession?.();
		}
	}
	if (
		response.status === 403 &&
		(await responseErrorCode(response)) === "ACCOUNT_SUSPENDED" &&
		!scope?.aborted
	)
		reportSessionFailure?.("suspended");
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
	const [exit, setExit] = useState<SessionExit | null>(null);
	const active = useRef<{ uid: string; controller: AbortController } | null>(null);
	const signingOut = useRef(false);
	const accepted = useRef(false);
	const pending = useRef<Promise<void> | null>(null);
	const failures = useRef(0);
	const lastCheck = useRef(0);

	const clearSession = useCallback((next: AccountState) => {
		accepted.current = false;
		setSession(null);
		setState(next);
	}, []);

	const endSession = useCallback(
		(reason: SessionExit) => {
			if (signingOut.current) return;
			signingOut.current = true;
			active.current?.controller.abort();
			active.current = null;
			pending.current = null;
			clearSession("sign-in");
			setExit(reason);
			return import("./firebase-auth.ts")
				.then(({ signOutGoogle }) => signOutGoogle())
				.catch(() => {
					// The private shell and its requests are already closed.
				})
				.finally(() => {
					signingOut.current = false;
				});
		},
		[clearSession],
	);

	const refresh = useCallback(() => {
		const identity = active.current;
		if (!identity || signingOut.current) return Promise.resolve();
		if (pending.current) return pending.current;
		lastCheck.current = Date.now();
		const { signal } = identity.controller;
		const validation = (async () => {
			try {
				const current = await accountRequest<Session>(
					"/api/v1/me",
					"GET",
					undefined,
					AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
				);
				if (signal.aborted) return;
				failures.current = 0;
				accepted.current = true;
				setSession((existing) =>
					JSON.stringify(existing) === JSON.stringify(current) ? existing : current,
				);
			} catch (error) {
				if (signal.aborted) return;
				const code = error instanceof AccountError ? error.code : "";
				if (code === "DELETION_PENDING") clearSession("deletion-pending");
				else if (code === "MEMBERSHIP_INACTIVE") clearSession("access-denied");
				else {
					failures.current++;
					if (!accepted.current) clearSession("auth-unavailable");
				}
			}
		})();
		pending.current = validation;
		void validation.finally(() => {
			if (pending.current === validation) pending.current = null;
		});
		return validation;
	}, [clearSession]);

	useEffect(() => {
		let unsubscribe: (() => void) | undefined;
		let disposed = false;
		let timer: number | undefined;
		const delay = () =>
			failures.current ? Math.min(60_000, 2_000 * 2 ** Math.min(failures.current - 1, 5)) : 60_000;
		const schedule = () => {
			window.clearTimeout(timer);
			if (!disposed && active.current && document.visibilityState !== "hidden") {
				timer = window.setTimeout(verify, Math.max(0, lastCheck.current + delay() - Date.now()));
			}
		};
		const validate = () => void refresh().finally(schedule);
		function verify() {
			if (document.visibilityState === "hidden") window.clearTimeout(timer);
			else if (Date.now() - lastCheck.current >= delay()) validate();
			else schedule();
		}
		const stopRequests = () => {
			active.current?.controller.abort();
			active.current = null;
			pending.current = null;
			window.clearTimeout(timer);
		};
		reportSessionFailure = endSession;
		checkSession = validate;
		void import("./firebase-auth.ts")
			.then(({ watchGoogleSession }) => {
				if (disposed) return;
				unsubscribe = watchGoogleSession(
					(uid) => {
						if (signingOut.current) return;
						if (uid && uid !== active.current?.uid) {
							stopRequests();
							const controller = new AbortController();
							requestScope = controller;
							active.current = { uid, controller };
							failures.current = 0;
							setExit(null);
							clearSession("loading");
						}
						if (uid) validate();
						else {
							if (accepted.current) setExit("session-expired");
							stopRequests();
							clearSession("sign-in");
						}
					},
					() => {
						if (!accepted.current) clearSession("auth-unavailable");
					},
				);
			})
			.catch(() => {
				if (!disposed) clearSession("auth-unavailable");
			});
		const online = () => {
			if (document.visibilityState !== "hidden") validate();
		};
		const restore = (event: PageTransitionEvent) => {
			if (event.persisted) online();
		};
		document.addEventListener("visibilitychange", verify);
		window.addEventListener("focus", verify);
		window.addEventListener("online", online);
		window.addEventListener("pageshow", restore);
		return () => {
			disposed = true;
			stopRequests();
			requestScope = undefined;
			reportSessionFailure = undefined;
			checkSession = undefined;
			unsubscribe?.();
			document.removeEventListener("visibilitychange", verify);
			window.removeEventListener("focus", verify);
			window.removeEventListener("online", online);
			window.removeEventListener("pageshow", restore);
		};
	}, [refresh, clearSession, endSession]);

	const refreshAfterChange = useCallback(async () => {
		const identity = active.current;
		// An existing check may have started before the caller saved new metadata.
		if (pending.current) await pending.current;
		if (active.current === identity) await refresh();
	}, [refresh]);

	return { session, state, refresh: refreshAfterChange, logout: () => endSession("manual"), exit };
}

export const AccountContext = createContext<ReturnType<typeof useAccountSession> | null>(null);
export function useAccount() {
	const account = useContext(AccountContext);
	if (!account) throw new Error("Missing account session");
	return account;
}
