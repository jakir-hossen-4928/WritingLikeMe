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
	const [versions, setVersions] = useState<LearningVersion[]>();
	useEffect(() => {
		const controller = new AbortController();
		void accountRequest<{ versions: LearningVersion[] }>(
			"/api/v1/me/learning?view=profiles",
			"GET",
			undefined,
			controller.signal,
		)
			.then((result) => setVersions(result.versions))
			.catch(() => {});
		return () => controller.abort();
	}, []);

	return (
		<section className="panel section-panel account-panel">
			<h1>{ar ? "استوديو الأسلوب" : "Style Studio"}</h1>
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
