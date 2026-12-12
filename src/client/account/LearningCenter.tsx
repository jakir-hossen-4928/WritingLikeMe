import { BookOpen, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import {
	learningLanguage,
	learningLanguages,
	ruleCategories,
	rules,
} from "../../shared/learning.ts";
import type { LearningOverview } from "../../shared/learning.ts";
import { usePreferences } from "../App.tsx";
import { accountRequest, useAccount } from "./session.ts";

const endpoint = "/api/v1/me/learning";

export function LearningCenter() {
	const { locale } = usePreferences();
	const { refresh } = useAccount();
	const [data, setData] = useState<LearningOverview>();
	const [error, setError] = useState(false);
	const [busy, setBusy] = useState(false);
	const [search, setSearch] = useState("");
	const [language, setLanguage] = useState("");
	const [reset, setReset] = useState(false);
	const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
	const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
	const statusLabels = {
		processing: t("Analyzing", "جارٍ التحليل"),
		failed: t("Analysis failed", "تعذّر التحليل"),
		none: t("No suggestion", "لا يوجد اقتراح"),
		pending: t("For review", "للمراجعة"),
		accepted: t("Accepted", "مقبول"),
		rejected: t("Rejected", "مرفوض"),
		superseded: t("Replaced", "تم الاستبدال"),
	};

	useEffect(() => {
		const controller = new AbortController();
		void accountRequest<LearningOverview>(endpoint, "GET", undefined, controller.signal)
			.then(setData)
			.catch(() => {
				if (!controller.signal.aborted) setError(true);
			});
		return () => controller.abort();
	}, []);
	async function change(action: Record<string, unknown>) {
		setBusy(true);
		setError(false);
		try {
			await accountRequest(endpoint, "POST", action);
			setReset(false);
		} catch {
			setError(true);
		} finally {
			try {
				setData(await accountRequest<LearningOverview>(endpoint));
				if (action.action === "settings") await refresh();
			} catch {
				setError(true);
			}
			setBusy(false);
		}
	}
	return (
		<section className="panel section-panel account-panel learning-panel">
			<div className="tool-heading account-heading">
				<span className="tool-symbol">
					<BookOpen size={24} />
				</span>
				<h1>{t("Learning Center", "مركز التعلّم")}</h1>
			</div>
			{error && (
				<p role="alert">
					{t(
						"Could not finish the learning request. Try again.",
						"تعذّر إكمال طلب التعلّم. حاول مجددًا.",
					)}
				</p>
			)}
			{!data && !error && (
				<p role="status">{t("Loading learning history…", "جارٍ تحميل سجل التعلّم…")}</p>
			)}
			{busy && <p role="status">{t("Updating…", "جارٍ التحديث…")}</p>}
			{data && (
				<>
					<div className="learning-consent">
						<span className="round-icon">
							<ShieldCheck size={20} />
						</span>
						<div>
							<strong>
								{data.enabled
									? t("Learning is enabled", "التعلّم مفعّل")
									: t("Learning is paused or disabled", "التعلّم متوقف")}
							</strong>
							<p>
								{t(
									"Review and approve suggestions before they affect future drafts.",
									"راجع الاقتراحات ووافق عليها قبل تطبيقها على المسودات القادمة.",
								)}
							</p>
						</div>
						<a className="control" href="#learning-settings">
							{t("Learning preferences", "تفضيلات التعلّم")}
						</a>
					</div>
					<nav
						className="learning-jumps"
						aria-label={t("Learning Center sections", "أقسام مركز التعلّم")}
					>
						<a href="#learning-review">{t("For review", "للمراجعة")}</a>
						<a href="#learning-history">{t("Correction history", "سجل التصحيحات")}</a>
						<a href="#learning-versions">{t("Version history", "سجل الإصدارات")}</a>
					</nav>
					<dl className="summary-metrics">
						{(
							[
								["approved", t("Approved corrections", "التصحيحات المعتمدة")],
								["pending", t("Pending suggestions", "الاقتراحات المعلّقة")],
								["accepted", t("Accepted suggestions", "الاقتراحات المقبولة")],
								["rejected", t("Rejected suggestions", "الاقتراحات المرفوضة")],
								["active", t("Active language profiles", "ملفات اللغات النشطة")],
							] as const
						).map(([key, label]) => (
							<div key={key}>
								<dt>{label}</dt>
								<dd>{data.counts[key].toLocaleString(locale)}</dd>
							</div>
						))}
					</dl>
					<h2 id="learning-review">{t("Suggestions for review", "اقتراحات للمراجعة")}</h2>
					{!data.corrections.some((item) => item.status === "pending") && (
						<p>{t("No suggestions to review.", "لا توجد اقتراحات للمراجعة.")}</p>
					)}
					{data.corrections
						.filter((item) => item.status === "pending")
						.map((item) => {
							const latest = data.versions.find((version) => version.language === item.language);
							const category =
								item.updatedRule && ruleCategories[item.updatedRule][locale === "ar" ? 1 : 0];
							return (
								<article className="employee-row learning-review" key={item.id}>
									<strong>
										{learningLanguages[item.language]} · {t("Tentative suggestion", "اقتراح مبدئي")}
										{category && ` · ${category}`}
									</strong>
									<p>
										{t("Current", "الحالي")} ·{" "}
										{latest?.rules.map((rule) => rules[rule]).join(" ") ||
											t("No inferred preferences", "لا توجد تفضيلات مستنتجة")}
									</p>
									<p>
										{t("Proposed", "المقترح")} · {item.updatedRule && rules[item.updatedRule]}
									</p>
									<p>{t("Based on one approved correction.", "بناءً على تصحيح معتمد واحد.")}</p>
									<details>
										<summary>{t("View evidence", "اعرض الدليل")}</summary>
										<strong>{t("Original draft", "المسودة الأصلية")}</strong>
										<p dir="auto" className="whitespace-pre-wrap">
											{item.original}
										</p>
										<strong>{t("Your correction", "تصحيحك")}</strong>
										<p dir="auto" className="whitespace-pre-wrap">
											{item.edited}
										</p>
										<time dateTime={new Date(item.createdAt).toISOString()}>
											{new Date(item.createdAt).toLocaleString(locale)}
										</time>
									</details>
									<div className="button-row">
										<button
											className="control"
											disabled={busy}
											onClick={() =>
												void change({
													action: "accept",
													id: item.id,
													revision: latest?.revision ?? 0,
												})
											}
										>
											{t("Accept", "اقبل")}
										</button>
										<button
											className="control"
											disabled={busy}
											onClick={() =>
												void change({
													action: "reject",
													id: item.id,
													reason: rejectionReasons[item.id],
												})
											}
										>
											{t("Reject", "ارفض")}
										</button>
										<label>
											{t("Edit suggestion", "عدّل الاقتراح")}{" "}
											<select
												disabled={busy}
												value={item.updatedRule ?? ""}
												onChange={(event) =>
													void change({ action: "edit", id: item.id, rule: event.target.value })
												}
											>
												{Object.entries(rules)
													.filter(([key]) => key !== "saudi" || item.language === "ar")
													.map(([key, label]) => (
														<option key={key} value={key}>
															{label}
														</option>
													))}
											</select>
										</label>
									</div>
									<label>
										{t("Rejection reason (optional)", "سبب الرفض (اختياري)")}{" "}
										<input
											className="control"
											maxLength={250}
											value={rejectionReasons[item.id] ?? ""}
											onChange={(event) =>
												setRejectionReasons({ ...rejectionReasons, [item.id]: event.target.value })
											}
										/>
									</label>
								</article>
							);
						})}
					<h2 id="learning-history">{t("Correction history", "سجل التصحيحات")}</h2>
					<div className="button-row">
						<label>
							{t("Search corrections", "ابحث في التصحيحات")}{" "}
							<input
								className="control"
								value={search}
								onChange={(event) => setSearch(event.target.value)}
							/>
						</label>
						<label>
							{t("Language", "اللغة")}{" "}
							<select value={language} onChange={(event) => setLanguage(event.target.value)}>
								<option value="">{t("All languages", "كل اللغات")}</option>
								{Object.entries(learningLanguages).map(([key, label]) => (
									<option key={key} value={key}>
										{label}
									</option>
								))}
							</select>
						</label>
					</div>
					{!data.corrections.length && (
						<p>
							{t(
								"Corrections you submit from the workspace will appear here.",
								"ستظهر هنا التصحيحات التي ترسلها من مساحة العمل.",
							)}
						</p>
					)}
					{data.corrections
						.filter(
							(item) =>
								(!language || item.language === language) &&
								(item.original + " " + item.edited).toLowerCase().includes(search.toLowerCase()),
						)
						.map((item) => (
							<details id={`correction-${item.id}`} key={item.id} className="employee-row">
								<summary>
									{learningLanguages[item.language]}
									{" · "}
									<span className="status-badge" data-status={item.status}>
										{statusLabels[item.status]}
									</span>
									{" · "}
									{new Date(item.createdAt).toLocaleDateString(locale)}
								</summary>
								<p dir="auto" className="whitespace-pre-wrap">
									{item.original}
								</p>
								<p dir="auto" className="whitespace-pre-wrap">
									{item.edited}
								</p>
								{item.updatedRule && <p>{rules[item.updatedRule]}</p>}
								{item.reason && <p dir="auto">{item.reason}</p>}
								<button
									className="control"
									disabled={busy}
									onClick={() => void change({ action: "delete", id: item.id })}
								>
									{t("Delete correction", "احذف التصحيح")}
								</button>
							</details>
						))}
					<h2 id="learning-versions">
						{t("Profile version history", "إصدارات ملف أسلوب الكتابة")}
					</h2>
					{!data.versions.length && (
						<p>{t("No learned profile versions yet.", "لا توجد إصدارات متعلّمة بعد.")}</p>
					)}
					{data.versions.map((version) => {
						const latest = data.versions.find((item) => item.language === version.language);
						return (
							<article key={version.language + version.revision} className="employee-row">
								<strong>
									{learningLanguages[version.language]} · {t("Version", "الإصدار")}{" "}
									{version.revision}
								</strong>
								<p>{version.rules.map((rule) => rules[rule]).join(" ")}</p>
								{data.corrections.some((item) => item.id === version.correctionId) && (
									<a href={`#correction-${version.correctionId}`}>
										{t("View correction", "اعرض التصحيح")}
									</a>
								)}
								<time dateTime={new Date(version.createdAt).toISOString()}>
									{new Date(version.createdAt).toLocaleString(locale)}
								</time>
								{latest && latest.revision !== version.revision && (
									<button
										className="control"
										disabled={busy}
										onClick={() =>
											void change({
												action: "restore",
												language: learningLanguage.parse(version.language),
												from: version.revision,
												revision: latest.revision,
											})
										}
									>
										{t("Restore version", "استعد الإصدار")}
									</button>
								)}
							</article>
						);
					})}
					<h2 id="learning-settings">{t("Learning settings", "إعدادات التعلّم")}</h2>
					<p>
						{t(
							"Learning uses only corrections you explicitly submit. Correction history is retained separately from drafts.",
							"يستخدم التعلّم التصحيحات التي ترسلها صراحةً فقط. يُحفظ سجل التصحيحات منفصلًا عن المسودات.",
						)}
					</p>
					<div className="button-row">
						<button
							className="control"
							disabled={busy}
							onClick={() =>
								void change({
									action: "settings",
									enabled: !data.enabled,
									retentionDays: data.retentionDays,
								})
							}
						>
							{data.enabled
								? t("Pause learning", "أوقف التعلّم مؤقتًا")
								: t("Enable learning", "فعّل التعلّم")}
						</button>
						<label>
							{t("Correction retention", "مدة الاحتفاظ بالتصحيحات")}{" "}
							<select
								value={data.retentionDays}
								disabled={busy}
								onChange={(event) =>
									void change({
										action: "settings",
										enabled: data.enabled,
										retentionDays: Number(event.target.value),
									})
								}
							>
								{[7, 30, 90].map((days) => (
									<option key={days} value={days}>
										{days} {t("days", "يومًا")}
									</option>
								))}
							</select>
						</label>
						<button className="control" disabled={busy} onClick={() => setReset(!reset)}>
							{t("Reset learning history", "امسح سجل التعلّم")}
						</button>
					</div>
					{reset && (
						<div className="button-row">
							<p>
								{t(
									"Delete corrections and learned preferences?",
									"هل تريد حذف التصحيحات والتفضيلات المتعلّمة؟",
								)}
							</p>
							<button
								className="control"
								disabled={busy}
								onClick={() => void change({ action: "reset" })}
							>
								{t("Confirm reset", "أكّد الحذف")}
							</button>
						</div>
					)}
				</>
			)}
		</section>
	);
}
