import { UserRound } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { geminiKeySchema, normalizeGeminiKey, writingStyleLimit } from "../../shared/account.ts";
import type { Profile, Session } from "../../shared/account.ts";
import { usePreferences } from "../App.tsx";
import { AccountStatus } from "./AccountStatus.tsx";
import { AccountError, accountRequest, useAccount } from "./session.ts";
import { reauthenticateGoogle } from "./firebase-auth.ts";

const defaults: Profile = {
	fullName: "",
	jobTitle: "",
	department: "",
	interfaceLanguage: "en",
	outputLanguage: "en",
	styleNotes: "",
	historyEnabled: false,
	learningEnabled: false,
};

function GeminiKeyForm({ enabled, configured }: { enabled: boolean; configured: boolean }) {
	const { locale } = usePreferences();
	const { refresh } = useAccount();
	const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState<"format" | "save" | null>(null);
	const [visible, setVisible] = useState(false);

	async function update(form?: HTMLFormElement) {
		const key = geminiKeySchema.safeParse(form ? new FormData(form).get("apiKey") : null);
		if (form && !key.success) {
			setFailed("format");
			return;
		}
		setBusy(true);
		setFailed(null);
		try {
			await reauthenticateGoogle();
			await accountRequest(
				"/api/v1/me/gemini-key",
				form ? "PUT" : "DELETE",
				key.success ? { apiKey: key.data } : undefined,
			);
			form?.reset();
			setVisible(false);
			await refresh();
		} catch (error) {
			setFailed(
				error instanceof AccountError && error.code === "INVALID_GEMINI_KEY_FORMAT"
					? "format"
					: "save",
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<form
			className="panel section-panel account-panel"
			onSubmit={(event) => {
				event.preventDefault();
				void update(event.currentTarget);
			}}
		>
			<h2>{t("Google Gemini", "Google Gemini")}</h2>
			<p role="status">
				{configured
					? t("API key saved", "تم حفظ مفتاح API")
					: enabled
						? t(
								"Add your Gemini API key to use it for drafts.",
								"أضف مفتاح Gemini لاستخدامه في إنشاء المسودات.",
							)
						: t(
								"Gemini key storage is unavailable on this server.",
								"تخزين مفاتيح Gemini غير متاح على هذا الخادم.",
							)}
			</p>
			<div className="grid w-full gap-1">
				<label htmlFor="gemini-api-key">{t("Gemini API key", "مفتاح Gemini API")}</label>
				<div className="flex gap-2">
					<input
						id="gemini-api-key"
						className="control min-w-0 flex-1"
						name="apiKey"
						type={visible ? "text" : "password"}
						required
						autoComplete="off"
						autoCapitalize="none"
						spellCheck={false}
						onChange={(event) => {
							event.currentTarget.value = normalizeGeminiKey(event.currentTarget.value);
							setFailed(null);
						}}
						disabled={!enabled || busy}
						dir="ltr"
					/>
					<button
						type="button"
						className="control icon-button"
						disabled={!enabled || busy}
						aria-label={
							visible ? t("Hide API key", "أخفِ المفتاح") : t("Show API key", "أظهر المفتاح")
						}
						onClick={() => setVisible(!visible)}
					>
						{visible ? (
							<EyeOff size={18} aria-hidden="true" />
						) : (
							<Eye size={18} aria-hidden="true" />
						)}
					</button>
				</div>
			</div>
			<div className="button-row">
				<button className="control primary" type="submit" disabled={!enabled || busy}>
					{t("Save key", "احفظ المفتاح")}
				</button>
				{configured && (
					<button className="control" type="button" onClick={() => void update()} disabled={busy}>
						{t("Remove key", "احذف المفتاح")}
					</button>
				)}
			</div>
			{failed && (
				<p className="form-error" role="alert">
					{failed === "format"
						? t(
								"Paste only the API key from Google AI Studio.",
								"الصق مفتاح API فقط من Google AI Studio.",
							)
						: t(
								"Could not update the key. Check the key and try again.",
								"تعذّر تحديث المفتاح. تحقّق من المفتاح وحاول مجدداً.",
							)}
				</p>
			)}
		</form>
	);
}

function ProfileForm({ session }: { session: Session }) {
	const { locale, toggleLocale } = usePreferences();
	const { refresh } = useAccount();
	const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
	const initial = session.profile ?? {
		...defaults,
		interfaceLanguage: locale,
		fullName: session.actor.name ?? "",
	};
	const [message, setMessage] = useState<"saving" | "saved" | "error" | null>(null);
	async function save(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const values = new FormData(event.currentTarget);
		const sample = values.get("sample");
		setMessage("saving");
		try {
			await accountRequest("/api/v1/me/profile", "PUT", {
				fullName: values.get("fullName"),
				jobTitle: values.get("jobTitle"),
				department: initial.department,
				interfaceLanguage: values.get("interfaceLanguage"),
				outputLanguage: values.get("outputLanguage"),
				styleNotes: values.get("styleNotes"),
				historyEnabled: values.has("historyEnabled"),
				learningEnabled: values.has("learningEnabled"),
				...(typeof sample === "string" && sample.trim()
					? {
							sample: {
								text: sample,
								consent: values.has("sampleConsent"),
								language: values.get("sampleLanguage") ?? "en",
								orgId: session.personalWorkspaceId,
							},
						}
					: {}),
			});
			if (values.get("interfaceLanguage") !== locale) toggleLocale();
			await refresh();
			setMessage("saved");
		} catch {
			setMessage("error");
			await refresh();
		}
	}
	return (
		<form className="panel section-panel account-panel" onSubmit={(event) => void save(event)}>
			{!session.profile && (
				<p>
					{t(
						"Welcome to WritingLikeMe. Confirm your profile to open your personal workspace.",
						"مرحبًا بك. أكّد ملفك الشخصي لفتح مساحة الكتابة الخاصة بك.",
					)}
				</p>
			)}
			<div className="tool-heading account-heading">
				<span className="tool-symbol">
					<UserRound size={24} />
				</span>{" "}
				<h1>
					{t(
						session.profile ? "My profile" : "Set up your profile",
						session.profile ? "ملفي الشخصي" : "إعداد ملفك الشخصي",
					)}
				</h1>
			</div>
			{session.actor && <p dir="auto">{session.actor.email}</p>}
			<div className="account-fields">
				<label>
					{t("Full name", "الاسم الكامل")}
					<input
						className="control"
						required
						maxLength={100}
						autoComplete="name"
						name="fullName"
						defaultValue={initial.fullName}
					/>
				</label>
				<label>
					{t("Job title", "المسمى الوظيفي")}
					<input
						className="control"

						maxLength={100}
						autoComplete="organization-title"
						name="jobTitle"
						defaultValue={initial.jobTitle}
					/>
				</label>
				<label>
					{t("Interface language", "لغة الواجهة")}
					<select name="interfaceLanguage" defaultValue={initial.interfaceLanguage}>
						<option value="en">{t("English", "الإنجليزية")}</option>
						<option value="ar">{t("Arabic", "العربية")}</option>
					</select>
				</label>
				<label>
					{t("Default writing language", "لغة الكتابة الافتراضية")}
					<select name="outputLanguage" defaultValue={initial.outputLanguage}>
						<option value="en">{t("English", "الإنجليزية")}</option>
						<option value="ar">{t("Arabic", "العربية")}</option>
					</select>
				</label>
				<div className="account-wide grid gap-1">
					<label htmlFor="writing-style-notes">
						{t("Writing style preferences", "تفضيلات أسلوب الكتابة")}
					</label>
					<textarea
						className="editor"
						dir="auto"
						id="writing-style-notes"
						name="styleNotes"
						rows={8}
						maxLength={writingStyleLimit}
						aria-describedby="writing-style-hint"
						defaultValue={initial.styleNotes}
					/>
					<span id="writing-style-hint" className="editor-meta">
						{t(
							"Paste a style guide with language, tone, and formatting preferences. Up to 3,000 characters.",
							"الصق دليل أسلوبك مع تفضيلات اللغة والنبرة والتنسيق. الحد الأقصى ٣٬٠٠٠ حرف.",
						)}
					</span>
				</div>
			</div>
			<fieldset id="message-history-preferences">
				<legend>{t("Privacy preferences", "تفضيلات الخصوصية")}</legend>
				<p>
					{t(
						"Message history automatically saves your input and generated message for 30 days after a draft completes. You can turn it off here.",
						"يحفظ سجل الرسائل مدخلاتك والرسالة المولّدة تلقائيًا لمدة ٣٠ يومًا بعد اكتمال المسودة. يمكنك إيقافه هنا.",
					)}
				</p>
				<label className="account-check">
					<input name="historyEnabled" type="checkbox" defaultChecked={initial.historyEnabled} />
					{t("Enable message history", "تفعيل سجل الرسائل")}
				</label>
				<label className="account-check">
					<input name="learningEnabled" type="checkbox" defaultChecked={initial.learningEnabled} />
					{t(
						"Suggest improvements from corrections I approve",
						"اقتراح تحسينات من التصحيحات التي أعتمدها",
					)}
				</label>
				{session.profile && (
					<Link className="text-button" to="/$section" params={{ section: "feedback" }}>
						{t("Learning settings and correction history", "إعدادات التعلّم وسجل التصحيحات")}
					</Link>
				)}
			</fieldset>
			{!session.profile && (
				<fieldset>
					<legend>{t("Writing sample (optional)", "عينة كتابة (اختيارية)")}</legend>
					<p>
						{t(
							"Remove client names and sensitive details before sharing a sample.",
							"احذف أسماء العملاء والتفاصيل الحساسة قبل مشاركة العينة.",
						)}
					</p>
					<div className="account-fields">
						<label>
							{t("Sample language", "لغة العينة")}
							<select name="sampleLanguage" defaultValue={initial.outputLanguage}>
								<option value="en">{t("English", "الإنجليزية")}</option>
								<option value="ar">{t("Arabic", "العربية")}</option>
							</select>
						</label>
						<label className="account-wide">
							{t("Sample text", "نص العينة")}
							<textarea
								className="editor"
								dir="auto"
								name="sample"
								minLength={5}
								maxLength={2000}
							/>
						</label>
					</div>
					<label className="account-check">
						<input name="sampleConsent" type="checkbox" />
						{t(
							"I approve using this sample to personalize my writing.",
							"أوافق على استخدام هذه العينة لتخصيص أسلوب كتابتي.",
						)}
					</label>
				</fieldset>
			)}
			<div className="button-row">
				<button className="control primary" disabled={message === "saving"} type="submit">
					{message === "saving" ? t("Saving…", "جارٍ الحفظ…") : t("Save profile", "احفظ الملف")}
				</button>
				{session.profile && (
					<Link to="/workspace" className="control">
						{t("Open workspace", "افتح مساحة الكتابة")}
					</Link>
				)}
			</div>
			{message === "error" && (
				<p className="form-error" role="alert">
					{t(
						"Could not save your profile. Check the fields and consent for any sample.",
						"تعذّر حفظ ملفك. تحقّق من الحقول والموافقة على العينة.",
					)}
				</p>
			)}
			{message === "saved" && <p role="status">{t("Profile saved", "تم حفظ الملف")}</p>}
		</form>
	);
}

export function ProfilePage() {
	const { session, state, logout, refresh } = useAccount();
	const { locale } = usePreferences();
	const ar = locale === "ar";
	const [confirm, setConfirm] = useState(false);
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	if (!session) return <AccountStatus state={state} />;
	async function privacy(action: "export" | "delete") {
		setBusy(true);
		setError("");
		try {
			await reauthenticateGoogle();
			if (action === "delete") {
				await accountRequest("/api/v1/me", "DELETE");
				await logout();
			} else {
				const data = await accountRequest("/api/v1/me/export");
				const url = URL.createObjectURL(
					new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
				);
				const link = document.createElement("a");
				link.href = url;
				link.download = "writinglikeme-data.json";
				link.click();
				window.setTimeout(() => URL.revokeObjectURL(url), 1000);
			}
		} catch {
			if (action === "delete") void refresh();
			setError(ar ? "تعذّر إكمال الطلب. حاول مجددًا." : "Could not complete the request. Try again.");
		} finally {
			setBusy(false);
		}
	}
	return (
		<>
			<ProfileForm key={session.actor.id} session={session} />
			<GeminiKeyForm
				enabled={Boolean(session.geminiKeyStorageEnabled)}
				configured={Boolean(session.geminiAvailable)}
			/>
			{session.profile && (
				<section className="panel section-panel account-panel">
					<h2>{ar ? "بيانات الحساب" : "Account data"}</h2>
					<button
						type="button"
						className="control"
						disabled={busy}
						onClick={() => void privacy("export")}
					>
						{ar ? "صدّر بياناتي" : "Export my data"}
					</button>
					{confirm && (
						<p>
							{ar
								? "سيؤدي هذا إلى حذف بيانات حسابك. سيطلب Google تأكيد هويتك."
								: "This deletes your account data. Google will ask you to verify your identity."}
						</p>
					)}
					<button
						type="button"
						className="control"
						disabled={busy}
						onClick={confirm ? () => void privacy("delete") : () => setConfirm(true)}
					>
						{confirm
							? ar
								? "أكّد الحذف عبر Google"
								: "Confirm deletion with Google"
							: ar
								? "احذف حسابي"
								: "Delete my account"}
					</button>
					{confirm && (
						<button
							type="button"
							className="text-button"
							disabled={busy}
							onClick={() => setConfirm(false)}
						>
							{ar ? "إلغاء" : "Cancel"}
						</button>
					)}
					{error && (
						<p className="form-error" role="alert">
							{error}
						</p>
					)}
				</section>
			)}
		</>
	);
}
