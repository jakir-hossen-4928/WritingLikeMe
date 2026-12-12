import { useAccount } from "../account/session.ts";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
export type Theme = "light" | "dark" | "system";
type Preferences = {
	ready: boolean;
	locale: "en" | "ar";
	theme: Theme;
	resolvedTheme: "light" | "dark";
	setTheme: (theme: Theme) => void;
	toggleTheme: () => void;
	toggleLocale: () => void;
};
const Context = createContext<Preferences | null>(null);
export function usePreferences() {
	const value = useContext(Context);
	if (!value) throw new Error("Missing workspace preferences");
	return value;
}
export function PreferencesProvider({ children }: { children: ReactNode }) {
	const { session } = useAccount();
	const accountLanguage = session?.profile?.interfaceLanguage;
	const [ready, setReady] = useState(false);
	const [locale, setLocale] = useState<"en" | "ar">("en");
	const [theme, setTheme] = useState<Theme>("system");
	const [systemDark, setSystemDark] = useState(false);
	useEffect(() => {
		const stored = localStorage.getItem("wlm-theme");
		setTheme(stored === "light" || stored === "dark" ? stored : "system");
		setLocale(localStorage.getItem("wlm-locale") === "ar" ? "ar" : "en");
		const media = matchMedia("(prefers-color-scheme: dark)");
		const change = () => setSystemDark(media.matches);
		change();
		media.addEventListener("change", change);
		setReady(true);
		return () => media.removeEventListener("change", change);
	}, []);
	useEffect(() => {
		const saved = localStorage.getItem("wlm-locale");
		if (accountLanguage && !saved) setLocale(accountLanguage);
	}, [accountLanguage]);
	function rememberTheme(value: Theme) {
		localStorage.setItem("wlm-theme", value);
		setTheme(value);
	}
	function toggleLocale() {
		const next = locale === "en" ? "ar" : "en";
		localStorage.setItem("wlm-locale", next);
		setLocale(next);
	}
	const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;
	useEffect(() => {
		document.documentElement.lang = locale;
		document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
		document.documentElement.dataset["theme"] = resolvedTheme;
		document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
	}, [locale, ready, resolvedTheme]);
	return (
		<Context
			value={{
				ready,
				locale,
				theme,
				resolvedTheme,
				setTheme: rememberTheme,
				toggleTheme: () => rememberTheme(resolvedTheme === "dark" ? "light" : "dark"),
				toggleLocale,
			}}
		>
			{children}
		</Context>
	);
}
