import { Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { learningLanguages, rules } from "../../shared/learning.ts";
import type { LearningVersion } from "../../shared/learning.ts";
import { usePreferences } from "../App.tsx";
import { accountRequest, useAccount } from "./session.ts";

export function StyleStudioPage() {
	const { locale } = usePreferences();
	const { session } = useAccount();
	const profile = session?.profile;
	const ar = locale === "ar";
	const [versions, setVersions] = useState<LearningVersion[] | null>(null);
	const [error, setError] = useState(false);
	useEffect(() => {
		const controller = new AbortController();
		void accountRequest<{ versions: LearningVersion[] }>(
			"/api/v1/me/learning?view=profiles",
			"GET",
			undefined,
			controller.signal,
		)
			.then((result) => {
				if (!controller.signal.aborted) setVersions(result.versions);
			})
			.catch(() => {
				if (!controller.signal.aborted) setError(true);
			});
		return () => controller.abort();
	}, []);

	return (
		<section className="panel section-panel account-panel">
			<div className="tool-heading account-heading">
				<span className="tool-symbol">
					<Sparkles size={24} />
				</span>
				<h1>{ar ? "استوديو الأسلوب" : "Style Studio"}</h1>
			</div>
			<h2>{ar ? "ملف أسلوب الكتابة" : "Writing profile"}</h2>
			{profile && (
				<p>
					{ar ? "لغة الكتابة الافتراضية" : "Default writing language"}
					{" · "}
					{profile.outputLanguage === "ar"
						? ar
							? "العربية"
							: "Arabic"
						: ar
							? "الإنجليزية"
							: "English"}
				</p>
			)}
			<p dir="auto" className="whitespace-pre-wrap break-words">
				{profile?.styleNotes ||
					(ar ? "لا توجد تفضيلات محفوظة للأسلوب." : "No writing style preferences saved.")}
			</p>
			<Link className="control" to="/account" hash="writing-style-notes">
				{ar ? "عدّل تفضيلات أسلوب الكتابة" : "Edit writing style preferences"}
			</Link>
			<h2>{ar ? "التفضيلات المتعلّمة" : "Approved learned preferences"}</h2>
			{error && (
				<p role="alert">
					{ar ? "تعذّر تحميل تفضيلات التعلّم." : "Could not load learned preferences."}
				</p>
			)}
			{!versions && !error && (
				<p role="status">{ar ? "جارٍ تحميل التفضيلات…" : "Loading learned preferences…"}</p>
			)}
			{versions && !versions.some((version) => version.rules.length > 0) && (
				<p>{ar ? "لا توجد تفضيلات متعلّمة معتمدة بعد." : "No approved learned preferences yet."}</p>
			)}
			{versions
				?.filter((version) => version.rules.length > 0)
				.map((version) => (
					<div className="employee-row" key={version.language}>
						<strong>{learningLanguages[version.language]}</strong>
						<ul>
							{version.rules.map((rule) => (
								<li key={rule}>{rules[rule]}</li>
							))}
						</ul>
					</div>
				))}
			<Link className="control" to="/$section" params={{ section: "feedback" }}>
				{ar ? "مركز التعلّم" : "Learning Center"}
			</Link>
		</section>
	);
}
