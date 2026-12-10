import { z } from "zod";

export const learningLanguages = {
	en: "English",
	ar: "Arabic",
	bn: "Bangla",
	ur: "Urdu",
	hi: "Hindi",
};
export const learningLanguage = z.enum(["en", "ar", "bn", "ur", "hi"]);
export type LearningLanguage = z.infer<typeof learningLanguage>;

export const rules = {
	lowercase:
		"Prefer lowercase sentence openings where appropriate. Keep proper names and identifiers intact.",
	fewerCommas: "Use fewer optional commas while preserving clarity.",
	doubleDots: "Use double dots sparingly for conversational pauses.",
	fewerStops: "Omit optional final full stops in casual messages.",
	shorter: "Prefer concise wording and shorter sentences.",
	paragraphs: "Use short paragraphs separated by blank lines.",
	noGreeting: "Skip unnecessary greetings and get to the point.",
	noClosing: "Skip unnecessary sign-offs.",
	fewerEmoji: "Use fewer emoji.",
	casual: "Use simple conversational wording while preserving respect.",
	formal: "Use respectful formal wording where appropriate.",
	saudi: "Prefer natural Saudi conversational Arabic when the requested dialect permits it.",
	arabicPunctuation: "Prefer Arabic punctuation marks where appropriate.",
	questions: "Use a question mark for direct questions.",
	direct: "Lead with the request and keep the tone respectful.",
	plainWords: "Prefer familiar words and everyday expressions.",
};
export type LearningRule = keyof typeof rules;
export const ruleCategories: Record<LearningRule, [string, string]> = {
	lowercase: ["Capitalization", "الأحرف الكبيرة والصغيرة"],
	fewerCommas: ["Punctuation", "علامات الترقيم"],
	doubleDots: ["Punctuation", "علامات الترقيم"],
	fewerStops: ["Punctuation", "علامات الترقيم"],
	questions: ["Punctuation", "علامات الترقيم"],
	arabicPunctuation: ["Punctuation", "علامات الترقيم"],
	shorter: ["Length", "الطول"],
	paragraphs: ["Structure", "البنية"],
	noGreeting: ["Greetings", "التحيات"],
	noClosing: ["Sign-offs", "الخاتمة"],
	fewerEmoji: ["Emoji", "الرموز التعبيرية"],
	casual: ["Tone", "النبرة"],
	formal: ["Tone", "النبرة"],
	saudi: ["Dialect", "اللهجة"],
	direct: ["Directness", "المباشرة"],
	plainWords: ["Vocabulary", "المفردات"],
};

export type LearningRecord = {
	id: string;
	language: LearningLanguage;
	original: string;
	edited: string;
	rule: LearningRule | null;
	updatedRule: LearningRule | null;
	status: "processing" | "failed" | "none" | "pending" | "accepted" | "rejected" | "superseded";
	reason: string | null;
	createdAt: number;
};
export type LearningVersion = {
	language: LearningLanguage;
	revision: number;
	rules: LearningRule[];
	correctionId: string | null;
	createdAt: number;
};
export type LearningOverview = {
	enabled: boolean;
	retentionDays: number;
	corrections: LearningRecord[];
	versions: LearningVersion[];
	counts: { approved: number; pending: number; accepted: number; rejected: number; active: number };
};
