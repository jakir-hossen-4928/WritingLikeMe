# Product Requirements Document — WritingLikeMe

Version: 0.1.0 | Owner: Product owner (TBD) | Status: proposed

## 1. Problem
Employees draft messages to clients in English, Arabic and other languages. Generic AI often adds commas, capitals, formal greetings, long sentences, emojis or overly polished language that are not typical of the sender. Manually correcting every output wastes time and creates inconsistent communication.

## 2. Product vision
WritingLikeMe converts an employee's context into a message that preserves their intended meaning and their own recognizable writing preferences. It does not impersonate other employees or send messages without a human. The user always reviews, edits and copies the final text.

## 3. Users and jobs
- Employee: provide their own approved examples; define language and communication mode; generate, edit, copy, optionally save or share feedback; delete their own content.
- Organization administrator: onboard/offboard members, manage policy and aggregate usage without reading private prompts, samples or drafts through the application.
- Platform operator: manage Cloudflare deployments, service health, access policies and recovery; privileged infrastructure access is exceptional and audited.

Primary job: "I want to tell the client what needs to be updated. Write this in Arabic using my usual WhatsApp style."

## 4. Core experience
1. Sign in through Cloudflare Access, then pass the organization membership check.
2. Choose a target language and mode (WhatsApp, email, general); review the consent notice.
3. Enter or paste personally authored, redacted message examples. A profile is suggested from approved samples and must be reviewed before activation.
4. Enter context in any supported input language, select target language and communication mode, generate a draft.
5. View only the message and relevant warnings. Copy or edit it. Saving to history is explicit and optional.
6. Optionally submit an original/edited pair to suggest preferences. Review a proposed profile revision or explicitly add an edited message as a new approved sample.

## 5. MVP scope
- Invite/allowlist-only employee authentication, organization isolation and basic member administration.
- Arabic and English output, Arabic RTL; Bangla/English/Arabic context accepted. Additional output languages require quality evaluation. Arabic dialect selectable (Saudi conversational or Modern Standard Arabic).
- Separate profiles per language and mode, with a `general` fallback for the same language. Without enough samples, clearly label a basic rule-based profile; never pretend the system learned a style.
- Manual style rules plus approved few-shot examples; profile versioning and explicit approval.
- Text-only message generation, translation, rewrite; no auto-send, no email/WhatsApp account integration.
- Human-editable output, opt-in history and feedback, privacy controls.
- Aggregate usage, cost limits, secure operations, automated tests.

## 6. Non-goals
No custom model training or fine-tuning in MVP; no automated conversation scraping, employee surveillance, shared employee writing profiles, generic AI chat, public signup, billing, file attachments or browser extension. No external database or external AI provider by default. No automatic customer messaging. No promises about perfect style matching.

## 7. Proposed success measures
Targets for a consented pilot; baseline and results must be measured in TESTING.md.

| Measure | Pilot target |
|---|---|
| Blind preference for personalized output over generic output | >= 75% of paired ratings |
| Hard style rule adherence in eligible unprotected text | >= 99% on held-out fixture set |
| Preservation of critical facts (numbers, dates, URLs, names, negation) | 100% on critical evaluation cases |
| Meaning preservation | >= 95% human pass rate; no critical distortion |
| Median editing time compared with generic baseline | >= 30% reduction |
| Tenant isolation | Zero cross-tenant or cross-owner access in security tests |
| API generation reliability | >= 95% successful eligible requests in pilot, excluding documented provider outages |
| Latency | Proposed p95 <= 15 seconds for bounded messages, measured end to end |

## 8. Example
Context: Ask the client to check the report and tell us which pages contain errors and what changes are needed.

Generic AI: "Please review the report carefully, and provide us with detailed feedback regarding the necessary amendments."

Personalized English sample output (illustrative): `please check the report and tell us which pages have issues and what we need to update`

Personalized Saudi Arabic sample output (illustrative): `راجعوا التقرير وقولوا لنا وين المشاكل وايش التعديلات المطلوبة بالتفصيل`

These are examples, not verified inference results. Style rules must not alter client names, technical identifiers, dates, amounts or the intended meaning.

## 9. Risks and approvals
Sparse samples may create a poor style profile; multilingual quality may vary; malicious sample text may inject instructions; message storage can expose confidential information; inference costs can grow. Use minimized, consented samples, deterministic checks, evaluation and quotas. The owner must approve privacy terms, model suitability and pilot thresholds before onboarding real users.

See [REQUIREMENTS.md](REQUIREMENTS.md), [SECURITY.md](SECURITY.md), and [ROADMAP.md](ROADMAP.md).
