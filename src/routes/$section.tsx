import { UsageSummary } from "../client/account/UsageSummary.tsx";
import { SelectField } from "../client/ui/SelectField.tsx";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { usePreferences } from "../client/App.tsx";
import { accountStates } from "../client/account/session.ts";
import type { AccountState } from "../client/account/session.ts";
import { HistoryPage } from "../client/account/HistoryPage.tsx";
import { StyleStudioPage } from "../client/account/StyleStudioPage.tsx";
import { LearningCenter } from "../client/account/LearningCenter.tsx";

const sections = ["profiles", "history", "feedback", "settings"] as const;
type Section = (typeof sections)[number];

export const Route = createFileRoute("/$section")({
	loader: ({ params }) => {
		const { section } = params;
		if (accountStates.has(section as AccountState) || section === "privacy" || section === "terms")
			return null;
		if (!sections.includes(section as Section)) throw notFound();
		return section as Section;
	},
	component: SectionPage,
});

function SectionPage() {
	const section = Route.useLoaderData();
	const { locale, theme, toggleLocale, setTheme } = usePreferences();
	if (!section) return null;
	if (section === "history") return <HistoryPage />;
	if (section === "profiles") return <StyleStudioPage />;
	if (section === "feedback") return <LearningCenter />;
	const ar = locale === "ar";
	return (
		<section className="tool-page settings-page">
			<div className="tool-heading">
				<span className="tool-symbol">
					<Settings size={24} />
				</span>
				<h1>{ar ? "الإعدادات" : "Settings"}</h1>
			</div>
			<div className="settings-section">
				<div className="setting-row">
					<div>
						<strong>{ar ? "المظهر" : "Appearance"}</strong>
						<p>{ar ? "اختر مظهر مساحة العمل." : "Choose how the workspace looks."}</p>
					</div>
					<SelectField
						label={ar ? "المظهر" : "Appearance"}
						value={theme}
						onChange={(value) =>
							setTheme(value === "dark" ? "dark" : value === "light" ? "light" : "system")
						}
						options={[
							{ value: "system", label: ar ? "النظام" : "System" },
							{ value: "light", label: ar ? "فاتح" : "Light" },
							{ value: "dark", label: ar ? "داكن" : "Dark" },
						]}
					/>
				</div>
				<div className="setting-row">
					<div>
						<strong>{ar ? "لغة الواجهة" : "Interface language"}</strong>
						<p>{ar ? "تُطبّق على القوائم والأزرار." : "Applies to navigation and controls."}</p>
					</div>
					<SelectField
						label={ar ? "لغة الواجهة" : "Interface language"}
						value={locale}
						onChange={(value) => {
							if (value !== locale) toggleLocale();
						}}
						options={[
							{ value: "en", label: "English", lang: "en" },
							{ value: "ar", label: "العربية", lang: "ar" },
						]}
					/>
				</div>
			</div>
			<UsageSummary />
			<div className="settings-section">
				<h2>{ar ? "الحساب والخصوصية" : "Account and privacy"}</h2>
				<div className="settings-links">
					<Link to="/account" className="control">
						{ar ? "ملفي الشخصي" : "My profile"}
					</Link>
					<Link to="/account" hash="message-history-preferences" className="control">
						{ar ? "تفضيلات السجل" : "History preferences"}
					</Link>
					<Link to="/$section" params={{ section: "feedback" }} className="control">
						{ar ? "مركز التعلّم" : "Learning Center"}
					</Link>
				</div>
			</div>
		</section>
	);
}
