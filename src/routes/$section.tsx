import { createFileRoute, notFound } from "@tanstack/react-router";
import { sections, usePreferences } from "../client/App.tsx";
import { accountStates } from "../client/account/session.ts";
import type { AccountState } from "../client/account/session.ts";
import { HistoryPage } from "../client/account/HistoryPage.tsx";
import { StyleStudioPage } from "../client/account/StyleStudioPage.tsx";
import { LearningCenter } from "../client/account/LearningCenter.tsx";

export const Route = createFileRoute("/$section")({
	loader: ({ params }) => {
		const { section } = params;
		if (accountStates.has(section as AccountState) || section === "privacy" || section === "terms")
			return null;
		if (!Object.hasOwn(sections, section)) throw notFound();
		return section as keyof typeof sections;
	},
	component: SectionPage,
});

function SectionPage() {
	const section = Route.useLoaderData();
	const { locale, theme, toggleLocale, toggleTheme } = usePreferences();
	if (!section) return null;
	if (section === "history") return <HistoryPage />;
	if (section === "profiles") return <StyleStudioPage />;
	if (section === "feedback") return <LearningCenter />;
	const i = locale === "ar" ? 1 : 0;
	const { icon: Icon, empty, detail, [locale]: title } = sections[section];
	return (
		<>
			<h1>{title}</h1>
			<div className="panel section-panel">
				<span className="empty-icon">
					<Icon size={23} aria-hidden="true" />
				</span>
				<h2>{empty[i]}</h2>
				<p>{detail[i]}</p>
				{section === "settings" && (
					<div className="button-row mt-4">
						<button type="button" className="control" onClick={toggleTheme}>
							{theme === "dark"
								? i
									? "المظهر الفاتح"
									: "Light theme"
								: i
									? "المظهر الداكن"
									: "Dark theme"}
						</button>
						<button type="button" className="control" onClick={toggleLocale}>
							{i ? "English interface" : "واجهة عربية"}
						</button>
					</div>
				)}
			</div>
		</>
	);
}
