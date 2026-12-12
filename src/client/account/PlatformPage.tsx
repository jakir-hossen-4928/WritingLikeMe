import type { PlatformSettings } from "../../shared/platform.ts";
import { Modal } from "../ui/Modal.tsx";
import { PlatformInsights, type Insights, type CloudflareHealth } from "./PlatformInsights.tsx";
import { PlatformControls } from "./PlatformControls.tsx";
import { reauthenticateGoogle } from "./firebase-auth.ts";
import "./platform.css";
import {
	Shield,
	ArrowUpRight,
	Activity,
	BookOpen,
	CircleDollarSign,
	Cpu,
	Gauge,
	ListChecks,
	Settings,
	SlidersHorizontal,
	Users,
	Zap,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { PlatformRole } from "../../shared/account.ts";
import { usePreferences } from "../App.tsx";
import { AccountStatus } from "./AccountStatus.tsx";
import { accountRequest, useAccount } from "./session.ts";

type Dashboard = {
	users: Array<{
		id: string;
		email: string;
		name: string | null;
		role: PlatformRole;
		status: "active" | "disabled";
		dailyLimit: number;
		photo?: string | null;
		createdAt?: number;
		updatedAt?: number;
		generations?: number;
		dailyUsage?: number;
		onboarded: number;
		lastLoginAt: number | null;
	}>;
	totals: { total: number; active: number; suspended: number };
	usage: { attempts: number; successful: number };
	audit: Array<{
		id: string;
		action: string;
		requestId?: string | null;
		actorId: string;
		targetId: string;
		createdAt: number;
	}>;
	database: string;
	aiConfigured: boolean;
	geminiConfigured?: boolean;
	metrics?: Insights;
	settings?: PlatformSettings | null;
	cloudflare?: CloudflareHealth | null;
};
const sections = [
	["overview", "Overview", Gauge],
	["users", "Users", Users],
	["usage", "AI usage", Zap],
	["models", "AI models", Cpu],
	["costs", "Costs & billing", CircleDollarSign],
	["limits", "Usage limits", SlidersHorizontal],
	["learning", "Learning analytics", BookOpen],
	["health", "System health", Activity],
	["flags", "Feature management", ListChecks],
	["audit", "Audit logs", Shield],
	["settings", "Platform settings", Settings],
] as const;
type View = (typeof sections)[number][0];
const utcDate = (stamp: number) => new Date(stamp).toISOString().slice(0, 10);
const startOfToday = () => Math.floor(Date.now() / 86_400_000) * 86_400_000;

export function PlatformPage() {
	const { session, state, logout, refresh } = useAccount();
	const { locale, theme, setTheme } = usePreferences();
	const ar = locale === "ar";
	const t = (en: string, arabic: string) => (ar ? arabic : en);
	const [data, setData] = useState<Dashboard | null>(null);
	const [filters, setFilters] = useState({
		q: "",
		offset: 0,
		status: "",
		role: "",
		sort: "recent",
	});
	const [view, setView] = useState<View>("overview");
	const [period, setPeriod] = useState("30");
	const [custom, setCustom] = useState({
		start: utcDate(startOfToday() - 29 * 86_400_000),
		end: utcDate(startOfToday()),
	});
	const [pending, setPending] = useState<{
		user: Dashboard["users"][number];
		form: FormData;
	} | null>(null);
	const [actionError, setActionError] = useState("");
	const today = startOfToday();
	const start =
		period === "custom" ? Date.parse(custom.start) : today - (Number(period) - 1) * 86_400_000;
	const end = period === "custom" ? Date.parse(custom.end) + 86_400_000 : today + 86_400_000;
	const [version, setVersion] = useState(0);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);
	const role = session?.actor.role;
	useEffect(() => {
		if (!role || role === "user") return;
		if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
			setError(true);
			return;
		}
		const abort = new AbortController();
		void accountRequest<Dashboard>(
			"/api/v1/platform/admin?" +
				new URLSearchParams({
					...filters,
					offset: String(filters.offset),
					start: String(start),
					end: String(end),
					cloudflare: view === "health" ? "1" : "0",
				}),
			"GET",
			undefined,
			abort.signal,
		)
			.then((result) => {
				if (!abort.signal.aborted) {
					setData(result);
					setError(false);
				}
			})
			.catch(() => {
				if (!abort.signal.aborted) setError(true);
			});
		return () => abort.abort();
	}, [filters, role, version, start, end, view]);
	if (!session) return <AccountStatus state={state} />;
	if (session.actor.role === "user") return <AccountStatus state="access-denied" />;
	async function update() {
		if (!pending) return;
		const { user, form } = pending;
		setBusy(true);
		setActionError("");
		try {
			await reauthenticateGoogle();
			await accountRequest("/api/v1/platform/admin/users/" + encodeURIComponent(user.id), "PATCH", {
				status: form.get("status"),
				limit: Number(form.get("limit")),
				...(form.get("role") === null ? {} : { role: form.get("role") }),
				expectedUpdatedAt: user.updatedAt,
			});
			setPending(null);
			setVersion((value) => value + 1);
		} catch {
			setActionError(
				"The change could not be saved. Check your access and refresh the account list.",
			);
		} finally {
			setBusy(false);
		}
	}
	return (
		<div className="admin-app">
			<aside className="admin-sidebar">
				<Link to="/workspace" className="admin-back">
					<ArrowUpRight size={16} /> Writing workspace
				</Link>
				<nav aria-label="Administration sections">
					{sections
						.filter(
							([key]) => role === "super_admin" || !["limits", "flags", "settings"].includes(key),
						)
						.map(([key, label, Icon]) => (
							<button
								key={key}
								type="button"
								aria-current={view === key ? "page" : undefined}
								onClick={() => setView(key)}
							>
								<Icon size={17} />
								{label}
							</button>
						))}
				</nav>
				<div className="admin-identity">
					<strong>{session.actor.name ?? session.actor.email}</strong>
					<small>{role === "super_admin" ? "Super Admin" : "Admin"}</small>
					<button className="text-button" onClick={() => void logout()}>
						Sign out
					</button>
				</div>
			</aside>
			<div className="admin-content">
				<div className="tool-heading account-heading">
					<span className="tool-symbol">
						<Shield size={24} />
					</span>
					<h1>{t("Platform administration", "إدارة المنصة")}</h1>
					<label className="admin-theme">
						<span className="sr-only">Admin appearance</span>
						<select
							aria-label="Admin appearance"
							value={theme}
							onChange={(event) =>
								setTheme(
									event.target.value === "dark"
										? "dark"
										: event.target.value === "light"
											? "light"
											: "system",
								)
							}
						>
							<option value="system">System</option>
							<option value="light">Light</option>
							<option value="dark">Dark</option>
						</select>
					</label>
				</div>
				<div className="admin-filter">
					<label>
						Period{" "}
						<select value={period} onChange={(event) => setPeriod(event.target.value)}>
							<option value="1">Today</option>
							<option value="7">Last 7 days</option>
							<option value="30">Last 30 days</option>
							<option value="90">Last 90 days</option>
							<option value="custom">Custom dates</option>
						</select>
					</label>
					{period === "custom" && (
						<>
							<label>
								From (UTC){" "}
								<input
									type="date"
									value={custom.start}
									onChange={(event) => setCustom({ ...custom, start: event.target.value })}
								/>
							</label>
							<label>
								Through (UTC){" "}
								<input
									type="date"
									max={utcDate(today)}
									value={custom.end}
									onChange={(event) => setCustom({ ...custom, end: event.target.value })}
								/>
							</label>
						</>
					)}
					<button
						type="button"
						className="control"
						onClick={() => {
							setVersion((value) => value + 1);
							void refresh();
						}}
					>
						Refresh
					</button>
				</div>
				{error && (
					<p role="alert" className="form-error">
						{t("Could not complete the request.", "تعذّر إكمال الطلب.")}
					</p>
				)}
				{!data && !error && (
					<p className="admin-sheet" role="status" aria-busy="true">
						Loading administration…
					</p>
				)}
				{data?.metrics && (
					<PlatformInsights
						data={data.metrics}
						settings={data.settings}
						view={view}
						cloudflare={data.cloudflare ?? null}
						aiConfigured={data.aiConfigured}
						geminiConfigured={Boolean(data.geminiConfigured)}
						locale={locale}
					/>
				)}
				{data?.settings && ["flags", "settings", "limits"].includes(view) && (
					<PlatformControls
						key={view + data.settings.revision}
						view={view}
						settings={data.settings}
						reload={() => setVersion((value) => value + 1)}
					/>
				)}
				{(view === "users" || view === "overview") && (
					<section
						className="panel section-panel account-panel admin-sheet"
						aria-busy={!data && !error}
					>
						<h2>{t("Registered users", "المستخدمون المسجلون")}</h2>
						{data && (
							<dl className="summary-metrics summary-metrics--accounts">
								{(
									[
										[t("Total", "الإجمالي"), data.totals.total],
										[t("Active", "نشط"), data.totals.active],
										[t("Suspended", "موقوف"), data.totals.suspended],
									] as const
								).map(([label, value]) => (
									<div key={label}>
										<dt>{label}</dt>
										<dd>{value.toLocaleString(locale)}</dd>
									</div>
								))}
							</dl>
						)}
						<form
							className="account-fields"
							onSubmit={(event) => {
								event.preventDefault();
								const form = new FormData(event.currentTarget);
								const filter = (key: string, fallback = "") => {
									const value = form.get(key);
									return typeof value === "string" ? value : fallback;
								};
								setFilters({
									q: filter("q"),
									offset: 0,
									status: filter("status"),
									role: filter("role"),
									sort: filter("sort", "recent"),
								});
							}}
						>
							<label>
								{t("Name or email", "الاسم أو البريد")}
								<input className="control" name="q" type="search" maxLength={100} />
							</label>
							<label>
								Status
								<select name="status" defaultValue="">
									<option value="">All statuses</option>
									<option value="active">Active</option>
									<option value="disabled">Suspended</option>
								</select>
							</label>
							<label>
								Role
								<select name="role" defaultValue="">
									<option value="">All roles</option>
									<option value="user">User</option>
									<option value="admin">Admin</option>
									<option value="super_admin">Super Admin</option>
								</select>
							</label>
							<label>
								Sort
								<select name="sort" defaultValue="recent">
									<option value="recent">Newest</option>
									<option value="name">Name</option>
									<option value="activity">Last sign-in</option>
								</select>
							</label>
							<button type="submit" className="control">
								{t("Search", "ابحث")}
							</button>
						</form>
						{data?.users.map((user) => (
							<div className="employee-row" key={user.id}>
								<div>
									<div className="admin-person">
										{user.photo?.startsWith("https://") && (
											<img
												src={user.photo}
												alt=""
												width={30}
												height={30}
												referrerPolicy="no-referrer"
												loading="lazy"
											/>
										)}
										<strong dir="auto">{user.name || user.email}</strong>
									</div>
									<p dir="auto">{user.email}</p>
									<p>
										{user.role === "super_admin"
											? t("Super administrator", "مسؤول عام")
											: user.role === "admin"
												? t("Administrator", "مسؤول")
												: t("User", "مستخدم")}
										{" · "}
										<span className="status-badge" data-status={user.status}>
											{user.status === "active" ? t("Active", "نشط") : t("Suspended", "موقوف")}
										</span>
										{" · "}
										{t("Daily limit", "الحد اليومي")} {user.dailyLimit.toLocaleString(locale)}
									</p>
									<details>
										<summary>Account details</summary>
										<p>Account ID: {user.id}</p>
										{user.createdAt && (
											<p>Registered {new Date(user.createdAt).toLocaleDateString(locale)}</p>
										)}
										{user.generations !== undefined && (
											<p>
												{user.generations} generations · {user.dailyUsage ?? 0} today (UTC)
											</p>
										)}
									</details>
									{user.lastLoginAt && (
										<p>
											{t("Last login", "آخر تسجيل دخول")}{" "}
											{new Date(user.lastLoginAt).toLocaleString(locale)}
										</p>
									)}
								</div>
								{user.id !== session.actor.id &&
									(user.role === "user" || role === "super_admin") && (
										<form
											key={user.status + user.dailyLimit}
											className="employee-controls"
											onSubmit={(event) => {
												event.preventDefault();
												setActionError("");
												setPending({ user, form: new FormData(event.currentTarget) });
											}}
										>
											<label>
												{t("Status", "الحالة")}
												<select name="status" defaultValue={user.status}>
													<option value="active">{t("Active", "نشط")}</option>
													<option value="disabled">{t("Suspended", "موقوف")}</option>
												</select>
											</label>
											<label>
												{t("Daily limit", "الحد اليومي")}
												<input
													className="control"
													name="limit"
													type="number"
													min={0}
													max={1000}
													required
													defaultValue={user.dailyLimit}
												/>
											</label>
											{role === "super_admin" && (
												<label>
													Role
													<select name="role" defaultValue={user.role}>
														<option value="user">User</option>
														<option value="admin">Admin</option>
														<option value="super_admin">Super Admin</option>
													</select>
												</label>
											)}
											<button className="control" type="submit" disabled={busy}>
												{t("Review change", "راجع التغيير")}
											</button>
										</form>
									)}
							</div>
						))}
						{data && (filters.offset > 0 || data.users.length === 50) && (
							<div className="button-row">
								<button
									className="control"
									disabled={filters.offset === 0}
									type="button"
									onClick={() => setFilters({ ...filters, offset: filters.offset - 50 })}
								>
									{t("Previous", "السابق")}
								</button>
								<button
									className="control"
									disabled={data.users.length < 50 || filters.offset === 25_000}
									type="button"
									onClick={() => setFilters({ ...filters, offset: filters.offset + 50 })}
								>
									{t("Next", "التالي")}
								</button>
							</div>
						)}
					</section>
				)}
				{data && view === "audit" && (
					<section className="admin-sheet">
						<h2>{t("Account audit events", "سجل تغييرات الحسابات")}</h2>
						{data.audit.length === 0 && (
							<p>{t("No recent account changes.", "لا توجد تغييرات حديثة في الحسابات.")}</p>
						)}
						{data.audit.map((entry) => (
							<p key={entry.id}>
								{entry.action.replaceAll(/[._]/g, " ")}
								{" · "}
								<time dateTime={new Date(entry.createdAt).toISOString()}>
									{new Date(entry.createdAt).toLocaleString(locale)}
								</time>
								{" · "}
								{entry.actorId} → {entry.targetId}
								{entry.requestId && <small> · Request {entry.requestId}</small>}
							</p>
						))}
					</section>
				)}
				{pending && (
					<Modal
						open
						onOpenChange={(open) => {
							if (!open && !busy) setPending(null);
						}}
						title="Confirm account change"
						description={pending.user.email}
					>
						<div className="modal-actions button-row">
							<button
								type="button"
								className="control"
								disabled={busy}
								onClick={() => setPending(null)}
							>
								Cancel
							</button>
							<button
								type="button"
								className="control primary"
								disabled={busy}
								onClick={() => void update()}
							>
								{busy ? "Saving…" : "Confirm and reauthenticate"}
							</button>
							{actionError && <p role="alert">{actionError}</p>}
						</div>
					</Modal>
				)}
			</div>
		</div>
	);
}
