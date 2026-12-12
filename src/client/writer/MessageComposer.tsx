import { ArrowUp, Globe2, SlidersHorizontal, Square, Sparkles } from "lucide-react";
import { useEffect, useRef, type FormEvent } from "react";
import * as Popover from "@radix-ui/react-popover";
import { SelectField } from "../ui/SelectField.tsx";
import { usePreferences } from "../ui/Preferences";
export type WritingMode = "write" | "rewrite" | "translate" | "reply" | "shorter" | "longer";
export function MessageComposer({
	context,
	setContext,
	language,
	setLanguage,
	dialect,
	setDialect,
	channel,
	setChannel,
	mode,
	setMode,
	busy,
	ready,
	submit,
	stop,
	error,
	sampleSelected,
	useSample,
	inputRef,
	provider,
	geminiAvailable,
	setProvider,
}: {
	context: string;
	setContext: (v: string) => void;
	language: string;
	setLanguage: (v: string) => void;
	dialect: string;
	setDialect: (v: string) => void;
	channel: string;
	setChannel: (v: string) => void;
	mode: WritingMode;
	setMode: (v: WritingMode) => void;
	busy: boolean;
	ready: boolean;
	submit: (e: FormEvent<HTMLFormElement>) => void;
	stop: () => void;
	error: string | null;
	sampleSelected: boolean;
	useSample: () => void;
	inputRef: React.RefObject<HTMLTextAreaElement | null>;
	provider: "workers-ai" | "gemini";
	geminiAvailable: boolean;
	setProvider: (provider: "workers-ai" | "gemini") => void;
}) {
	const { locale } = usePreferences();
	const ar = locale === "ar";
	const t = (en: string, arabic: string) => (ar ? arabic : en);
	const form = useRef<HTMLFormElement>(null);
	useEffect(() => {
		const el = inputRef.current;
		if (el) {
			el.style.height = "auto";
			el.style.height = Math.min(220, Math.max(58, el.scrollHeight)) + "px";
		}
	}, [context, inputRef]);
	const modes: [WritingMode, string, string][] = [
		["write", "Write", "اكتب"],
		["rewrite", "Rewrite", "أعد الصياغة"],
		["translate", "Translate", "ترجم"],
		["reply", "Reply", "رد"],
		["shorter", "Shorten", "اختصر"],
		["longer", "Expand", "وسّع"],
	];
	return (
		<div className="composer-wrap">
			<form
				className={`message-composer ${busy ? "is-busy" : ""}`}
				ref={form}
				onSubmit={submit}
				noValidate
			>
				<textarea
					ref={inputRef}
					aria-label={ar ? "سياق الرسالة" : "Message context"}
					placeholder={
						mode === "reply"
							? t("Paste the message you want to reply to…", "ألصق الرسالة التي تريد الرد عليها…")
							: t("Tell me what you want to write…", "أخبرني بما تريد أن تكتب…")
					}
					value={context}
					onChange={(e) => setContext(e.target.value)}
					disabled={!ready || busy}
					aria-invalid={Boolean(error)}
					aria-describedby={error ? "composer-error" : undefined}
					dir="auto"
					rows={2}
					enterKeyHint="send"
					onKeyDown={(e) => {
						if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
							e.preventDefault();
							form.current?.requestSubmit();
						}
					}}
				/>
				<div className="composer-controls">
					<div className="composer-options">
						<SelectField
							compact
							icon={<Globe2 size={16} aria-hidden="true" />}
							label={t("Output language", "لغة الرسالة")}
							value={language}
							disabled={busy}
							onChange={setLanguage}
							options={[
								{ value: "en", label: "English", lang: "en" },
								{ value: "ar", label: "العربية", lang: "ar" },
								{ value: "bn", label: "বাংলা", lang: "bn" },
								{ value: "ur", label: "اردو", lang: "ur" },
								{ value: "hi", label: "हिन्दी", lang: "hi" },
							]}
						/>
						<Popover.Root>
							<Popover.Trigger
								className="option-chip"
								aria-label={ar ? "خيارات الكتابة" : "Writing options"}
							>
								<SlidersHorizontal size={16} />
								<span>{ar ? "خيارات" : "Options"}</span>
							</Popover.Trigger>
							<Popover.Portal>
								<Popover.Content
									className="composer-popover"
									sideOffset={8}
									align="start"
									collisionPadding={12}
								>
									<h3>{t("Writing options", "خيارات الكتابة")}</h3>
									<div className="option-field">
										<span>{t("AI provider", "مزود الذكاء الاصطناعي")}</span>
										<SelectField
											label={t("AI provider", "مزود الذكاء الاصطناعي")}
											value={sampleSelected ? "workers-ai" : provider}
											disabled={busy || sampleSelected || !geminiAvailable}
											onChange={(value) =>
												setProvider(value === "gemini" ? "gemini" : "workers-ai")
											}
											options={[
												{ value: "workers-ai", label: "Cloudflare Workers AI" },
												...(geminiAvailable ? [{ value: "gemini", label: "Google Gemini" }] : []),
											]}
										/>
										<p>
											{sampleSelected
												? t("Sample style", "أسلوب تجريبي")
												: t(
														"Uses your saved preferences and approved samples.",
														"يطبّق تفضيلات الكتابة والعينات المعتمدة.",
													)}
										</p>
									</div>
									<div className="option-field">
										<span>{t("Communication type", "نوع التواصل")}</span>
										<SelectField
											label={t("Communication type", "نوع التواصل")}
											value={channel}
											onChange={setChannel}
											disabled={busy}
											options={[
												{ value: "message", label: t("WhatsApp", "واتساب") },
												{ value: "email", label: t("Email", "بريد إلكتروني") },
											]}
										/>
									</div>
									{language === "ar" && (
										<div className="option-field">
											<span>{t("Arabic dialect", "اللهجة العربية")}</span>
											<SelectField
												label={t("Arabic dialect", "اللهجة العربية")}
												value={dialect}
												onChange={setDialect}
												disabled={busy}
												options={[
													{ value: "msa", label: t("Modern Standard Arabic", "العربية الفصحى") },
													{ value: "sa", label: t("Saudi Arabic", "اللهجة السعودية") },
												]}
											/>
										</div>
									)}
									<Popover.Arrow className="popover-arrow" />
								</Popover.Content>
							</Popover.Portal>
						</Popover.Root>
						<SelectField
							compact
							icon={<Sparkles size={16} aria-hidden="true" />}
							label={t("Writing mode", "وضع الكتابة")}
							value={mode}
							disabled={busy}
							onChange={(value) => {
								const next = modes.find(([key]) => key === value);
								if (next) setMode(next[0]);
							}}
							options={modes.map(([value, en, arabic]) => ({ value, label: t(en, arabic) }))}
						/>
					</div>
					{busy ? (
						<button
							className="send-button"
							key="stop"
							type="button"
							onClick={(event) => {
								event.preventDefault();
								stop();
							}}
							aria-label={ar ? "أوقف إنشاء المسودة" : "Stop generating"}
						>
							<Square size={16} fill="currentColor" />
						</button>
					) : (
						<button
							className="send-button"
							key="generate"
							type="submit"
							disabled={!ready}
							aria-label={
								sampleSelected
									? t("Generate sample draft", "أنشئ مسودة تجريبية")
									: t("Generate draft", "أنشئ مسودة")
							}
							title="Enter to send"
						>
							<ArrowUp size={20} />
						</button>
					)}
				</div>
			</form>
			{provider === "gemini" && !sampleSelected && (
				<p className="privacy-note">
					{t(
						"Gemini receives your draft context, style preferences, and relevant approved samples.",
						"يتلقّى Gemini سياق المسودة وتفضيلات الأسلوب وعينات الكتابة المعتمدة ذات الصلة.",
					)}
				</p>
			)}
			{error && (
				<p id="composer-error" className="composer-error" role="alert">
					{error}
				</p>
			)}
			<div className="composer-caption">
				<button
					type="button"
					className="text-button"
					disabled={!ready || busy || !["en", "ar"].includes(language)}
					onClick={useSample}
				>
					{t("Use sample context", "استخدم مثالًا")}
				</button>
				<span>
					{ar
						? "Enter للإرسال · Shift + Enter لسطر جديد"
						: "Enter to send · Shift + Enter for a new line"}
				</span>
			</div>
		</div>
	);
}
