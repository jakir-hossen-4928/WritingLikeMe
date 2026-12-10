export const exampleContext =
	"Tell Noor that the revised proposal is ready for review. Include the reference ABC-123.";

const examples = {
	en: {
		standard: "Hi Noor, the revised proposal is ready for your review. The reference is ABC-123.",
		shorter: "Hi Noor, the revised proposal (ABC-123) is ready for review.",
		longer:
			"Hi Noor,\n\nThe revised proposal is ready for your review. You can refer to it using ABC-123.",
		rewrite: "Hi Noor, you can now review the revised proposal. Its reference is ABC-123.",
	},
	ar: {
		standard: "مرحبًا نور، المقترح المعدّل جاهز للمراجعة. الرقم المرجعي هو ABC-123.",
		shorter: "مرحبًا نور، المقترح المعدّل (ABC-123) جاهز للمراجعة.",
		longer: "مرحبًا نور،\n\nالمقترح المعدّل جاهز لمراجعتك. يمكنك الرجوع إليه باستخدام الرقم ABC-123.",
		rewrite: "مرحبًا نور، يمكنك الآن مراجعة المقترح المعدّل. رقمه المرجعي ABC-123.",
	},
	sa: {
		standard: "هلا نور، المقترح المعدّل جاهز للمراجعة. رقمه المرجعي ABC-123.",
		shorter: "هلا نور، المقترح المعدّل (ABC-123) جاهز للمراجعة.",
		longer: "هلا نور،\n\nالمقترح المعدّل جاهز لمراجعتك. تقدرين ترجعين له بالرقم ABC-123.",
		rewrite: "هلا نور، الحين تقدرين تراجعين المقترح المعدّل. رقمه ABC-123.",
	},
};

export type Variant = keyof typeof examples.en;

export function exampleDraft(
	language: "en" | "ar",
	dialect: "msa" | "sa",
	channel: "message" | "email",
	variant: Variant,
) {
	const draft = examples[language === "ar" && dialect === "sa" ? "sa" : language][variant];
	if (channel === "message") return draft;
	const subject = language === "ar" ? "المقترح المعدّل للمراجعة" : "Revised proposal for review";
	return subject + "\n\n" + draft;
}
