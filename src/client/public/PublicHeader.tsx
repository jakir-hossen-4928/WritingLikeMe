import "./landing.css";
import { Link } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, Menu, Moon, PenLine, Sun, X } from "lucide-react";
import { useAccount } from "../account/session.ts";
import { usePreferences } from "../ui/Preferences.tsx";

export function PublicBrand() {
	return (
		<Link to="/" className="public-brand">
			<span>
				<PenLine size={19} aria-hidden="true" />
			</span>
			WritingLikeMe
		</Link>
	);
}

export function PublicHeader({ compact = false }: { compact?: boolean }) {
	const { session } = useAccount();
	const { locale, ready, theme, resolvedTheme, setTheme, toggleLocale } = usePreferences();
	const ar = locale === "ar";
	const nextTheme = resolvedTheme === "dark" ? "light" : "dark";
	const themeLabel =
		nextTheme === "dark"
			? ar
				? "التبديل إلى الوضع الداكن"
				: "Switch to dark mode"
			: ar
				? "التبديل إلى الوضع الفاتح"
				: "Switch to light mode";
	const nav = [
		["features", ar ? "المزايا" : "Features"],
		["how-it-works", ar ? "طريقة الاستخدام" : "How it works"],
		["personalization", ar ? "التخصيص" : "Personalization"],
		["faq", ar ? "الأسئلة الشائعة" : "FAQ"],
	];
	const target = session ? (session.profile ? "/workspace" : "/onboarding") : "/login";
	const action = session
		? ar
			? "افتح مساحة الكتابة"
			: "Open workspace"
		: ar
			? "ابدأ الآن"
			: "Get started";
	return (
		<header className="public-header">
			<a className="skip-link" href="#content">
				{ar ? "انتقل إلى المحتوى" : "Skip to content"}
			</a>
			<div className="public-wrap public-bar">
				<PublicBrand />
				{!compact && (
					<nav className="public-navigation" aria-label={ar ? "التنقل" : "Main navigation"}>
						{nav.map(([id, label]) => (
							<a key={id} href={"#" + id}>
								{label}
							</a>
						))}
					</nav>
				)}
				<div className="public-actions">
					<button
						type="button"
						className="public-locale"
						onClick={toggleLocale}
						disabled={!ready}
						aria-label={ar ? "English interface" : "واجهة عربية"}
					>
						{ar ? "EN" : "ع"}
					</button>
					{compact ? (
						<label className="public-appearance">
							<Sun size={16} aria-hidden="true" />
							<select
								aria-label={ar ? "المظهر" : "Appearance"}
								value={theme}
								disabled={!ready}
								onChange={(e) =>
									setTheme(
										e.target.value === "dark"
											? "dark"
											: e.target.value === "light"
												? "light"
												: "system",
									)
								}
							>
								<option value="system">{ar ? "النظام" : "System"}</option>
								<option value="light">{ar ? "فاتح" : "Light"}</option>
								<option value="dark">{ar ? "داكن" : "Dark"}</option>
							</select>
						</label>
					) : (
						<button
							type="button"
							className="icon-button public-theme-toggle"
							aria-label={themeLabel}
							title={themeLabel}
							disabled={!ready}
							onClick={() => {
								const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
									? "dark"
									: "light";
								setTheme(nextTheme === systemTheme ? "system" : nextTheme);
							}}
						>
							{nextTheme === "dark" ? (
								<Moon size={19} aria-hidden="true" />
							) : (
								<Sun size={19} aria-hidden="true" />
							)}
						</button>
					)}
					{!compact && !session && (
						<Link to="/login" className="public-signin">
							{ar ? "سجّل الدخول" : "Sign in"}
						</Link>
					)}
					{(!compact || session) && (
						<Link to={target} className="public-button public-header-cta">
							{action}
							<ArrowUpRight size={16} aria-hidden="true" />
						</Link>
					)}
					{!compact && (
						<Dialog.Root>
							<Dialog.Trigger
								className="public-menu icon-button"
								aria-label={ar ? "افتح القائمة" : "Open navigation"}
							>
								<Menu size={21} />
							</Dialog.Trigger>
							<Dialog.Portal>
								<Dialog.Overlay className="public-drawer-overlay" />
								<Dialog.Content className="public-drawer">
									<div className="public-drawer-head">
										<Dialog.Title>{ar ? "التنقل" : "Navigation"}</Dialog.Title>
										<Dialog.Close
											className="icon-button"
											aria-label={ar ? "أغلق القائمة" : "Close navigation"}
										>
											<X size={20} />
										</Dialog.Close>
									</div>
									<Dialog.Description className="sr-only">
										{ar ? "أقسام الموقع وتسجيل الدخول" : "Public sections and account access"}
									</Dialog.Description>
									<nav aria-label={ar ? "قائمة الجوال" : "Mobile navigation"}>
										{nav.map(([id, label]) => (
											<Dialog.Close asChild key={id}>
												<a href={"#" + id}>{label}</a>
											</Dialog.Close>
										))}
									</nav>
									{!session && (
										<Dialog.Close asChild>
											<Link to="/login">{ar ? "سجّل الدخول" : "Sign in"}</Link>
										</Dialog.Close>
									)}
									<Dialog.Close asChild>
										<Link to={target} className="public-button">
											{action}
											<ArrowUpRight size={16} />
										</Link>
									</Dialog.Close>
								</Dialog.Content>
							</Dialog.Portal>
						</Dialog.Root>
					)}
				</div>
			</div>
		</header>
	);
}
