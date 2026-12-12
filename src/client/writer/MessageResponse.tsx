import {
	Check,
	Copy,
	Minimize2,
	Maximize2,
	Pencil,
	RotateCcw,
	BookOpen,
	CheckCheck,
	Ellipsis,
} from "lucide-react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { useEffect, useRef } from "react";
import { BrandMark } from "../ui/AppShell";
import { usePreferences } from "../ui/Preferences";
export function MessageResponse({
	userContext,
	text,
	language,
	busy,
	incomplete,
	phase,
	hasOutput,
	approved,
	showOriginal,
	original,
	onEdit,
	copy,
	generate,
	approve,
	toggleOriginal,
	canTransform,
	sample,
	learn,
	canLearn,
	analyzing,
	learning,
	retry,
}: {
	userContext: string;
	text: string;
	language: string;
	busy: boolean;
	incomplete: boolean;
	phase: string;
	hasOutput: boolean;
	approved: boolean;
	showOriginal: boolean;
	original: string;
	onEdit: (s: string) => void;
	copy: () => void;
	generate: (
		variant: "rewrite" | "shorter" | "longer" | "translate" | "tone" | "improve" | "standard",
	) => void;
	approve: () => void;
	toggleOriginal: () => void;
	canTransform: boolean;
	sample: boolean;
	learn: () => void;
	canLearn: boolean;
	analyzing: boolean;
	learning: string;
	retry: () => void;
}) {
	const { locale } = usePreferences();
	const ar = locale === "ar";
	const t = (en: string, arabic: string) => (ar ? arabic : en);
	const ref = useRef<HTMLTextAreaElement>(null);
	useEffect(() => {
		const el = ref.current;
		if (el && busy) el.scrollTop = el.scrollHeight;
	}, [text, busy]);
	return (
		<section className="message-list" aria-label={t("Your message", "رسالتك")}>
			<div className="user-message" dir="auto">
				{userContext}
			</div>
			<article className="assistant-message">
				<div className="assistant-label">
					<BrandMark />
					<strong>WritingLikeMe</strong>
					<span>
						{sample
							? ar
								? "مثال تجريبي"
								: "Sample draft"
							: busy
								? ar
									? "جارٍ الكتابة"
									: "Writing your message"
								: ar
									? "بصوتك"
									: "In your voice"}
					</span>
				</div>
				{busy && !text && (
					<div className="stream-skeleton" role="status">
						<span />
						<span />
						<span />
						<span className="sr-only">{t("Connecting…", "جارٍ الاتصال…")}</span>
					</div>
				)}
				<textarea
					ref={ref}
					className="response-editor"
					aria-label={
						showOriginal
							? t(sample ? "Original sample" : "Original draft", "المسودة الأصلية")
							: t("Draft editor", "محرر المسودة")
					}
					lang={language}
					dir={language === "ar" || language === "ur" ? "rtl" : "auto"}
					value={text}
					readOnly={busy || incomplete || showOriginal || !original}
					onChange={(e) => onEdit(e.target.value)}
					rows={2}
				/>
				{busy && (
					<p className="stream-status" role="status">
						<span className="stream-cursor" />
						{phase === "finalizing"
							? t("Finalizing…", "جارٍ التحقق…")
							: t("Drafting…", "جارٍ كتابة المسودة…")}
					</p>
				)}
				{incomplete && (
					<p className="inline-status" role="status">
						{ar ? "مسودة غير مكتملة. يمكنك إعادة المحاولة." : "Incomplete draft. You can retry."}
					</p>
				)}
				{(phase === "failed" || phase === "cancelled") && (
					<button className="control" onClick={retry}>
						{t("Retry", "أعد المحاولة")}
					</button>
				)}
				{!busy && hasOutput && (
					<div className="message-actions">
						<button
							className="icon-button"
							aria-label={t("Copy", "انسخ")}
							title={t("Copy", "انسخ")}
							onClick={copy}
							disabled={incomplete || showOriginal}
						>
							<Copy size={17} />
						</button>
						<button
							className="icon-button"
							aria-label={t("Edit response", "عدّل الرد")}
							title="Edit response"
							onClick={() => {
								if (showOriginal) toggleOriginal();
								ref.current?.focus();
							}}
							disabled={incomplete}
						>
							<Pencil size={17} />
						</button>
						<button
							className="icon-button"
							aria-label={t("Regenerate", "أنشئ مجددًا")}
							title="Regenerate"
							disabled={!canTransform}
							onClick={() => generate("standard")}
						>
							<RotateCcw size={17} />
						</button>
						<span className="actions-divider" />
						<button
							className="compact-action"
							disabled={!canTransform}
							onClick={() => generate("shorter")}
						>
							<Minimize2 size={15} />
							{ar ? "اختصر" : "Make shorter"}
						</button>
						<button
							className="compact-action"
							disabled={!canTransform}
							onClick={() => generate("longer")}
						>
							<Maximize2 size={15} />
							{ar ? "وسّع" : "Make longer"}
						</button>
						<Dropdown.Root dir={ar ? "rtl" : "ltr"}>
							<Dropdown.Trigger
								className="icon-button"
								aria-label={t("More message actions", "المزيد من إجراءات الرسالة")}
							>
								<Ellipsis size={18} />
							</Dropdown.Trigger>
							<Dropdown.Portal>
								<Dropdown.Content className="dropdown-content" sideOffset={8}>
									<Dropdown.Item onSelect={() => generate("rewrite")} disabled={!canTransform}>
										Rewrite
									</Dropdown.Item>
									{!sample && (
										<>
											<Dropdown.Item
												disabled={!canTransform}
												onSelect={() => generate("translate")}
											>
												Translate
											</Dropdown.Item>
											<Dropdown.Item disabled={!canTransform} onSelect={() => generate("tone")}>
												Change tone
											</Dropdown.Item>
											<Dropdown.Item disabled={!canTransform} onSelect={() => generate("improve")}>
												Improve
											</Dropdown.Item>
										</>
									)}
									<Dropdown.Item onSelect={toggleOriginal}>
										{incomplete
											? t("Return to completed draft", "ارجع إلى المسودة المكتملة")
											: showOriginal
												? t("Show edited draft", "اعرض المسودة المعدلة")
												: t("View original", "اعرض الأصل")}
									</Dropdown.Item>
								</Dropdown.Content>
							</Dropdown.Portal>
						</Dropdown.Root>
						<button
							className={`approval-button ${approved ? "is-approved" : ""}`}
							onClick={approve}
							disabled={incomplete || showOriginal}
						>
							{approved ? <CheckCheck size={15} /> : <Check size={15} />}
							<span>{approved ? (ar ? "معتمدة" : "Approved") : ar ? "اعتمد" : "Approve"}</span>
						</button>
					</div>
				)}
				{canLearn && (
					<div className="learning-prompt">
						<BookOpen size={18} />
						<div>
							<strong>{ar ? "علّمني طريقتك" : "A little more like you"}</strong>
							<p>
								{ar
									? "راجع التغييرات قبل تعلّمها."
									: "Submit your correction, then review the suggested preference."}
							</p>
						</div>
						<button className="control" onClick={learn} disabled={analyzing}>
							{analyzing
								? t("Analyzing…", "جارٍ التحليل…")
								: t("Learn from this correction", "تعلّم من هذا التصحيح")}
						</button>
					</div>
				)}
				{learning && <p role="status">{learning}</p>}
			</article>
		</section>
	);
}
