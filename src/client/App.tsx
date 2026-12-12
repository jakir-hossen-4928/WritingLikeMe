import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Fragment, lazy, Suspense, useEffect, useRef, type ReactNode } from "react";
import { AccountStatus, LegalPage } from "./account/AccountStatus.tsx";
import {
	accountStates,
	AccountContext,
	useAccount,
	useAccountSession,
	type AccountState,
} from "./account/session.ts";
import { PublicHeader } from "./public/PublicHeader.tsx";
const AppShell = lazy(async () => ({ default: (await import("./ui/AppShell.tsx")).AppShell }));
import { PreferencesProvider, usePreferences } from "./ui/Preferences.tsx";
export { usePreferences };

function AccountContent({ children, path }: { children: ReactNode; path: string }) {
	const account = useAccount();
	const { session } = account;
	const { locale } = usePreferences();
	const rtl = locale === "ar";
	const status = path.slice(1) as AccountState;
	const isStatusPage = accountStates.has(status);
	const legal = path === "/privacy" ? "privacy" : path === "/terms" ? "terms" : null;
	const needsOnboarding = session && !session.profile;
	return (
		<>
			{legal ? (
				<LegalPage section={legal} />
			) : isStatusPage ? (
				<AccountStatus state={status} />
			) : !session ? (
				<AccountStatus state={account.state} />
			) : needsOnboarding && path !== "/onboarding" && path !== "/account" ? (
				<section className="panel section-panel">
					<h1>{rtl ? "أكمل إعداد حسابك" : "Complete your account setup"}</h1>
					<Link className="control primary" to="/onboarding">
						{rtl ? "تابع الإعداد" : "Continue setup"}
					</Link>
				</section>
			) : (
				<Fragment key={session.actor.id}>{children}</Fragment>
			)}
		</>
	);
}

const privatePaths = new Set([
	"/workspace",
	"/onboarding",
	"/account",
	"/admin",
	"/teams",
	"/profiles",
	"/history",
	"/feedback",
	"/settings",
]);

function Entry({ children, path }: { children: ReactNode; path: string }) {
	const { session, state, exit } = useAccount();
	const handledExit = useRef<typeof exit>(null);
	const { locale } = usePreferences();
	const navigate = useNavigate();
	const adminLogin = path === "/admin/login";
	const admin = path === "/admin";
	const canAdmin = Boolean(session && session.actor.role !== "user");
	const entry = path === "/" || path === "/login" || path === "/sign-in";
	const legal = path === "/privacy" || path === "/terms";
	const accountStatus = accountStates.has(path.slice(1) as AccountState);
	useEffect(() => {
		if (exit !== handledExit.current) {
			handledExit.current = exit;
			if (exit) {
				if (path !== "/") void navigate({ to: "/", replace: true });
				return;
			}
		}
		if (adminLogin && canAdmin) {
			void navigate({ to: "/admin", replace: true });
		} else if (session && (entry || (path === "/onboarding" && session.profile))) {
			void navigate({ to: session.profile ? "/workspace" : "/onboarding", replace: true });
		} else if (!session && state === "sign-in" && privatePaths.has(path)) {
			void navigate({ to: admin ? "/admin/login" : "/login", replace: true });
		}
	}, [admin, adminLogin, canAdmin, entry, exit, navigate, path, session, state]);
	if (path === "/")
		return (
			<>
				{(exit === "session-expired" || exit === "suspended") && (
					<p className="auth-session-notice" role="status">
						{exit === "suspended"
							? locale === "ar"
								? "تم تعليق حسابك. تواصل مع الدعم."
								: "Your account was suspended. Contact support."
							: locale === "ar"
								? "انتهت جلستك. سجّل الدخول للمتابعة."
								: "Your session ended. Sign in again to continue."}
					</p>
				)}
				{children}
			</>
		);
	if (admin && session)
		return (
			<main id="content" className="admin-host" key={session.actor.id}>
				{children}
			</main>
		);
	if (adminLogin)
		return (
			<div className="public-site public-utility">
				<PublicHeader compact />
				<main id="content">
					<h1 className="admin-login-title">
						{locale === "ar" ? "تسجيل دخول الإدارة" : "Administration sign-in"}
					</h1>
					<AccountStatus state={session ? (canAdmin ? "loading" : "access-denied") : state} />
				</main>
			</div>
		);
	if (entry || legal || accountStatus || !session || !privatePaths.has(path)) {
		return (
			<div className="public-site public-utility">
				<PublicHeader compact />
				<main id="content">
					{entry ? (
						<AccountStatus state={session ? "loading" : state} />
					) : legal || accountStatus || privatePaths.has(path) ? (
						<AccountContent path={path}>{children}</AccountContent>
					) : (
						children
					)}
				</main>
			</div>
		);
	}
	return (
		<Suspense
			fallback={
				<main id="content" className="auth-page" aria-busy="true">
					<p role="status">
						{locale === "ar" ? "جارٍ فتح مساحة الكتابة…" : "Opening your workspace…"}
					</p>
				</main>
			}
		>
			<AppShell key={session.actor.id}>
				<AccountContent path={path}>{children}</AccountContent>
			</AppShell>
		</Suspense>
	);
}

export function App({ children }: { children: ReactNode }) {
	const account = useAccountSession();
	const path = useRouterState({
		select: (state) => state.location.pathname.replace(/\/+$/, "") || "/",
	});
	return (
		<AccountContext value={account}>
			<PreferencesProvider>
				<Entry path={path}>{children}</Entry>
			</PreferencesProvider>
		</AccountContext>
	);
}
