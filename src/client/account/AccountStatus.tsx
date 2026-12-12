import { PenLine } from "lucide-react";
import { GoogleSignInButton } from "../ui/GoogleSignInButton.tsx";
import { useState } from "react";
import { usePreferences } from "../App.tsx";
import { accountRequest, useAccount } from "./session.ts";
import type { AccountState } from "./session.ts";

const content = {
	loading: ["Checking your session…", "جارٍ التحقق من جلستك…", "", ""],
	"sign-in": [
		"Welcome to WritingLikeMe",
		"مرحبًا بك في WritingLikeMe",
		"Your message. Your voice.",
		"رسالتك، بصوتك.",
	],
	"session-expired": [
		"Your session has expired",
		"انتهت جلستك",
		"Sign in again to return to your workspace.",
		"سجّل الدخول مجددًا للعودة إلى مساحة العمل.",
	],
	"access-denied": [
		"Access denied",
		"تم رفض الوصول",
		"Sign in with a verified Google account.",
		"سجّل الدخول بحساب Google موثّق.",
	],
	suspended: [
		"Your account is suspended",
		"حسابك موقوف",
		"Contact WritingLikeMe support to review your access.",
		"تواصل مع دعم WritingLikeMe لمراجعة صلاحية وصولك.",
	],
	"deletion-pending": [
		"Finish deleting your account",
		"أكمل حذف حسابك",
		"Your workspace is closed. Confirm your Google account to finish deleting your sign-in.",
		"أُغلقت مساحة عملك. أكّد حساب Google لإكمال حذف تسجيل الدخول.",
	],
	"auth-unavailable": [
		"Sign-in is unavailable",
		"تسجيل الدخول غير متاح",
		"Try again in a moment.",
		"حاول مرة أخرى بعد قليل.",
	],
} as const;

const errorCopy: Record<string, readonly [string, string]> = {
	"auth/popup-blocked": [
		"Allow pop-ups for this site and try again. On mobile, open this page in your regular browser.",
		"اسمح بالنوافذ المنبثقة لهذا الموقع وحاول مجددًا. على الهاتف، افتح الصفحة في متصفحك المعتاد.",
	],
	"auth/popup-closed-by-user": [
		"The sign-in window was closed. Try again when you’re ready.",
		"أُغلقت نافذة تسجيل الدخول. حاول مرة أخرى عندما تكون مستعدًا.",
	],
	"auth/cancelled-popup-request": [
		"The sign-in request was cancelled. Try again.",
		"أُلغي طلب تسجيل الدخول. حاول مرة أخرى.",
	],
	"auth/network-request-failed": [
		"Check your internet connection and try again.",
		"تحقق من اتصالك بالإنترنت وحاول مرة أخرى.",
	],
	"auth/unauthorized-domain": [
		"Google sign-in is unavailable on this hostname. Open the approved WritingLikeMe address.",
		"تسجيل الدخول عبر Google غير متاح على هذا العنوان. افتح عنوان WritingLikeMe المعتمد.",
	],
	"auth/operation-not-supported-in-this-environment": [
		"Open WritingLikeMe in a supported web browser.",
		"افتح WritingLikeMe في متصفح ويب مدعوم.",
	],
	"auth/operation-not-allowed": [
		"Google sign-in is not enabled for this app yet.",
		"تسجيل الدخول عبر Google غير مفعّل لهذا التطبيق بعد.",
	],
};

export function AccountStatus({ state }: { state: AccountState }) {
	const { locale } = usePreferences();
	const { session, logout } = useAccount();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const i = locale === "ar" ? 1 : 0;
	const copy = content[state];
	async function start() {
		setBusy(true);
		setError("");
		try {
			await (await import("./firebase-auth.ts")).signInGoogle();
		} catch (error) {
			const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
			setError(
				errorCopy[code]?.[i] ??
					(i ? "تعذّر تسجيل الدخول. حاول مرة أخرى." : "Could not sign in. Try again."),
			);
		} finally {
			setBusy(false);
		}
	}
	async function finishDeletion() {
		setBusy(true);
		setError("");
		try {
			await (await import("./firebase-auth.ts")).reauthenticateGoogle();
			await accountRequest("/api/v1/me", "DELETE");
			await logout();
		} catch {
			setError(i ? "تعذّر إكمال الحذف. حاول مجددًا." : "Could not finish deletion. Try again.");
		} finally {
			setBusy(false);
		}
	}
	return (
		<section className="auth-page" aria-busy={state === "loading" || busy}>
			<span className="brand-mark">
				<PenLine size={19} aria-hidden="true" />
			</span>
			<h1>{copy[i]}</h1>
			{copy[i + 2] && <p>{copy[i + 2]}</p>}
			{session ? (
				<a href={session.profile ? "/workspace" : "/onboarding"} className="control primary">
					{i ? "تابع إلى مساحة العمل" : "Continue to workspace"}
				</a>
			) : (
				(state === "sign-in" || state === "session-expired" || state === "auth-unavailable") && (
					<GoogleSignInButton
						label={
							busy
								? i
									? "جارٍ تسجيل الدخول…"
									: "Signing in…"
								: i
									? "تابع باستخدام Google"
									: "Continue with Google"
						}
						disabled={busy}
						onClick={() => void start()}
					/>
				)
			)}
			{state === "deletion-pending" && (
				<button
					className="control"
					type="button"
					disabled={busy}
					onClick={() => void finishDeletion()}
				>
					{i ? "أكمل الحذف" : "Finish deletion"}
				</button>
			)}
			{(state === "access-denied" || state === "suspended" || state === "deletion-pending") && (
				<button className="control" type="button" onClick={() => void logout()}>
					{i ? "سجّل الخروج" : "Sign out"}
				</button>
			)}
			{error && (
				<p className="form-error" role="alert">
					{error}
				</p>
			)}
			<div className="auth-links">
				<a className="text-button" href="/privacy">
					{i ? "سياسة الخصوصية" : "Privacy Policy"}
				</a>
				<a className="text-button" href="/terms">
					{i ? "شروط الخدمة" : "Terms of Service"}
				</a>
			</div>
		</section>
	);
}

export function LegalPage({ section }: { section: "privacy" | "terms" }) {
	const { locale } = usePreferences();
	const ar = locale === "ar";
	return (
		<section className="legal-page">
			<h1>
				{section === "privacy"
					? ar
						? "سياسة الخصوصية"
						: "Privacy Policy"
					: ar
						? "شروط الخدمة"
						: "Terms of Service"}
			</h1>
			{section === "privacy" ? (
				<>
					<p>
						{ar
							? "يُستخدم Firebase لتسجيل الدخول عبر Google. تُخزّن بيانات الحساب والتفضيلات وعينات الكتابة المعتمدة في Cloudflare D1."
							: "Firebase handles Google sign-in. Cloudflare D1 stores your account, preferences, and any writing samples you approve."}
					</p>
					<p>
						{ar
							? "يستلم مزوّد الذكاء الاصطناعي الذي تختاره سياق المسودة وتفضيلات أسلوبك والعينات المعتمدة ذات الصلة. يمكنك حفظ مفتاح Gemini مشفراً أو حذفه من ملفك الشخصي. عند تفعيل السجل، تُحفظ مدخلاتك والرسالة المولّدة لمدة ٣٠ يومًا بعد اكتمال المسودة."
							: "Your selected AI provider receives the draft context, style preferences, and relevant approved samples. You can store your Gemini API key encrypted or remove it in My profile. When history is enabled, your input and generated message are saved for 30 days after a draft completes."}
					</p>
				</>
			) : (
				<>
					<p>
						{ar
							? "استخدم حساب Google الخاص بك وشارك فقط المحتوى الذي تملك حق استخدامه. راجع المسودات قبل إرسالها، والتزم بحدود الاستخدام."
							: "Use your own Google account and submit only content you have permission to use. Review drafts before sending and respect the usage limits."}
					</p>
					<p>
						{ar
							? "لا يرسل WritingLikeMe رسائل نيابة عنك."
							: "WritingLikeMe does not send messages on your behalf."}
					</p>
				</>
			)}
		</section>
	);
}
