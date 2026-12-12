import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Administration, Membership, Role } from "../../shared/account.ts";
import { usePreferences } from "../App.tsx";
import { AccountStatus } from "./AccountStatus.tsx";
import { AccountError, accountRequest, useAccount } from "./session.ts";

function Dashboard({ membership }: { membership: Membership }) {
	const { locale } = usePreferences();
	const { refresh } = useAccount();
	const ar = locale === "ar";
	const t = (en: string, arabic: string) => (ar ? arabic : en);
	const roles: Record<Role, string> = {
		member: t("Employee", "موظف"),
		admin: t("Admin", "مسؤول"),
		owner: t("Owner", "مالك"),
	};
	const actionLabels: Record<string, string> = {
		"invitation.created": t("Invitation created", "تم إنشاء دعوة"),
		"invitation.revoked": t("Invitation revoked", "تم إلغاء دعوة"),
		"membership.updated": t("Membership updated", "تم تحديث العضوية"),
		"organization.renamed": t("Organization renamed", "تم تغيير اسم المؤسسة"),
	};
	const isOwner = membership.role === "owner";
	const prefix = `/api/v1/orgs/${encodeURIComponent(membership.orgId)}/admin`;
	const [data, setData] = useState<Administration | null>(null);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [busy, setBusy] = useState(false);
	const [filters, setFilters] = useState({ q: "", status: "", page: 1 });
	const [revision, setRevision] = useState(0);
	const { q, status, page } = filters;
	useEffect(() => {
		const abort = new AbortController();
		const params = new URLSearchParams({ q, status, page: String(page) });
		void accountRequest<Administration>(
			prefix + "/dashboard?" + params,
			"GET",
			undefined,
			abort.signal,
		)
			.then((value) => {
				if (!abort.signal.aborted) setData(value);
			})
			.catch(() => {
				if (!abort.signal.aborted)
					setError(ar ? "تعذّر تحميل بيانات الموظفين." : "Could not load employee records.");
			});
		return () => abort.abort();
	}, [ar, page, prefix, q, revision, status]);
	async function mutate(path: string, method: string, body?: unknown) {
		setBusy(true);
		setError("");
		setNotice("");
		try {
			await accountRequest(prefix + path, method, body);
			setRevision((current) => current + 1);
			setNotice(t("Change saved.", "تم حفظ التغيير."));
			await refresh();
		} catch (failure) {
			setError(
				failure instanceof AccountError && failure.code === "LAST_ADMIN"
					? t("At least one active owner is required.", "يجب إبقاء مالك نشط واحد على الأقل.")
					: t(
							"Change could not be saved. Check the permissions and submitted fields.",
							"تعذّر حفظ التغيير. تحقّق من الصلاحيات والحقول.",
						),
			);
		} finally {
			setBusy(false);
		}
	}
	function filter(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const input = new FormData(event.currentTarget);
		const search = input.get("search");
		const selectedStatus = input.get("status");
		setError("");
		setFilters({
			q: typeof search === "string" ? search : "",
			status: typeof selectedStatus === "string" ? selectedStatus : "",
			page: 1,
		});
	}
	return (
		<>
			<section className="panel section-panel account-panel">
				<h2>{t("Invite an employee", "دعوة موظف")}</h2>
				<p>
					{t(
						"Team invitations are separate from Google sign-in.",
						"دعوات الفريق منفصلة عن تسجيل الدخول عبر Google.",
					)}
				</p>
				<form
					className="account-fields"
					onSubmit={(event) => {
						event.preventDefault();
						const form = new FormData(event.currentTarget);
						void mutate("/invitations", "POST", {
							email: form.get("email"),
							role: form.get("role"),
						});
					}}
				>
					<label>
						{t("Work email", "بريد العمل")}
						<input className="control" name="email" type="email" required maxLength={254} />
					</label>
					<label>
						{t("Role", "الدور")}
						<select name="role">
							<option value="member">{roles.member}</option>
							{isOwner && <option value="admin">{roles.admin}</option>}
						</select>
					</label>
					<button className="control primary" disabled={busy} type="submit">
						{t("Approve invitation", "اعتمد الدعوة")}
					</button>
				</form>
				{error && (
					<p role="alert" className="form-error">
						{error}
					</p>
				)}
				{notice && <p role="status">{notice}</p>}
			</section>
			<section className="panel section-panel account-panel" aria-busy={!data && !error}>
				<h2>{t("Employees", "الموظفون")}</h2>
				<form className="account-fields" onSubmit={filter}>
					<label>
						{t("Name or email", "الاسم أو البريد")}
						<input className="control" name="search" type="search" maxLength={100} />
					</label>
					<label>
						{t("Status", "الحالة")}
						<select name="status">
							<option value="">{t("All", "الكل")}</option>
							<option value="active">{t("Active", "نشط")}</option>
							<option value="disabled">{t("Suspended", "موقوف")}</option>
						</select>
					</label>
					<button className="control" type="submit">
						{t("Search", "ابحث")}
					</button>
				</form>
				{!data && !error && <p role="status">{t("Loading employees…", "جارٍ تحميل الموظفين…")}</p>}
				{data?.employees.length === 0 && (
					<p>{t("No employees match these filters.", "لا يوجد موظفون مطابقون.")}</p>
				)}
				{data?.employees.map((employee) => (
					<div className="employee-row" key={employee.id}>
						<div>
							<strong dir="auto">{employee.name ?? employee.email}</strong>
							{employee.name && <p dir="auto">{employee.email}</p>}
							<p>
								{roles[employee.role]} ·{" "}
								<span className="status-badge" data-status={employee.status}>
									{employee.status === "active" ? t("Active", "نشط") : t("Suspended", "موقوف")}
								</span>
								{" · "}
								{employee.onboarded
									? t("Onboarded", "مكتمل الإعداد")
									: t("Onboarding pending", "الإعداد قيد الانتظار")}
							</p>
							<p>
								{t("Last login", "آخر تسجيل دخول")}{" "}
								{employee.lastLoginAt
									? new Date(employee.lastLoginAt).toLocaleString(locale)
									: t("Unavailable", "غير متوفر")}
							</p>
						</div>
						{(isOwner || employee.role === "member") && (
							<form
								className="employee-controls"
								key={employee.role + employee.status}
								onSubmit={(event) => {
									event.preventDefault();
									const form = new FormData(event.currentTarget);
									void mutate("/members/" + encodeURIComponent(employee.id), "PATCH", {
										role: form.get("role"),
										status: form.get("status"),
									});
								}}
							>
								<label>
									{t("Role", "الدور")}
									<select name="role" defaultValue={employee.role}>
										<option value="member">{roles.member}</option>
										{isOwner && (
											<>
												<option value="admin">{roles.admin}</option>
												<option value="owner">{roles.owner}</option>
											</>
										)}
									</select>
								</label>
								<label>
									{t("Status", "الحالة")}
									<select name="status" defaultValue={employee.status}>
										<option value="active">{t("Active", "نشط")}</option>
										<option value="disabled">{t("Suspended", "موقوف")}</option>
									</select>
								</label>
								<button className="control" type="submit" disabled={busy}>
									{t("Save", "احفظ")}
								</button>
							</form>
						)}
					</div>
				))}
				{data && (page > 1 || data.employees.length === 50) && (
					<div className="button-row">
						<button
							className="control"
							type="button"
							disabled={page === 1}
							onClick={() => setFilters({ ...filters, page: page - 1 })}
						>
							{t("Previous", "السابق")}
						</button>
						<button
							className="control"
							type="button"
							disabled={data.employees.length < 50 || page === 500}
							onClick={() => setFilters({ ...filters, page: page + 1 })}
						>
							{t("Next", "التالي")}
						</button>
					</div>
				)}
			</section>
			{data && (
				<section className="panel section-panel account-panel">
					<h2>{t("Pending invitations", "الدعوات المعلّقة")}</h2>
					{data.invitations.length === 0 && (
						<p>{t("No pending invitations.", "لا توجد دعوات معلّقة.")}</p>
					)}
					{data.invitations.map((invite) => (
						<div className="employee-row" key={invite.id}>
							<span dir="auto">
								{invite.email} · {roles[invite.role]} ·{" "}
								{new Date(invite.expiresAt).toLocaleDateString(locale)}
							</span>
							{(isOwner || invite.role === "member") && (
								<button
									type="button"
									className="control"
									disabled={busy}
									onClick={() =>
										void mutate("/invitations/" + encodeURIComponent(invite.id), "DELETE")
									}
								>
									{t("Revoke", "ألغِ")}
								</button>
							)}
						</div>
					))}
				</section>
			)}
			{isOwner && (
				<section className="panel section-panel account-panel">
					<h2>{t("Organization settings", "إعدادات المؤسسة")}</h2>
					<form
						className="account-fields"
						onSubmit={(event) => {
							event.preventDefault();
							const form = new FormData(event.currentTarget);
							void mutate("/settings", "PATCH", { name: form.get("name") });
						}}
					>
						<label>
							{t("Organization name", "اسم المؤسسة")}
							<input
								className="control"
								name="name"
								required
								maxLength={100}
								defaultValue={membership.organizationName}
							/>
						</label>
						<button className="control" type="submit" disabled={busy}>
							{t("Save name", "احفظ الاسم")}
						</button>
					</form>
				</section>
			)}
			{data && (
				<section className="panel section-panel account-panel">
					<h2>{t("Organization activity", "نشاط المؤسسة")}</h2>
					<p>
						{t("Generation attempts in the past 30 days", "محاولات إنشاء الرسائل في آخر ٣٠ يومًا")}{" "}
						{data.usage.attempts.toLocaleString(locale)}
					</p>
					<p>
						{t("Successful generations", "عمليات الإنشاء الناجحة")}{" "}
						{data.usage.successful.toLocaleString(locale)}
					</p>
					<h3>{t("Recent account changes", "التغييرات الأخيرة على الحسابات")}</h3>
					{data.audit.length === 0 && (
						<p>{t("No account changes recorded.", "لا توجد تغييرات مسجّلة.")}</p>
					)}
					<ul>
						{data.audit.map((entry) => (
							<li key={entry.id}>
								{actionLabels[entry.action] ?? t("Organization activity", "نشاط المؤسسة")}
								{" · "}
								<time dateTime={new Date(entry.createdAt).toISOString()}>
									{new Date(entry.createdAt).toLocaleString(locale)}
								</time>
							</li>
						))}
					</ul>
				</section>
			)}
		</>
	);
}

export function AdminPage() {
	const { locale } = usePreferences();
	const { session, state } = useAccount();
	const [selected, setSelected] = useState("");
	if (!session) return <AccountStatus state={state} />;
	const memberships = session.memberships.filter(
		(membership) => membership.capabilities.administerOrganization,
	);
	const membership =
		memberships.find((candidate) => candidate.orgId === selected) ?? memberships[0];
	if (!membership || !session.profile) return <AccountStatus state="access-denied" />;
	return (
		<>
			<div className="tool-heading account-heading">
				<span className="tool-symbol">
					<Users size={24} />
				</span>
				<h1>{locale === "ar" ? "إدارة المؤسسة" : "Organization administration"}</h1>
			</div>
			{memberships.length > 1 && (
				<label className="org-select">
					{locale === "ar" ? "المؤسسة" : "Organization"}
					<select
						aria-label={locale === "ar" ? "المؤسسة" : "Organization"}
						value={membership.orgId}
						onChange={(event) => setSelected(event.target.value)}
					>
						{memberships.map(({ orgId, organizationName }) => (
							<option key={orgId} value={orgId}>
								{organizationName}
							</option>
						))}
					</select>
				</label>
			)}
			<Dashboard key={membership.orgId} membership={membership} />
		</>
	);
}
