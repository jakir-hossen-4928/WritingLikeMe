import { Link, useRouterState } from "@tanstack/react-router";
import {
	BookOpen,
	ChevronsUpDown,
	History,
	LogOut,
	Menu,
	MessageSquare,
	Moon,
	PanelLeft,
	PenLine,
	Search,
	Settings,
	Shield,
	Sparkles,
	Sun,
	UserRound,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { usePreferences } from "./Preferences";
import { accountRequest, useAccount } from "../account/session";
import { SearchDialog } from "./SearchDialog";
import type { DraftHistoryItem } from "../../shared/account.ts";
import { SavedDraft } from "./SearchDialog.tsx";

export function BrandMark() {
	return (
		<span className="brand-mark">
			<PenLine size={19} strokeWidth={1.8} aria-hidden="true" />
		</span>
	);
}
function SidebarContent({
	collapsed,
	onCollapse,
	onNavigate,
	openSearch,
	items,
	openDraft,
}: {
	collapsed: boolean;
	onCollapse: () => void;
	onNavigate: () => void;
	openSearch: () => void;
	items: DraftHistoryItem[];
	openDraft: (item: DraftHistoryItem) => void;
}) {
	const { locale } = usePreferences();
	const ar = locale === "ar";
	const { session, logout } = useAccount();
	const nav = [
		{ key: "profiles", label: ar ? "استوديو الأسلوب" : "Style Studio", icon: Sparkles },
		{ key: "feedback", label: ar ? "مركز التعلّم" : "Learning Center", icon: BookOpen },
		{ key: "history", label: ar ? "سجل الرسائل" : "Message history", icon: History },
	];
	const days = new Map<string, DraftHistoryItem[]>();
	const dateFormat = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
	for (const item of items) {
		const day = dateFormat.format(item.createdAt);
		const existing = days.get(day);
		if (existing) existing.push(item);
		else days.set(day, [item]);
	}
	return (
		<>
			<div className="sidebar-brand">
				<Link to="/workspace" onClick={onNavigate} className="brand" aria-label="WritingLikeMe">
					<BrandMark />
					<span className="nav-label">
						WritingLikeMe<span className="brand-dot">.</span>
					</span>
				</Link>
				<button
					className="icon-button sidebar-toggle"
					onClick={onCollapse}
					aria-label={ar ? "طي الشريط الجانبي" : "Collapse sidebar"}
					title="Collapse sidebar"
				>
					<PanelLeft size={19} />
				</button>
			</div>
			{session?.profile && (
				<Link
					to="/workspace"
					reloadDocument
					onClick={onNavigate}
					className="nav-new"
					aria-label={ar ? "رسالة جديدة" : "New message"}
					title="New message"
				>
					<PenLine size={18} />
					<span className="nav-label">{ar ? "رسالة جديدة" : "New message"}</span>
				</Link>
			)}
			<nav aria-label={ar ? "التنقل الرئيسي" : "Main navigation"}>
				<button
					className="nav-link"
					onClick={openSearch}
					aria-label={ar ? "البحث في الرسائل" : "Search messages"}
					title="Search messages"
				>
					<Search size={18} />
					<span className="nav-label">{ar ? "البحث في الرسائل" : "Search messages"}</span>
					<kbd className="nav-label">Ctrl / ⌘ K</kbd>
				</button>
				{nav.map(({ key, label, icon: Icon }) => (
					<Link
						key={key}
						to="/$section"
						params={{ section: key }}
						onClick={onNavigate}
						className="nav-link"
						aria-label={label}
						title={collapsed ? label : undefined}
					>
						<Icon size={18} />
						<span className="nav-label">{label}</span>
					</Link>
				))}
				{session?.memberships.some((m) => m.capabilities.administerOrganization) && (
					<Link
						to="/teams"
						className="nav-link"
						aria-label={ar ? "الفرق" : "Teams"}
						onClick={onNavigate}
					>
						<Shield size={18} />
						<span className="nav-label">{ar ? "الفرق" : "Teams"}</span>
					</Link>
				)}
				{session?.actor.role !== "user" && session && (
					<Link
						to="/admin"
						className="nav-link"
						aria-label={ar ? "الإدارة" : "Administration"}
						onClick={onNavigate}
					>
						<Shield size={18} />
						<span className="nav-label">{ar ? "الإدارة" : "Administration"}</span>
					</Link>
				)}
			</nav>
			<div className="sidebar-history nav-label">
				<p className="section-eyebrow">{ar ? "الرسائل الأخيرة" : "Recent messages"}</p>
				{items.length > 0 ? (
					Array.from(days, ([day, drafts]) => (
						<div className="sidebar-date-group" key={day}>
							<p>{day}</p>
							<ul>
								{drafts.map((item) => (
									<li key={item.id}>
										<button
											type="button"
											className="nav-link"
											dir="auto"
											title={item.text.slice(0, 180)}
											onClick={() => {
												onNavigate();
												openDraft(item);
											}}
										>
											{item.text}
										</button>
									</li>
								))}
							</ul>
						</div>
					))
				) : (
					<div className="sidebar-history-empty">
						<MessageSquare size={18} />
						<p>
							{session?.profile?.historyEnabled
								? ar
									? "لا توجد مسودات محفوظة"
									: "No saved drafts"
								: ar
									? "الحفظ التلقائي متوقف"
									: "Automatic history is off"}
						</p>
					</div>
				)}
			</div>
			<div className="sidebar-bottom">
				<Link
					to="/$section"
					params={{ section: "settings" }}
					onClick={onNavigate}
					className="nav-link"
					aria-label={ar ? "الإعدادات" : "Settings"}
					title="Settings"
				>
					<Settings size={18} />
					<span className="nav-label">{ar ? "الإعدادات" : "Settings"}</span>
				</Link>
				<Dropdown.Root dir={ar ? "rtl" : "ltr"}>
					<Dropdown.Trigger className="user-menu-trigger" aria-label={ar ? "الحساب" : "Account"}>
						<span className="user-avatar">
							<UserRound size={18} />
						</span>
						<span className="nav-label user-name">
							<strong>
								{session?.profile?.fullName ?? (ar ? "مساحتك الشخصية" : "Your personal space")}
							</strong>
							<small>
								{session
									? session.actor.email
									: ar
										? "سجّل الدخول لتجعلها لك"
										: "Sign in to make it yours"}
							</small>
						</span>
						<ChevronsUpDown size={15} className="nav-label" />
					</Dropdown.Trigger>
					<Dropdown.Portal>
						<Dropdown.Content className="dropdown-content" side="top" align="start" sideOffset={8}>
							<Dropdown.Item asChild>
								<Link to={session && !session.profile ? "/onboarding" : "/account"}>
									<UserRound size={16} />
									{ar ? "ملفي الشخصي" : "My profile"}
								</Link>
							</Dropdown.Item>
							<Dropdown.Item asChild>
								<Link to="/$section" params={{ section: "settings" }}>
									<Settings size={16} />
									{ar ? "الإعدادات" : "Settings"}
								</Link>
							</Dropdown.Item>
							<Dropdown.Separator className="menu-separator" />
							{session ? (
								<Dropdown.Item onSelect={() => void logout()}>
									<LogOut size={16} />
									{ar ? "سجّل الخروج" : "Sign out"}
								</Dropdown.Item>
							) : (
								<Dropdown.Item asChild>
									<Link to="/login">
										<LogOut size={16} />
										{ar ? "تسجيل الدخول" : "Sign in"}
									</Link>
								</Dropdown.Item>
							)}
						</Dropdown.Content>
					</Dropdown.Portal>
				</Dropdown.Root>
			</div>
		</>
	);
}
export function AppShell({ children }: { children: ReactNode }) {
	const { locale, ready, resolvedTheme, toggleTheme, toggleLocale } = usePreferences();
	const ar = locale === "ar";
	const [collapsed, setCollapsed] = useState(false);
	const [mobile, setMobile] = useState(false);
	const [search, setSearch] = useState(false);
	const path = useRouterState({ select: (s) => s.location.pathname.replace(/\/+$/, "") || "/" });
	const { session } = useAccount();
	const historyEnabled = session?.profile?.historyEnabled;
	const [items, setItems] = useState<DraftHistoryItem[]>([]);
	const [selected, setSelected] = useState<DraftHistoryItem | null>(null);
	useEffect(() => {
		let active: AbortController | undefined;
		function load() {
			active?.abort();
			const request = new AbortController();
			active = request;
			void accountRequest<DraftHistoryItem[]>(
				"/api/v1/me/history?limit=8",
				"GET",
				undefined,
				request.signal,
			)
				.then((result) => {
					if (!request.signal.aborted) setItems(result);
				})
				.catch(() => {
					if (!request.signal.aborted) setItems([]);
				});
		}
		if (!historyEnabled) return;
		load();
		window.addEventListener("wlm-history-changed", load);
		return () => {
			active?.abort();
			window.removeEventListener("wlm-history-changed", load);
		};
	}, [historyEnabled]);
	useEffect(() => {
		setMobile(false);
	}, [path]);
	useEffect(() => {
		function key(e: KeyboardEvent) {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				setSearch((v) => !v);
			}
		}
		document.addEventListener("keydown", key);
		return () => document.removeEventListener("keydown", key);
	}, []);
	const titles: Record<string, string> = {
		"/profiles": ar ? "استوديو الأسلوب" : "Style Studio",
		"/feedback": ar ? "مركز التعلّم" : "Learning Center",
		"/history": ar ? "سجل الرسائل" : "Message history",
		"/settings": ar ? "الإعدادات" : "Settings",
		"/account": ar ? "ملفي الشخصي" : "My profile",
		"/teams": ar ? "الفرق" : "Teams",
		"/admin": ar ? "الإدارة" : "Administration",
	};
	return (
		<div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
			<a className="skip-link" href="#content">
				{ar ? "انتقل إلى المحتوى" : "Skip to content"}
			</a>
			<aside className="sidebar desktop-sidebar" aria-label="Sidebar">
				<SidebarContent
					collapsed={collapsed}
					items={historyEnabled ? items : []}
					openDraft={setSelected}
					onCollapse={() => setCollapsed((v) => !v)}
					onNavigate={() => {}}
					openSearch={() => setSearch(true)}
				/>
			</aside>
			<Dialog.Root open={mobile} onOpenChange={setMobile}>
				<Dialog.Portal>
					<Dialog.Overlay className="drawer-overlay" />
					<Dialog.Content className="mobile-sidebar">
						<Dialog.Title className="sr-only">{ar ? "القائمة" : "Navigation"}</Dialog.Title>
						<Dialog.Description className="sr-only">
							Workspace navigation and account settings.
						</Dialog.Description>
						<SidebarContent
							collapsed={false}
							items={historyEnabled ? items : []}
							openDraft={setSelected}
							onCollapse={() => setMobile(false)}
							onNavigate={() => setMobile(false)}
							openSearch={() => {
								setMobile(false);
								setSearch(true);
							}}
						/>
					</Dialog.Content>
				</Dialog.Portal>
				<div className="app-main">
					<header className="workspace-header">
						<button
							className="icon-button desktop-expand"
							onClick={() => setCollapsed((v) => !v)}
							aria-label={collapsed ? "Expand sidebar" : "Toggle sidebar"}
							aria-expanded={!collapsed}
							title="Toggle sidebar"
						>
							<PanelLeft size={20} />
						</button>
						<Dialog.Trigger asChild>
							<button
								type="button"
								className="icon-button mobile-menu"
								aria-label={ar ? "القائمة" : "Open navigation"}
							>
								<Menu size={22} />
							</button>
						</Dialog.Trigger>
						<span className="workspace-title">{titles[path] ?? "WritingLikeMe"}</span>
						<div className="header-actions">
							<button
								className="icon-button locale-button"
								disabled={!ready}
								onClick={toggleLocale}
								aria-label={ar ? "English interface" : "واجهة عربية"}
							>
								{ar ? "EN" : "ع"}
							</button>
							<button
								className="icon-button"
								onClick={toggleTheme}
								disabled={!ready}
								aria-label={resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
								title={resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
							>
								{resolvedTheme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
							</button>
							{!session && (
								<Link className="header-signin" to="/login">
									{ar ? "تسجيل الدخول" : "Sign in"}
								</Link>
							)}
						</div>
					</header>
					<main
						id="content"
						className={`page ${path === "/workspace" ? "workspace-page" : ""}`}
						tabIndex={-1}
					>
						{children}
					</main>
				</div>
			</Dialog.Root>
			<SearchDialog open={search} setOpen={setSearch} openDraft={setSelected} />
			<SavedDraft item={selected} close={() => setSelected(null)} />
		</div>
	);
}
