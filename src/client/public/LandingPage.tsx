import { Link } from "@tanstack/react-router";
import {
	ArrowDown,
	ArrowUpRight,
	BookOpen,
	Check,
	CircleHelp,
	Fingerprint,
	Globe2,
	Languages,
	LockKeyhole,
	PencilLine,
	Plus,
	Sparkles,
	Zap,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAccount } from "../account/session.ts";
import { usePreferences } from "../ui/Preferences.tsx";
import { PublicBrand, PublicHeader } from "./PublicHeader.tsx";
import { examples, type ExampleLanguage } from "./examples.ts";

type Translate = (english: string, arabic: string) => string;

function Compare({ t }: { t: Translate }) {
	const [language, setLanguage] = useState<ExampleLanguage>("en");
	const example = examples[language];
	return (
		<section className="voice-demo" aria-labelledby="demo-title">
			<div className="voice-head">
				<div>
					<h2 id="demo-title">{t("Same message, different voice", "نفس الرسالة بصوت مختلف")}</h2>
					<p>{t("Illustrative product demo", "عرض توضيحي للمنتج")}</p>
				</div>
				<div className="voice-languages" role="group" aria-label={t("Demo language", "لغة المثال")}>
					{(Object.keys(examples) as ExampleLanguage[]).map((key) => (
						<button
							type="button"
							key={key}
							lang={key}
							aria-pressed={language === key}
							onClick={() => setLanguage(key)}
						>
							{examples[key].language}
						</button>
					))}
				</div>
			</div>
			<div className="voice-body" key={language} aria-live="polite">
				<div className="voice-input">
					<PencilLine size={17} aria-hidden="true" />
					<div>
						<strong>{t("What you want to say", "ما تريد قوله")}</strong>
						<p lang={language} dir="auto">
							{example.input}
						</p>
					</div>
				</div>
				<div className="voice-outputs">
					<div className="voice-generic">
						<h3>{t("Generic AI", "صياغة عامة")}</h3>
						<p lang={language} dir="auto">
							{example.generic}
						</p>
					</div>
					<div className="voice-personal">
						<h3>
							<Sparkles size={15} />
							{t("WritingLikeMe", "WritingLikeMe")}
						</h3>
						<p lang={language} dir="auto">
							<mark>{example.opening}</mark> <mark>{example.message}</mark> {example.closing}
						</p>
					</div>
				</div>
			</div>
			<div className="voice-foot">
				<Fingerprint size={16} aria-hidden="true" />
				<span>
					{t(
						"More conversational · Direct wording · Your punctuation",
						"نبرة أقرب للمحادثة · صياغة مباشرة · علامات ترقيمك",
					)}
				</span>
			</div>
		</section>
	);
}

const showcases = [
	{
		key: "workspace",
		en: "Workspace",
		ar: "مساحة الكتابة",
		enDetail: "Choose a language, draft a message and edit it in one place.",
		arDetail: "اختر اللغة وأنشئ الرسالة وعدّلها في مكان واحد.",
		width: 1280,
		height: 800,
	},
	{
		key: "streaming",
		en: "Streaming",
		ar: "الكتابة المباشرة",
		enDetail: "Read the draft as it comes in and stop generation when you need to.",
		arDetail: "اقرأ المسودة أثناء توليدها وأوقف الإنشاء متى احتجت.",
		width: 1280,
		height: 720,
	},
	{
		key: "style-studio",
		en: "Style Studio",
		ar: "استوديو الأسلوب",
		enDetail: "See your default language, style notes and approved preferences.",
		arDetail: "عرض اللغة الافتراضية وملاحظات الأسلوب والتفضيلات المعتمدة.",
		width: 1280,
		height: 800,
	},
	{
		key: "learning",
		en: "Learning Center",
		ar: "مركز التعلّم",
		enDetail: "Review suggestions and decide which preferences to use.",
		arDetail: "راجع الاقتراحات واختر التفضيلات التي تريد استخدامها.",
		width: 1280,
		height: 800,
	},
	{
		key: "history",
		en: "History",
		ar: "السجل",
		enDetail: "Find saved drafts and their input when history is enabled.",
		arDetail: "اعثر على المسودات ومدخلاتها عند تفعيل السجل.",
		width: 1280,
		height: 800,
	},
	{
		key: "mobile",
		en: "Mobile",
		ar: "الجوال",
		enDetail: "Use the same writing tools and account on your phone.",
		arDetail: "استخدم أدوات الكتابة والحساب نفسه على هاتفك.",
		width: 368,
		height: 850,
	},
] as const;

function Showcase({ t }: { t: Translate }) {
	const [active, setActive] = useState(0);
	const item = showcases[active]!;
	return (
		<section className="public-section public-wrap showcase-section" id="showcase">
			<div className="public-section-heading">
				<h2>{t("A space for your words", "مساحة لكلماتك")}</h2>
				<p>
					{t(
						"Explore the actual WritingLikeMe interface.",
						"تعرّف على واجهة WritingLikeMe الفعلية.",
					)}
				</p>
			</div>
			<div className="showcase-frame">
				<div
					className="showcase-nav"
					role="group"
					aria-label={t("Product screens", "شاشات المنتج")}
				>
					{showcases.map((screen, i) => (
						<button
							key={screen.key}
							type="button"
							aria-pressed={active === i}
							onClick={() => setActive(i)}
						>
							{t(screen.en, screen.ar)}
						</button>
					))}
				</div>
				<figure className="showcase-figure" key={item.key}>
					<figcaption>
						<strong>{t(item.en, item.ar)}</strong>
						<span>{t(item.enDetail, item.arDetail)}</span>
					</figcaption>
					<div className="showcase-image">
						<img
							src={"/landing/" + item.key + ".webp"}
							alt={t(
								item.en + " screen with illustrative data",
								"شاشة " + item.ar + " ببيانات توضيحية",
							)}
							width={item.width}
							height={item.height}
							loading="lazy"
							decoding="async"
						/>
					</div>
				</figure>
			</div>
		</section>
	);
}

function Reveal({ children }: { children: ReactNode }) {
	const target = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const node = target.current;
		if (
			!node ||
			!("IntersectionObserver" in window) ||
			matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					node.classList.add("public-enter");
					observer.disconnect();
				}
			},
			{ threshold: 0.12 },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, []);
	return <div ref={target}>{children}</div>;
}

export function LandingPage() {
	const { locale } = usePreferences();
	const { session } = useAccount();
	const ar = locale === "ar";
	const t: Translate = (en, arabic) => (ar ? arabic : en);
	const entry = session ? (session.profile ? "/workspace" : "/onboarding") : "/login";
	const getStarted = session
		? t("Open workspace", "افتح مساحة الكتابة")
		: t("Get started", "ابدأ الآن");
	const features = [
		[
			Fingerprint,
			t("Your writing style", "أسلوبك في الكتابة"),
			t(
				"Keep your usual vocabulary, punctuation and capitalization in the draft.",
				"استخدم مفرداتك وعلامات الترقيم وطريقتك المعتادة في الصياغة.",
			),
		],
		[
			Languages,
			t("Multilingual writing", "كتابة بعدة لغات"),
			t(
				"Write the context in one language and choose another for the result.",
				"اكتب السياق بلغة واختر لغة أخرى للرسالة.",
			),
		],
		[
			BookOpen,
			t("Personalized learning", "تعلّم مخصّص"),
			t(
				"Review suggestions from your corrections and approve the ones you want to keep.",
				"راجع الاقتراحات المستندة إلى تصحيحاتك واعتمد ما تريد الاحتفاظ به.",
			),
		],
		[
			Zap,
			t("Real-time generation", "إنشاء مباشر"),
			t(
				"Watch the draft appear as it generates. Stop or edit it before you copy.",
				"شاهد المسودة أثناء توليدها. أوقف الإنشاء أو عدّلها قبل نسخها.",
			),
		],
		[
			Sparkles,
			t("Writing Style Studio", "استوديو الأسلوب"),
			t(
				"Review your active preferences, add style notes in your profile and choose a dialect in the composer.",
				"راجع تفضيلاتك النشطة وأضف ملاحظات الأسلوب في ملفك واختر اللهجة من محرر الرسالة.",
			),
		],
		[
			LockKeyhole,
			t("Privacy and control", "الخصوصية والتحكّم"),
			t(
				"Choose whether to save drafts or use corrections for learning.",
				"اختر حفظ المسودات أو استخدام التصحيحات في التعلّم.",
			),
		],
	] as const;
	const steps = [
		[
			t("Tell us what you want to write", "أخبرنا بما تريد كتابته"),
			t(
				"Describe the message and include the facts the recipient needs.",
				"صِف الرسالة وأضف المعلومات التي يحتاجها المتلقي.",
			),
		],
		[
			t("Make it sound like you", "اكتبها بصوتك"),
			t(
				"Choose an output language and communication type. Your active preferences guide the draft.",
				"اختر لغة الرسالة ونوع التواصل. تستخدم المسودة تفضيلاتك النشطة.",
			),
		],
		[
			t("Refine and personalize", "عدّل وخصّص"),
			t(
				"Edit before you copy. If learning is enabled, submit a correction and review the suggestion.",
				"عدّل الرسالة قبل نسخها. إذا كان التعلّم مفعّلًا، أرسل تصحيحًا وراجع الاقتراح.",
			),
		],
	];
	const faq = [
		[
			t("What is WritingLikeMe?", "ما هو WritingLikeMe؟"),
			t(
				"A writing assistant that drafts, translates and revises messages using your saved style preferences.",
				"مساعد للكتابة ينشئ الرسائل ويترجمها ويعيد صياغتها وفق تفضيلاتك المحفوظة.",
			),
		],
		[
			t("How does it learn my writing style?", "كيف يتعلّم أسلوبي؟"),
			t(
				"You can write style notes, supply an optional sample during onboarding, or submit corrections when learning is enabled. Approved suggestions guide future drafts.",
				"يمكنك إضافة ملاحظات الأسلوب وتقديم عينة اختيارية عند الإعداد أو إرسال تصحيحات عند تفعيل التعلّم. تُستخدم الاقتراحات المعتمدة في المسودات اللاحقة.",
			),
		],
		[
			t(
				"Can I write in Bangla and generate Arabic messages?",
				"هل أستطيع الكتابة بالبنغالية وإنشاء رسالة بالعربية؟",
			),
			t(
				"Yes. Enter your context in Bangla and choose Arabic. You can select Modern Standard Arabic or Saudi Arabic.",
				"نعم. اكتب السياق بالبنغالية واختر العربية الفصحى أو اللهجة السعودية.",
			),
		],
		[
			t("Do I need to provide writing samples?", "هل يجب تقديم عينات كتابة؟"),
			t(
				"Samples are optional. Start with a draft and add style notes when you want more specific guidance.",
				"العينات اختيارية. ابدأ بمسودة وأضف ملاحظات الأسلوب عندما تحتاج إلى توجيه أدق.",
			),
		],
		[
			t("Can I disable personalized learning?", "هل يمكن إيقاف التعلّم المخصّص؟"),
			t(
				"Yes. Turn learning off in your profile or Learning Center.",
				"نعم. أوقف التعلّم من ملفك الشخصي أو مركز التعلّم.",
			),
		],
		[
			t("How do I manage my writing history?", "كيف أدير سجل الرسائل؟"),
			t(
				"History starts off. When enabled, it keeps the input and completed draft for 30 days. Open Message History to search or delete saved entries.",
				"السجل متوقف افتراضيًا. عند تفعيله تُحفظ المدخلات والمسودات المكتملة لمدة ٣٠ يومًا. افتح سجل الرسائل للبحث أو الحذف.",
			),
		],
		[
			t("How do I create an account?", "كيف أنشئ حسابًا؟"),
			t(
				"Continue with Google and complete your profile to open your personal workspace.",
				"تابع باستخدام Google وأكمل ملفك الشخصي لفتح مساحة الكتابة.",
			),
		],
		[
			t("Can I use WritingLikeMe on my phone?", "هل أستطيع استخدامه على هاتفي؟"),
			t(
				"Yes. Open WritingLikeMe in your mobile browser and sign in with the same Google account.",
				"نعم. افتح WritingLikeMe في متصفح الهاتف وسجّل الدخول بحساب Google نفسه.",
			),
		],
	];
	return (
		<div className="public-site">
			<PublicHeader />
			<main id="content">
				<div className="hero-field">
					<section className="public-hero public-wrap">
						<div className="hero-copy">
							<h1>
								{t("AI that writes", "ذكاء اصطناعي يكتب")} <em>{t("like you.", "بصوتك.")}</em>
							</h1>
							<p>
								{t(
									"Write in your own voice, in any supported language. WritingLikeMe adapts to your vocabulary, punctuation, tone and style.",
									"اكتب بصوتك بأي لغة مدعومة. يتكيّف WritingLikeMe مع مفرداتك وعلامات الترقيم ونبرة رسائلك وأسلوبك.",
								)}
							</p>
							<div className="hero-actions">
								<Link to={entry} className="public-button">
									{getStarted}
									<ArrowUpRight size={18} />
								</Link>
								<a href="#how-it-works" className="public-text-link">
									{t("See how it works", "شاهد طريقة الاستخدام")}
									<ArrowDown size={16} />
								</a>
							</div>
						</div>
						<Compare t={t} />
					</section>
				</div>
				<Reveal>
					<section id="features" className="public-section public-wrap">
						<div className="public-section-heading">
							<h2>{t("Make every draft your own", "اجعل كل مسودة تعبّر عنك")}</h2>
							<p>
								{t(
									"From the first sentence to the final edit, you decide how your message sounds.",
									"من الجملة الأولى حتى التعديل الأخير، أنت من يحدد نبرة الرسالة.",
								)}
							</p>
						</div>
						<div className="feature-ledger">
							{features.map(([Icon, title, copy]) => (
								<article key={title}>
									<Icon size={20} aria-hidden="true" />
									<h3>{title}</h3>
									<p>{copy}</p>
								</article>
							))}
						</div>
					</section>
				</Reveal>
				<Reveal>
					<Showcase t={t} />
				</Reveal>
				<Reveal>
					<section id="how-it-works" className="public-section public-wrap">
						<div className="public-section-heading">
							<h2>{t("From thought to message", "من الفكرة إلى الرسالة")}</h2>
						</div>
						<ol className="public-steps">
							{steps.map(([title, copy], i) => (
								<li key={title}>
									<span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
									<h3>{title}</h3>
									<p>{copy}</p>
								</li>
							))}
						</ol>
					</section>
				</Reveal>
				<Reveal>
					<section className="public-section public-wrap multilingual-section">
						<div>
							<Globe2 size={23} aria-hidden="true" />
							<h2>{t("Change languages. Keep your voice.", "غيّر اللغة واحتفظ بصوتك.")}</h2>
							<p>
								{t(
									"Write context in the language that comes naturally. Choose an output language when you draft.",
									"اكتب السياق باللغة التي ترتاح لها ثم اختر لغة الرسالة.",
								)}
							</p>
							<ul className="public-language-list">
								{[
									["en", "English"],
									["ar", "العربية"],
									["bn", "বাংলা"],
									["ur", "اردو"],
									["hi", "हिन्दी"],
								].map(([lang, name]) => (
									<li key={lang} lang={lang}>
										{name}
									</li>
								))}
							</ul>
						</div>
						<figure className="language-pair">
							<figcaption>{t("Illustrative translation", "مثال توضيحي للترجمة")}</figcaption>
							<div>
								<strong lang="bn">বাংলা</strong>
								<p lang="bn" dir="ltr">
									কাজ শেষ হয়েছে। দেখে জানাবেন কিছু বদলাতে হবে কি না।
								</p>
							</div>
							<div>
								<strong lang="ar">العربية</strong>
								<p lang="ar" dir="rtl">
									هلا.. خلصنا الشغل، شيّك عليه وعلّمني إذا فيه شي يحتاج تعديل.
								</p>
							</div>
						</figure>
					</section>
				</Reveal>
				<Reveal>
					<div className="learning-field">
						<section
							id="personalization"
							className="public-section public-wrap public-personalization"
						>
							<div>
								<h2>
									{t("Let your edits guide the next draft", "دع تعديلاتك توجّه المسودة التالية")}
								</h2>
								<p>
									{t(
										"When learning is on, you can submit a correction. Review any suggested preference before it applies to future drafts. Approval updates your writing profile without retraining the AI model.",
										"عند تفعيل التعلّم، يمكنك إرسال تصحيح ومراجعة التفضيل المقترح قبل استخدامه في المسودات القادمة. يعدّل الاعتماد ملف أسلوبك دون إعادة تدريب نموذج الذكاء الاصطناعي.",
									)}
								</p>
							</div>
							<figure className="learning-example">
								<figcaption>{t("Illustrative correction", "تصحيح توضيحي")}</figcaption>
								<div>
									<strong>{t("Original draft", "المسودة الأصلية")}</strong>
									<p lang="en" dir="ltr">
										Please review the report, and let me know your feedback.
									</p>
								</div>
								<div>
									<strong>{t("Your edit", "تعديلك")}</strong>
									<p lang="en" dir="ltr">
										please check the report.. let me know your feedback
									</p>
								</div>
								<ul>
									{[
										t("Lowercase openings", "بدء الجمل بأحرف صغيرة"),
										t("Double dots", "استخدام نقطتين متتاليتين"),
										t("Fewer commas", "فواصل أقل"),
										t("Direct language", "لغة مباشرة"),
									].map((label) => (
										<li key={label}>
											<Check size={15} />
											{label}
										</li>
									))}
								</ul>
							</figure>
						</section>
					</div>
				</Reveal>
				<Reveal>
					<section className="public-section public-wrap public-privacy">
						<div>
							<LockKeyhole size={23} />
							<h2>{t("Your workspace, your choices", "مساحتك وقراراتك")}</h2>
						</div>
						<div>
							<p>
								{t(
									"Your account has a personal workspace. You choose whether to enable learning or save message history. Review, export or delete your personal data from your profile.",
									"يحتوي حسابك على مساحة شخصية. اختر ما إذا كنت تريد تفعيل التعلّم أو حفظ سجل الرسائل. راجع بياناتك أو صدّرها أو احذفها من ملفك.",
								)}
							</p>
							<Link className="public-text-link" to="/$section" params={{ section: "privacy" }}>
								{t("Read the privacy policy", "اقرأ سياسة الخصوصية")}
								<ArrowUpRight size={16} />
							</Link>
						</div>
					</section>
				</Reveal>
				<Reveal>
					<section id="faq" className="public-section public-wrap public-faq">
						<div>
							<CircleHelp size={23} />
							<h2>{t("Questions about WritingLikeMe", "أسئلة عن WritingLikeMe")}</h2>
						</div>
						<div className="faq-items">
							{faq.map(([question, answer]) => (
								<details key={question} name="public-faq">
									<summary>
										{question}
										<Plus size={18} />
									</summary>
									<p>{answer}</p>
								</details>
							))}
						</div>
					</section>
				</Reveal>
				<section className="public-wrap cta-wrap">
					<div className="public-final">
						<h2>{t("Start sounding like yourself.", "اكتب بأسلوبك أنت.")}</h2>
						<p>
							{t(
								"Your words, your personality, your writing style.",
								"كلماتك وشخصيتك وأسلوبك في الكتابة.",
							)}
						</p>
						<Link to={entry} className="public-button">
							{session ? getStarted : t("Get started with Google", "ابدأ باستخدام Google")}
							<ArrowUpRight size={17} />
						</Link>
					</div>
				</section>
			</main>
			<footer className="public-footer">
				<div className="public-wrap public-footer-grid">
					<div>
						<PublicBrand />
						<p>{t("Your message. Your voice.", "رسالتك، بصوتك.")}</p>
					</div>
					<nav aria-label={t("Footer", "روابط التذييل")}>
						<a href="#features">{t("Features", "المزايا")}</a>
						<a href="#how-it-works">{t("How it works", "طريقة الاستخدام")}</a>
						<Link to="/$section" params={{ section: "privacy" }}>
							{t("Privacy Policy", "سياسة الخصوصية")}
						</Link>
						<Link to="/$section" params={{ section: "terms" }}>
							{t("Terms of Service", "شروط الخدمة")}
						</Link>
						<Link to={entry}>{session ? getStarted : t("Sign in", "سجّل الدخول")}</Link>
					</nav>
					<small>© {new Date().getUTCFullYear()} WritingLikeMe</small>
				</div>
			</footer>
		</div>
	);
}
