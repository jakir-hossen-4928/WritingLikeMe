import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";
import { usePreferences } from "../App.tsx";
import { draftStreamType, streamLines } from "../../shared/draft-stream.ts";
import type { DraftStreamEvent } from "../../shared/draft-stream.ts";
import {
	accountFetch,
	accountRequest,
	AccountError,
	readAccountResponse,
	useAccount,
} from "../account/session.ts";
import { learningLanguage } from "../../shared/learning.ts";
import { Textarea } from "../components/textarea.tsx";
import { exampleContext, exampleDraft } from "./example.ts";
import type { Variant } from "./example.ts";

type DraftAction = Variant | "translate" | "tone" | "improve";
type GenerationPhase =
	| "idle"
	| "connecting"
	| "generating"
	| "finalizing"
	| "completed"
	| "cancelled"
	| "failed";
const limit = 4_000;
const requestSchema = z.object({
	context: z
		.string()
		.refine((context) => context.trim().length > 0 && Array.from(context).length <= limit),
	language: learningLanguage,
	dialect: z.enum(["msa", "sa"]),
	channel: z.enum(["message", "email"]),
});
type Input = z.infer<typeof requestSchema>;

export function WritingWorkspace() {
	const { locale, ready } = usePreferences();
	const { session, refresh } = useAccount();
	const t = (en: string, ar: string) => (locale === "ar" ? ar : en);
	const [context, setContext] = useState("");
	const [language, setLanguage] = useState<Input["language"]>(
		session?.profile?.outputLanguage ?? "en",
	);
	const [dialect, setDialect] = useState<Input["dialect"]>("msa");
	const [channel, setChannel] = useState<Input["channel"]>("message");
	const [original, setOriginal] = useState("");
	const [output, setOutput] = useState("");
	const [outputLanguage, setOutputLanguage] = useState<Input["language"]>("en");
	const [approved, setApproved] = useState(false);
	const [learning, setLearning] = useState("");
	const [analyzing, setAnalyzing] = useState(false);
	const correction = useRef<{ original: string; edited: string; id: string } | null>(null);
	const [phase, setPhase] = useState<GenerationPhase>("idle");
	const [preview, setPreview] = useState("");
	const [retryAction, setRetryAction] = useState<DraftAction>("standard");
	const busy = phase === "connecting" || phase === "generating" || phase === "finalizing";
	const incomplete = !busy && Boolean(preview) && (phase === "failed" || phase === "cancelled");
	const [sampleSelected, setSampleSelected] = useState(false);
	const [draftIsSample, setDraftIsSample] = useState(false);
	const [provider, setProvider] = useState<"workers-ai" | "gemini">("workers-ai");
	const selectedProvider = session?.geminiAvailable ? provider : "workers-ai";
	const [showOriginal, setShowOriginal] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<"copied" | "copy-error" | null>(null);
	const form = useRef<HTMLFormElement>(null);
	const input = useRef<HTMLTextAreaElement>(null);
	const generation = useRef<AbortController | null>(null);
	const previewPane = useRef<HTMLTextAreaElement>(null);

	useEffect(() => () => generation.current?.abort(), []);
	useEffect(() => {
		const pane = previewPane.current;
		if (pane && phase === "generating" && pane.scrollHeight > pane.clientHeight)
			pane.scrollTop = pane.scrollHeight;
	}, [preview, phase]);

	async function generate(variant: DraftAction) {
		if (generation.current) return;
		const transforming = variant !== "standard" && Boolean(original) && !draftIsSample;
		const parsed = requestSchema.safeParse({
			context: transforming ? output : context,
			language,
			dialect,
			channel,
		});
		if (!parsed.success) {
			setError("invalid");
			input.current?.focus();
			return;
		}
		setError(null);
		setNotice(null);
		const sample =
			sampleSelected &&
			parsed.data.context === exampleContext &&
			(language === "en" || language === "ar");
		setPreview("");
		setRetryAction(variant);
		let draft: string;
		if (sample) {
			draft = exampleDraft(
				language === "ar" ? "ar" : "en",
				parsed.data.dialect,
				parsed.data.channel,
				variant === "translate" || variant === "tone" || variant === "improve"
					? "rewrite"
					: variant,
			);
		} else {
			const controller = new AbortController();
			generation.current = controller;
			setPhase("connecting");
			try {
				const response = await accountFetch(
					"/api/v1/generate",
					"POST",
					{
						requestId: crypto.randomUUID(),
						context: parsed.data.context,
						language,
						dialect,
						channel: channel === "email" ? "email" : "whatsapp",
						variant,
						provider: selectedProvider,
					},
					controller.signal,
					draftStreamType,
				);
				if (
					!response.ok ||
					!response.body ||
					response.headers.get("content-type")?.split(";")[0] !== draftStreamType
				) {
					draft = (await readAccountResponse<{ message: string }>(response)).message;
				} else {
					const reader = response.body.getReader();
					let completed: string | undefined;
					try {
						for await (const line of streamLines(reader)) {
							if (!line) continue;
							const event = JSON.parse(line) as DraftStreamEvent;
							if ("finalizing" in event) setPhase("finalizing");
							if ("error" in event)
								throw new AccountError(event.error === "FORBIDDEN" ? 403 : 503, event.error);
							if ("message" in event) {
								completed = event.message;
								break;
							}
							if ("preview" in event) {
								setPreview(event.preview);
								setPhase("generating");
							}
						}
					} finally {
						await reader.cancel().catch(() => {});
					}
					if (!completed) throw new AccountError(503, "AI_UNAVAILABLE");
					draft = completed;
				}
				if (controller.signal.aborted) {
					setPhase("cancelled");
					return;
				}
				setPhase("finalizing");
			} catch (failure) {
				setPhase(controller.signal.aborted ? "cancelled" : "failed");
				if (controller.signal.aborted) return;
				setError(
					failure instanceof AccountError && failure.code.startsWith("GEMINI_")
						? failure.code
						: failure instanceof AccountError && failure.status === 429
							? "quota"
							: selectedProvider === "gemini"
								? "GEMINI_UNAVAILABLE"
								: "unavailable",
				);
				if (failure instanceof AccountError && (failure.status === 401 || failure.status === 403))
					await refresh();
				return;
			} finally {
				generation.current = null;
			}
		}
		setDraftIsSample(sample);
		setLearning("");
		correction.current = null;
		setOriginal(draft);
		setOutput(draft);
		setOutputLanguage(parsed.data.language);
		setShowOriginal(false);
		setApproved(false);
		setPhase("completed");
	}

	async function learn() {
		if (analyzing || !original || output.trim() === original.trim()) return;
		const previous = correction.current;
		const id =
			previous?.original === original && previous.edited === output
				? previous.id
				: crypto.randomUUID();
		correction.current = { original, edited: output, id };
		setAnalyzing(true);
		setLearning("");
		try {
			const result = await accountRequest<{ status: string }>("/api/v1/me/learning", "POST", {
				action: "analyze",
				id,
				language: outputLanguage,
				original,
				edited: output,
				consent: true,
			});
			if (result.status === "failed") correction.current = null;
			setLearning(
				result.status === "failed"
					? t(
							"Analysis failed. You can submit the correction again.",
							"تعذّر التحليل. يمكنك إرسال التصحيح مرة أخرى.",
						)
					: t(
							"Correction submitted. Review it in Learning Center.",
							"تم إرسال التصحيح. راجعه في مركز التعلّم.",
						),
			);
		} catch {
			setLearning(
				t("Could not submit the correction. Try again.", "تعذّر إرسال التصحيح. حاول مجددًا."),
			);
		} finally {
			setAnalyzing(false);
		}
	}

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!busy) void generate("standard");
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(output);
			setNotice("copied");
		} catch {
			setNotice("copy-error");
		}
	}

	const hasOutput = output.trim().length > 0;
	const canTryExampleVariant =
		!busy && !incomplete && Boolean(output.trim()) && (!draftIsSample || output === original);

	return (
		<div>
			<div className="workspace-heading">
				<h1>{t("What do you want to say?", "ماذا تريد أن تقول؟")}</h1>
				<p>{t("Write naturally. Make it sound like you.", "اكتب بعفوية، ودع الرسالة تعبّر عنك.")}</p>
			</div>
			<form
				className="panel composer"
				ref={form}
				onSubmit={submit}
				noValidate
				onKeyDown={(event) => {
					if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
						event.preventDefault();
						form.current?.requestSubmit();
					}
				}}
			>
				<label className="sr-only" htmlFor="context">
					{t("Message context", "سياق الرسالة")}
				</label>
				<Textarea
					id="context"
					ref={input}
					dir="auto"
					value={context}
					required
					disabled={!ready || busy}
					aria-invalid={error === "invalid"}
					aria-describedby={error ? "context-error" : undefined}
					placeholder={t("Tell the client to check the report…", "اطلب من العميل مراجعة التقرير…")}
					onChange={(event) => {
						setContext(event.target.value);
						setSampleSelected(false);
						setError(null);
					}}
				/>
				<div className="composer-toolbar">
					<label className="sr-only" htmlFor="output-language">
						{t("Output language", "لغة الرسالة")}
					</label>
					<select
						id="output-language"
						disabled={busy}
						value={language}
						onChange={(event) => {
							setLanguage(learningLanguage.parse(event.target.value));
							if (!["en", "ar"].includes(event.target.value)) setSampleSelected(false);
							setError(null);
						}}
					>
						<option value="en">{t("English", "الإنجليزية")}</option>
						<option value="ar">{t("Arabic", "العربية")}</option>
						<option value="bn">{t("Bangla", "البنغالية")}</option>
						<option value="ur">{t("Urdu", "الأردية")}</option>
						<option value="hi">{t("Hindi", "الهندية")}</option>
					</select>
					<label className="sr-only" htmlFor="draft-provider">
						{t("AI provider", "مزود الذكاء الاصطناعي")}
					</label>
					<select
						id="draft-provider"
						value={sampleSelected ? "workers-ai" : selectedProvider}
						disabled={busy || sampleSelected || !session?.geminiAvailable}
						onChange={(event) => {
							setProvider(event.target.value === "gemini" ? "gemini" : "workers-ai");
							setError(null);
						}}
					>
						<option value="workers-ai">
							{sampleSelected ? t("Sample style", "أسلوب تجريبي") : "Workers AI"}
						</option>
						{session?.geminiAvailable && <option value="gemini">Google Gemini</option>}
					</select>
					<label className="sr-only" htmlFor="message-type">
						{t("Message type", "نوع الرسالة")}
					</label>
					<select
						id="message-type"
						value={channel}
						onChange={(event) => setChannel(event.target.value === "email" ? "email" : "message")}
					>
						<option value="message">{t("WhatsApp", "واتساب")}</option>
						<option value="email">{t("Email", "بريد إلكتروني")}</option>
					</select>
					<button
						type="submit"
						className="control primary"
						disabled={!ready || busy}
						title="Ctrl + Enter"
						aria-keyshortcuts="Control+Enter Meta+Enter"
					>
						{busy
							? t("Generating…", "جارٍ الإنشاء…")
							: sampleSelected
								? t("Generate sample draft", "أنشئ مسودة تجريبية")
								: t("Generate draft", "أنشئ مسودة")}
					</button>
				</div>
				{selectedProvider === "gemini" && !sampleSelected && (
					<p className="privacy-note">
						{t(
							"Gemini receives your draft context, style preferences, and relevant approved samples.",
							"يتلقّى Gemini سياق المسودة وتفضيلات الأسلوب وعينات الكتابة المعتمدة ذات الصلة.",
						)}
					</p>
				)}
				{language === "ar" && (
					<label className="dialect-field">
						<span>{t("Arabic dialect", "اللهجة العربية")}</span>
						<select
							value={dialect}
							onChange={(event) => setDialect(event.target.value === "sa" ? "sa" : "msa")}
						>
							<option value="msa">{t("Modern Standard Arabic", "العربية الفصحى")}</option>
							<option value="sa">{t("Saudi Arabic", "اللهجة السعودية")}</option>
						</select>
					</label>
				)}
				{error && (
					<p id="context-error" role="alert" className="form-error">
						{error === "invalid"
							? context.trim()
								? t(
										"Keep the context to 4,000 characters or fewer.",
										"اكتب سياقًا لا يتجاوز ٤٠٠٠ حرف.",
									)
								: t("Enter the context for your message.", "أدخل سياق الرسالة.")
							: error === "GEMINI_ACCESS_DENIED"
								? t(
										"Google could not use your Gemini key. Check the key and project access in Google AI Studio.",
										"تعذّر استخدام مفتاح Gemini. تحقّق من المفتاح وصلاحيات المشروع في Google AI Studio.",
									)
								: error === "GEMINI_QUOTA_EXCEEDED"
									? t(
											"Google Gemini reached its quota or rate limit. Check usage in Google AI Studio.",
											"بلغ Gemini حد الاستخدام. تحقّق من الاستخدام في Google AI Studio.",
										)
									: error === "GEMINI_UNAVAILABLE"
										? t(
												"Google Gemini could not complete the draft. Try again or select Workers AI.",
												"تعذّر على Gemini إكمال المسودة. حاول مجددًا أو اختر Workers AI.",
											)
										: error === "quota"
											? t("Your generation limit has been reached.", "بلغت حد إنشاء المسودات.")
											: t(
													"Live generation is unavailable. Choose Use sample context to try the example.",
													"التوليد المباشر غير متاح. اختر «استخدم مثالًا» لتجربة مسودة.",
												)}
					</p>
				)}
				<div className="editor-meta">
					<button
						type="button"
						className="text-button"
						disabled={!ready || busy || !["en", "ar"].includes(language)}
						onClick={() => {
							setContext(exampleContext);
							setSampleSelected(true);
							setError(null);
							input.current?.focus();
						}}
					>
						{t("Use sample context", "استخدم مثالًا")}
						<ArrowUpRight size={14} aria-hidden="true" />
					</button>
					<span dir="ltr">
						{Array.from(context).length.toLocaleString(locale)} / {limit.toLocaleString(locale)}
					</span>
				</div>
			</form>
			<section className="panel draft-panel" aria-labelledby="draft-title">
				<div className="draft-body">
					<div className="draft-heading">
						<h2 id="draft-title">{t("Your message", "رسالتك")}</h2>
						{busy ? (
							<span role="status">
								{phase === "connecting"
									? t("Connecting…", "جارٍ الاتصال…")
									: t("Drafting…", "جارٍ كتابة المسودة…")}
								<span className="stream-cursor" aria-hidden="true" />
							</span>
						) : (
							original && (
								<span>
									{draftIsSample
										? t("Sample draft", "مسودة تجريبية")
										: t("Review before sending", "راجعها قبل الإرسال")}
								</span>
							)
						)}
					</div>
					<label htmlFor="draft" className="sr-only">
						{!busy && !incomplete && showOriginal
							? t("Original sample", "المسودة التجريبية الأصلية")
							: t("Draft editor", "محرر المسودة")}
					</label>
					<Textarea
						ref={previewPane}
						id="draft"
						lang={busy || incomplete ? language : outputLanguage}
						dir={
							["ar", "ur"].includes(busy || incomplete ? language : outputLanguage) ? "rtl" : "auto"
						}
						value={busy || incomplete ? preview : showOriginal ? original : output}
						placeholder={
							busy
								? t("Waiting for the first words…", "في انتظار الكلمات الأولى…")
								: t("Your draft will appear here.", "ستظهر مسودتك هنا.")
						}
						readOnly={busy || incomplete || showOriginal || !original}
						onChange={(event) => {
							setOutput(event.target.value);
							setApproved(false);
							setLearning("");
							setNotice(null);
						}}
					/>
				</div>
				<div className="panel-footer draft-actions">
					{incomplete && <span role="status">{t("Incomplete draft", "مسودة غير مكتملة")}</span>}
					{(phase === "failed" || phase === "cancelled") && (
						<button type="button" className="control" onClick={() => void generate(retryAction)}>
							{t("Retry", "أعد المحاولة")}
						</button>
					)}
					{busy && (
						<button type="button" className="control" onClick={() => generation.current?.abort()}>
							{t("Stop generating", "أوقف إنشاء المسودة")}
						</button>
					)}
					<button
						type="button"
						className="text-button"
						disabled={busy || incomplete || !hasOutput || showOriginal}
						onClick={() => void copy()}
					>
						{t("Copy", "انسخ")}
					</button>
					<button
						type="button"
						className="text-button"
						disabled={!canTryExampleVariant}
						onClick={() => void generate("rewrite")}
					>
						{t("Rewrite", "أعد الصياغة")}
					</button>
					<button
						type="button"
						className="text-button"
						disabled={!canTryExampleVariant}
						onClick={() => void generate("shorter")}
					>
						{t("Make shorter", "اختصر")}
					</button>
					<button
						type="button"
						className="text-button"
						disabled={!canTryExampleVariant}
						onClick={() => void generate("longer")}
					>
						{t("Make longer", "وسّع")}
					</button>
					{original && !busy && (
						<>
							{!draftIsSample && !incomplete && (
								<>
									<button
										type="button"
										className="text-button"
										onClick={() => void generate("translate")}
									>
										{t("Translate", "ترجم")}
									</button>
									<button
										type="button"
										className="text-button"
										onClick={() => void generate("tone")}
									>
										{t("Adjust tone", "عدّل النبرة")}
									</button>
									<button
										type="button"
										className="text-button"
										onClick={() => void generate("improve")}
									>
										{t("Improve", "حسّن")}
									</button>
								</>
							)}
							<button
								type="button"
								className="text-button"
								disabled={!canTryExampleVariant}
								onClick={() => void generate("standard")}
							>
								{t("Regenerate", "أنشئ مجددًا")}
							</button>
							<button
								type="button"
								className="text-button"
								onClick={() => {
									if (incomplete) {
										setPreview("");
										setPhase("completed");
									} else setShowOriginal(!showOriginal);
								}}
							>
								{showOriginal
									? t("Show edited draft", "اعرض المسودة المعدلة")
									: t("View original", "اعرض الأصل")}
							</button>
						</>
					)}
					<button
						type="button"
						className="control primary approve-button"
						disabled={busy || incomplete || !hasOutput || showOriginal}
						onClick={() => setApproved(true)}
					>
						{approved ? t("Approved", "تم الاعتماد") : t("Approve", "اعتمد")}
					</button>
				</div>
				{session?.profile?.learningEnabled &&
					!busy &&
					!incomplete &&
					!draftIsSample &&
					original &&
					output.trim() &&
					output.trim() !== original.trim() && (
						<div className="panel-footer draft-actions">
							<button
								type="button"
								className="control"
								disabled={analyzing}
								onClick={() => void learn()}
							>
								{analyzing
									? t("Analyzing correction…", "جارٍ تحليل التصحيح…")
									: t("Learn from this correction", "تعلّم من هذا التصحيح")}
							</button>
							<p>
								{t(
									"Submitting saves both versions separately from draft history.",
									"يحفظ الإرسال النسختين بشكل منفصل عن سجل المسودات.",
								)}
							</p>
						</div>
					)}
				{learning && (
					<p className="draft-body" role="status">
						{learning}
					</p>
				)}
			</section>
			<p className="privacy-note">
				<ShieldCheck size={16} aria-hidden="true" />
				{session?.profile?.historyEnabled
					? t(
							"Completed drafts are saved automatically for 30 days.",
							"تُحفظ المسودات المكتملة تلقائيًا لمدة ٣٠ يومًا.",
						)
					: t(
							"History is off. Drafts stay in this tab.",
							"سجل الرسائل متوقف. تبقى المسودات في هذا التبويب.",
						)}
			</p>
			<div role="status" className={notice ? "toast" : "sr-only"}>
				{notice === "copied"
					? t("Draft copied", "تم نسخ المسودة")
					: notice === "copy-error"
						? t(
								"Clipboard unavailable. Select and copy your draft manually.",
								"الحافظة غير متاحة. حدّد المسودة وانسخها يدويًا.",
							)
						: ""}
			</div>
		</div>
	);
}
