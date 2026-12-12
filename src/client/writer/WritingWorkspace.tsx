import {
	ArrowUpRight,
	Languages,
	Mail,
	MessageSquare,
	PenLine,
	Reply,
	ShieldCheck,
} from "lucide-react";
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
import { MessageComposer, type WritingMode } from "./MessageComposer.tsx";
import { MessageResponse } from "./MessageResponse.tsx";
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
	const [mode, setMode] = useState<WritingMode>("write");
	const [submittedContext, setSubmittedContext] = useState("");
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
	const retryUsesOutput = useRef(false);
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
	const input = useRef<HTMLTextAreaElement>(null);
	const generation = useRef<AbortController | null>(null);

	useEffect(() => () => generation.current?.abort(), []);
	useEffect(() => {
		if (!notice) return;
		const timeout = window.setTimeout(() => setNotice(null), 4500);
		return () => window.clearTimeout(timeout);
	}, [notice]);

	async function generate(variant: DraftAction, useOutput = true) {
		if (generation.current) return;
		const transforming = useOutput && variant !== "standard" && Boolean(original) && !draftIsSample;
		const source = transforming ? output : context;
		const reply = mode === "reply" && variant === "standard" && !sampleSelected;
		const parsed = requestSchema.safeParse({
			context: reply && source.trim() ? "Write a reply to this message:\n" + source : source,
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
		if (!transforming) setSubmittedContext(context);
		setNotice(null);
		const sample =
			sampleSelected &&
			parsed.data.context === exampleContext &&
			(language === "en" || language === "ar");
		setPreview("");
		setRetryAction(variant);
		retryUsesOutput.current = useOutput;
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
						...(reply ? { historyInput: source } : {}),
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
							if (controller.signal.aborted) break;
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
					failure instanceof AccountError &&
						(failure.code.startsWith("GEMINI_") || failure.code === "AI_DISABLED")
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
		if (!sample && session?.profile?.historyEnabled)
			window.dispatchEvent(new Event("wlm-history-changed"));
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
		if (!busy) void generate(mode === "write" || mode === "reply" ? "standard" : mode, false);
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

	const hasConversation = Boolean(original) || busy || phase === "cancelled" || phase === "failed";
	const errorText = error
		? error === "invalid"
			? context.trim()
				? t("Keep the context to 4,000 characters or fewer.", "اكتب سياقًا لا يتجاوز ٤٠٠٠ حرف.")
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
						: error === "AI_DISABLED"
							? t(
									"This AI provider is paused. Try again later.",
									"مزود الذكاء الاصطناعي متوقف مؤقتًا. حاول لاحقًا.",
								)
							: error === "quota"
								? t(
										"An AI usage limit has been reached. Daily limits reset at 00:00 UTC.",
										"بلغت حد إنشاء المسودات.",
									)
								: t(
										"Live generation is unavailable. Choose Use sample context to try the example.",
										"التوليد المباشر غير متاح. اختر «استخدم مثالًا» لتجربة مسودة.",
									)
		: null;
	const useSample = () => {
		setContext(exampleContext);
		setSampleSelected(true);
		setError(null);
		input.current?.focus();
	};
	const starters = [
		{
			icon: MessageSquare,
			label: t("Client message", "رسالة إلى عميل"),
			detail: t("Find the right words", "اختر الكلمات المناسبة"),
			context: "Tell my client the revised proposal is ready for review.",
			mode: "write" as const,
		},
		{
			icon: Languages,
			label: t("Translate to Arabic", "ترجم إلى العربية"),
			detail: t("Keep your voice, change the language", "بصوتك، بلغة أخرى"),
			context: "Translate this message into Arabic: ",
			mode: "translate" as const,
		},
		{
			icon: PenLine,
			label: t("Rewrite in my style", "أعد الصياغة بأسلوبي"),
			detail: t("Make it sound more like you", "اجعلها تعبّر عنك"),
			context: "Rewrite this in my personal style: ",
			mode: "rewrite" as const,
		},
		{
			icon: Mail,
			label: t("Professional email", "بريد احترافي"),
			detail: t("A little clarity goes a long way", "رسالة واضحة ومباشرة"),
			context: "Write a professional email about ",
			mode: "write" as const,
		},
	];
	return (
		<div className={`writing-workspace ${hasConversation ? "has-conversation" : "is-empty"}`}>
			{!hasConversation && (
				<div className="welcome">
					<h1>{t("What would you like to write?", "ماذا تريد أن تكتب؟")}</h1>
					<p>{t("Write naturally. Sound like yourself.", "اكتب بعفوية. وعبّر عن نفسك.")}</p>
				</div>
			)}
			{hasConversation && (
				<MessageResponse
					userContext={submittedContext}
					text={busy || incomplete ? preview : showOriginal ? original : output}
					language={busy || incomplete ? language : outputLanguage}
					busy={busy}
					incomplete={incomplete}
					phase={phase}
					hasOutput={hasOutput}
					approved={approved}
					showOriginal={showOriginal}
					original={original}
					onEdit={(value) => {
						setOutput(value);
						setApproved(false);
						setLearning("");
						setNotice(null);
					}}
					copy={() => void copy()}
					generate={(v) => void generate(v)}
					approve={() => setApproved(true)}
					toggleOriginal={() => {
						if (incomplete) {
							setPreview("");
							setPhase("completed");
						} else setShowOriginal(!showOriginal);
					}}
					canTransform={canTryExampleVariant}
					retry={() => void generate(retryAction, retryUsesOutput.current)}
					sample={draftIsSample}
					learn={() => void learn()}
					canLearn={Boolean(
						session?.profile?.learningEnabled &&
						!busy &&
						!incomplete &&
						!draftIsSample &&
						original &&
						output.trim() &&
						output.trim() !== original.trim(),
					)}
					analyzing={analyzing}
					learning={learning}
				/>
			)}
			<div className="composer-position">
				<MessageComposer
					context={context}
					setContext={(v) => {
						setContext(v);
						setSampleSelected(false);
						setError(null);
					}}
					language={language}
					setLanguage={(v) => {
						setLanguage(learningLanguage.parse(v));
						if (!["en", "ar"].includes(v)) setSampleSelected(false);
						setError(null);
					}}
					dialect={dialect}
					setDialect={(v) => setDialect(v === "sa" ? "sa" : "msa")}
					channel={channel}
					setChannel={(v) => setChannel(v === "email" ? "email" : "message")}
					mode={mode}
					setMode={setMode}
					busy={busy}
					ready={ready}
					submit={submit}
					stop={() => generation.current?.abort()}
					error={errorText}
					sampleSelected={sampleSelected}
					useSample={useSample}
					inputRef={input}
					provider={selectedProvider}
					geminiAvailable={Boolean(session?.geminiAvailable)}
					setProvider={(value) => {
						setProvider(value);
						setError(null);
					}}
				/>
				{!hasConversation && (
					<>
						<div className="starter-grid">
							{starters.map(
								({ icon: Icon, label, detail, context: starter, mode: starterMode }) => (
									<button
										className="starter-suggestion"
										type="button"
										key={label}
										onClick={() => {
											setContext(starter);
											setMode(starterMode);
											setSampleSelected(false);
											setError(null);
											if (starterMode === "translate") setLanguage("ar");
											if (Icon === Mail) setChannel("email");
											input.current?.focus();
										}}
									>
										<Icon size={18} strokeWidth={1.7} />
										<strong>{label}</strong>
										<span>{detail}</span>
										<ArrowUpRight className="starter-arrow" size={15} />
									</button>
								),
							)}
						</div>
						<button
							className="reply-starter text-button"
							onClick={() => {
								setContext("");
								setMode("reply");
								setSampleSelected(false);
								input.current?.focus();
							}}
						>
							<Reply size={14} />
							{t("Or reply to a message", "أو ردّ على رسالة")}
						</button>
					</>
				)}
			</div>
			<footer className="workspace-footnote">
				<ShieldCheck size={13} />
				<span>
					{session?.profile?.historyEnabled
						? t(
								"Inputs and completed drafts are saved for 30 days. Review before sending.",
								"تُحفظ المدخلات والمسودات المكتملة لمدة ٣٠ يومًا. راجعها قبل الإرسال.",
							)
						: t(
								"Your words stay yours. Review every message before sending.",
								"كلماتك لك. راجع كل رسالة قبل إرسالها.",
							)}
				</span>
			</footer>
			<div role="status" className={notice ? "toast" : "sr-only"}>
				{notice === "copied"
					? t("Message copied", "تم نسخ الرسالة")
					: notice === "copy-error"
						? t("Select and copy your message manually.", "حدّد الرسالة وانسخها يدويًا.")
						: ""}
			</div>
		</div>
	);
}
