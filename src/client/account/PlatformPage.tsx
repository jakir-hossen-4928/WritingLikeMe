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
		onboarded: number;
		lastLoginAt: number | null;
	}>;
	totals: { total: number; active: number; suspended: number };
	usage: { attempts: number; successful: number };
	audit: Array<{
		id: string;
		action: string;
		actorId: string;
		targetId: string;
		createdAt: number;
	}>;
	database: string;
	aiConfigured: boolean;
};
export function PlatformPage() {
	const { session, state } = useAccount();
	const { locale } = usePreferences();
	const ar = locale === "ar";
	const t = (en: string, arabic: string) => (ar ? arabic : en);
	const [data, setData] = useState<Dashboard | null>(null);
	const [filters, setFilters] = useState({ q: "", offset: 0 });
	const [version, setVersion] = useState(0);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(false);
	const role = session?.actor.role;
	useEffect(() => {
		if (!role || role === "user") return;
		const abort = new AbortController();
		void accountRequest<Dashboard>(
			"/api/v1/platform/admin?" +
				new URLSearchParams({ q: filters.q, offset: String(filters.offset) }),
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
	}, [filters, role, version]);
	if (!session) return <AccountStatus state={state} />;
	if (session.actor.role === "user") return <AccountStatus state="access-denied" />;
	async function update(id: string, form: FormData) {
		setBusy(true);
		setError(false);
		try {
			await accountRequest("/api/v1/platform/admin/users/" + encodeURIComponent(id), "PATCH", {
				status: form.get("status"),
				limit: Number(form.get("limit")),
			});
			setVersion((value) => value + 1);
		} catch {
			setError(true);
		} finally {
			setBusy(false);
		}
	}
	return (
		<>
			<h1>{t("Platform administration", "إدارة المنصة")}</h1>
			{error && (
				<p role="alert" className="form-error">
					{t("Could not complete the request.", "تعذّر إكمال الطلب.")}
				</p>
			)}
			<section className="panel section-panel account-panel" aria-busy={!data && !error}>
				<h2>{t("Registered users", "المستخدمون المسجلون")}</h2>
				{data && (
					<p>
						{t("Total", "الإجمالي")} {data.totals.total} · {t("Active", "نشط")} {data.totals.active}{" "}
						· {t("Suspended", "موقوف")} {data.totals.suspended}
					</p>
				)}
				<form
					className="account-fields"
					onSubmit={(event) => {
						event.preventDefault();
						const q = new FormData(event.currentTarget).get("q");
						setFilters({ q: typeof q === "string" ? q : "", offset: 0 });
					}}
				>
					<label>
						{t("Name or email", "الاسم أو البريد")}
						<input className="control" name="q" type="search" maxLength={100} />
					</label>
					<button type="submit" className="control">
						{t("Search", "ابحث")}
					</button>
				</form>
				{data?.users.map((user) => (
					<div className="employee-row" key={user.id}>
						<div>
							<strong dir="auto">{user.name || user.email}</strong>
							<p dir="auto">{user.email}</p>
							<p>
								{user.role} ·{" "}
								{user.status === "active" ? t("Active", "نشط") : t("Suspended", "موقوف")} ·{" "}
								{t("Daily limit", "الحد اليومي")} {user.dailyLimit}
							</p>
							{user.lastLoginAt && (
								<p>
									{t("Last login", "آخر تسجيل دخول")}{" "}
									{new Date(user.lastLoginAt).toLocaleString(locale)}
								</p>
							)}
						</div>
						{user.id !== session.actor.id &&
							(user.role === "user" || (role === "super_admin" && user.role === "admin")) && (
								<form
									key={user.status + user.dailyLimit}
									className="employee-controls"
									onSubmit={(event) => {
										event.preventDefault();
										void update(user.id, new FormData(event.currentTarget));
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
									<button className="control" type="submit" disabled={busy}>
										{t("Save", "احفظ")}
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
			{data && (
				<section className="panel section-panel account-panel">
					<h2>{t("System health and usage", "حالة النظام والاستخدام")}</h2>
					<p>
						{t("Database responding", "قاعدة البيانات متاحة")} ·{" "}
						{data.aiConfigured
							? t("Workers AI configured", "تم إعداد Workers AI")
							: t(
									"Workers AI is unavailable in this environment",
									"Workers AI غير متاح في هذه البيئة",
								)}
					</p>
					<p>
						{t("Generation attempts in the last 30 days", "محاولات الإنشاء في آخر ٣٠ يومًا")}{" "}
						{data.usage.attempts} · {t("Successful", "ناجح")} {data.usage.successful}
					</p>
					<h2>{t("Account audit events", "سجل تغييرات الحسابات")}</h2>
					{data.audit.map((entry) => (
						<p key={entry.id}>
							{entry.action} · {new Date(entry.createdAt).toLocaleString(locale)}
						</p>
					))}
				</section>
			)}
		</>
	);
}
