export const examples = {
	en: {
		language: "English",
		input: "Tell the client that the project is complete and ask them to check it.",
		generic:
			"Dear Client, I am pleased to inform you that the project has been completed. Kindly review it at your earliest convenience.",
		opening: "hi..",
		message: "the project is completed now..",
		closing: "please check it and let me know if anything needs to be changed",
	},
	ar: {
		language: "العربية",
		input: "أخبر العميل أن المشروع انتهى واطلب منه مراجعته.",
		generic: "عميلنا العزيز، يسرّني إبلاغكم باكتمال المشروع. نرجو منكم مراجعته في أقرب وقت ممكن.",
		opening: "هلا..",
		message: "خلصنا المشروع..",
		closing: "شيّك عليه وعلّمني إذا فيه شي يحتاج تعديل",
	},
	bn: {
		language: "বাংলা",
		input: "ক্লায়েন্টকে বলুন কাজ শেষ হয়েছে এবং দেখে জানাতে বলুন।",
		generic:
			"প্রিয় গ্রাহক, আনন্দের সঙ্গে জানাচ্ছি যে প্রকল্পটি সম্পন্ন হয়েছে। অনুগ্রহ করে আপনার সুবিধামতো এটি পর্যালোচনা করুন।",
		opening: "হ্যালো..",
		message: "কাজটা শেষ হয়েছে..",
		closing: "একবার দেখে জানাবেন কিছু বদলাতে হবে কি না",
	},
} as const;
export type ExampleLanguage = keyof typeof examples;
