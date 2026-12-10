import { Link, useRouterState } from "@tanstack/react-router";
import {
	BookOpen,
	ChevronDown,
	History,
	Menu,
	Moon,
	PenLine,
	Plus,
	Settings,
	Sparkles,
	Sun,
	UserRound,
} from "lucide-react";
import { Fragment, createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AccountStatus, LegalPage } from "./account/AccountStatus.tsx";
import { accountStates, AccountContext, useAccountSession } from "./account/session.ts";
import type { AccountState } from "./account/session.ts";

export const sections = {
	profiles: {
		en: "Style Studio",
		ar: "استوديو الأسلوب",
		icon: Sparkles,
	},
	history: {
		en: "Message History",
		ar: "سجل الرسائل",
		icon: History,
	},
	feedback: {
		en: "Learning Center",
		ar: "مركز التعلّم",
		icon: BookOpen,
		empty: ["No suggestions to review", "لا توجد اقتراحات للمراجعة"],
		detail: [
			"You can set your learning preference in My profile.",
			"يمكنك ضبط تفضيلات التعلّم في ملفي الشخصي.",
		],
	},
	settings: {
		en: "Settings",
		ar: "الإعدادات",
		icon: Settings,
		empty: ["Appearance and language", "المظهر واللغة"],
		detail: [
			"Use the controls below to set preferences for this browser.",
			"استخدم عناصر التحكم أدناه لضبط تفضيلات هذا المتصفح.",
		],
	},
	onboarding: {
		en: "Sign in",
		ar: "تسجيل الدخول",
		icon: UserRound,
		empty: ["Set up your account", "أعد حسابك"],
		detail: [
			"Sign in with Google to access your personal workspace.",
			"سجّل الدخول باستخدام Google للوصول إلى مساحتك الشخصية.",
		],
	},
} as const;

type Locale = "en" | "ar";
type Theme = "light" | "dark";
type Preferences = {
	ready: boolean;
	locale: Locale;
	theme: Theme;
	toggleTheme: () => void;
	toggleLocale: () => void;
};
const PreferencesContext = createContext<Preferences | null>(null);

export function usePreferences() {
	const preferences = useContext(PreferencesContext);
	if (!preferences) throw new Error("Missing workspace preferences");
	return preferences;
}

export function App({ children }: { children: ReactNode }) {
	const account = useAccountSession();
	const { session } = account;
	const [ready, setReady] = useState(false);
	const [locale, setLocale] = useState<Locale>("en");
	const [theme, setTheme] = useState<Theme>("light");
	const [menuOpen, setMenuOpen] = useState(false);
	const [collapsed, setCollapsed] = useState(false);
	const path = useRouterState({
		select: (state) => state.location.pathname.replace(/\/+$/, "") || "/",
	});
	const rtl = locale === "ar";
	const preferences = {
		ready,
		locale,
		theme,
		toggleTheme: () => {
			const next = theme === "dark" ? "light" : "dark";
			localStorage.setItem("wlm-theme", next);
			setTheme(next);
		},
		toggleLocale: () => {
			const next = rtl ? "en" : "ar";
			localStorage.setItem("wlm-locale", next);
			setLocale(next);
		},
	};

	useEffect(() => {
		setLocale(localStorage.getItem("wlm-locale") === "ar" ? "ar" : "en");
		const savedTheme = localStorage.getItem("wlm-theme");
		setTheme(
			savedTheme === "dark" || (!savedTheme && matchMedia("(prefers-color-scheme: dark)").matches)
				? "dark"
				: "light",
		);
		setReady(true);
	}, []);

	useEffect(() => {
		const root = document.documentElement;
		root.lang = locale;
		root.dir = rtl ? "rtl" : "ltr";
		root.dataset.theme = theme;
	}, [locale, rtl, theme]);

	const accountLanguage = session?.profile?.interfaceLanguage;
	useEffect(() => {
		if (accountLanguage && !localStorage.getItem("wlm-locale")) setLocale(accountLanguage);
	}, [accountLanguage]);

	const workspace = rtl ? "مساحة الكتابة" : "Writing Workspace";
	const section = Object.entries(sections).find(([key]) => path === "/" + key)?.[1];
	const status = path.slice(1) as AccountState;
	const isStatusPage = accountStates.has(status);
	const legal = path === "/privacy" ? "privacy" : path === "/terms" ? "terms" : null;
	const pageTitle = isStatusPage
		? sections.onboarding[locale]
		: path === "/admin"
			? rtl
				? "إدارة المؤسسة"
				: "Administration"
			: path === "/account"
				? rtl
					? "ملفي الشخصي"
					: "My profile"
				: (section?.[locale] ?? workspace);
	const needsOnboarding = session && !session.profile;
	const canAdminister = session && session.actor.role !== "user";
	const canManageTeam = session?.memberships.some(
		(membership) => membership.capabilities.administerOrganization,
	);
	const exposeWorkspace = !!session?.profile;
	const displayName =
		session?.profile?.fullName ?? session?.actor.name ?? session?.actor.email ?? "";

	return (
		<AccountContext value={account}>
			<PreferencesContext value={preferences}>
				<div className={collapsed ? "app-shell is-collapsed" : "app-shell"}>
					<a href="#content" className="skip-link">
						{rtl ? "انتقل إلى المحتوى" : "Skip to content"}
					</a>
					<aside id="sidebar" className={menuOpen ? "sidebar is-open" : "sidebar"}>
						<Link
							to="/"
							className="brand"
							aria-label="WritingLikeMe"
							onClick={() => setMenuOpen(false)}
						>
							<span className="brand-icon">
								<PenLine aria-hidden="true" size={19} />
							</span>
							<span className="nav-label" lang="en" dir="ltr">
								WritingLikeMe
							</span>
						</Link>
						{exposeWorkspace && (
							<Link
								to="/"
								reloadDocument
								className="control primary new-message"
								aria-label={rtl ? "رسالة جديدة" : "New message"}
							>
								<Plus size={18} aria-hidden="true" />
								<span className="nav-label">{rtl ? "رسالة جديدة" : "New message"}</span>
							</Link>
						)}
						{exposeWorkspace && (
							<nav aria-label={rtl ? "التنقل الرئيسي" : "Main navigation"}>
								<Link
									to="/"
									activeOptions={{ exact: true }}
									aria-label={workspace}
									onClick={() => setMenuOpen(false)}
								>
									<PenLine size={17} aria-hidden="true" />
									<span className="nav-label">{rtl ? workspace : "Workspace"}</span>
								</Link>
								{(["profiles", "history", "feedback", "settings"] as const).map((key) => {
									const item = sections[key];
									return (
										<Link
											key={key}
											to="/$section"
											params={{ section: key }}
											aria-label={item[locale]}
											onClick={() => setMenuOpen(false)}
										>
											<item.icon size={17} aria-hidden="true" />
											<span className="nav-label">
												{rtl
													? item.ar
													: key === "history"
														? "History"
														: key === "feedback"
															? "Learning"
															: item.en}
											</span>
										</Link>
									);
								})}
								{canAdminister && (
									<Link to="/admin" onClick={() => setMenuOpen(false)}>
										<Settings size={17} aria-hidden="true" />
										<span className="nav-label">{rtl ? "الإدارة" : "Administration"}</span>
									</Link>
								)}
								{canManageTeam && (
									<Link to="/teams" onClick={() => setMenuOpen(false)}>
										<Settings size={17} aria-hidden="true" />
										<span className="nav-label">{rtl ? "الفرق" : "Teams"}</span>
									</Link>
								)}
							</nav>
						)}
						<p className="sidebar-footer nav-label">
							{rtl ? "رسالتك، بصوتك." : "Your message. Your voice."}
						</p>
					</aside>
					<div className="app-main">
						<header className="topbar">
							<button
								type="button"
								className="control icon-button mobile-menu"
								disabled={!ready}
								aria-label={rtl ? "القائمة" : "Menu"}
								aria-controls="sidebar"
								aria-expanded={menuOpen}
								onClick={() => setMenuOpen(!menuOpen)}
							>
								<Menu size={19} aria-hidden="true" />
							</button>
							<button
								type="button"
								className="control icon-button desktop-menu"
								disabled={!ready}
								aria-label={rtl ? "الشريط الجانبي" : "Sidebar"}
								aria-controls="sidebar"
								aria-expanded={!collapsed}
								onClick={() => setCollapsed(!collapsed)}
							>
								<Menu size={19} aria-hidden="true" />
							</button>
							<span className="topbar-title">{pageTitle}</span>
							<div className="topbar-actions">
								<button
									className="control icon-button locale-button"
									disabled={!ready}
									type="button"
									aria-label={rtl ? "English interface" : "واجهة عربية"}
									onClick={preferences.toggleLocale}
								>
									{rtl ? "EN" : "ع"}
								</button>
								<button
									className="control icon-button"
									disabled={!ready}
									type="button"
									aria-label={
										theme === "dark"
											? rtl
												? "المظهر الفاتح"
												: "Light theme"
											: rtl
												? "المظهر الداكن"
												: "Dark theme"
									}
									onClick={preferences.toggleTheme}
								>
									{theme === "dark" ? (
										<Sun size={18} aria-hidden="true" />
									) : (
										<Moon size={18} aria-hidden="true" />
									)}
								</button>
								<details className="account-menu">
									<summary className="control" aria-label={rtl ? "الحساب" : "Account"}>
										{session?.actor.photo ? (
											<img
												src={session.actor.photo}
												width={24}
												height={24}
												alt=""
												className="rounded-full"
												referrerPolicy="no-referrer"
											/>
										) : displayName ? (
											<span aria-hidden="true">
												{Array.from(displayName).slice(0, 1).join("").toLocaleUpperCase(locale)}
											</span>
										) : (
											<UserRound size={17} aria-hidden="true" />
										)}
										<ChevronDown size={13} aria-hidden="true" />
									</summary>
									<div className="account-dropdown">
										{session ? (
											<>
												<div className="account-summary" dir="auto">
													<strong>{displayName}</strong>
													{session.profile && <p>{session.actor?.email}</p>}
													<p>
														{session.actor.role === "super_admin"
															? rtl
																? "مسؤول عام"
																: "Super Admin"
															: session.actor.role === "admin"
																? rtl
																	? "مسؤول"
																	: "Admin"
																: rtl
																	? "مستخدم"
																	: "User"}
													</p>
												</div>
												<Link
													to={needsOnboarding ? "/onboarding" : "/account"}
													onClick={(event) =>
														event.currentTarget.closest("details")?.removeAttribute("open")
													}
												>
													{rtl ? "ملفي الشخصي" : "My profile"}
												</Link>
												<Link
													to="/$section"
													params={{ section: "settings" }}
													onClick={(event) =>
														event.currentTarget.closest("details")?.removeAttribute("open")
													}
												>
													{rtl ? "الإعدادات" : "Settings"}
												</Link>
												<button type="button" onClick={account.logout}>
													{rtl ? "سجّل الخروج" : "Sign out"}
												</button>
											</>
										) : (
											<Link
												to="/$section"
												params={{ section: "sign-in" }}
												onClick={(event) =>
													event.currentTarget.closest("details")?.removeAttribute("open")
												}
											>
												{sections.onboarding[locale]}
											</Link>
										)}
									</div>
								</details>
							</div>
						</header>
						<main id="content" className="page">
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
						</main>
					</div>
				</div>
			</PreferencesContext>
		</AccountContext>
	);
}
