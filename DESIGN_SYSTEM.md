# Design System — WritingLikeMe

Version 0.1.0 | Proposed; visual tokens are starting choices, not approved branding.

## 1. Product personality
A quiet, professional writing workspace. Focus on the message, not AI decoration. Default output is plain text, not Markdown, and the user can edit every character. Avoid fake typing effects, distracting gradients and claims such as "100% human". Explain profile confidence and any limitations with concise language.

## 2. Design tokens
Use semantic CSS custom properties and test all combinations. Light mode first; dark mode after equivalent accessibility checks.

| Token | Light | Dark (proposed) | Usage |
|---|---|---|---|
| background | #F7F8FA | #101318 | App canvas |
| surface | #FFFFFF | #191E26 | Panels and inputs |
| text | #172033 | #F3F4F6 | Main text |
| text-muted | #526079 | #AAB4C5 | Secondary labels |
| primary | #2855C5 | #8FAAFF | Primary actions (verify foreground contrast) |
| border | #D0D7E2 | #3B4555 | Decorative dividers; stronger contrast for interactive boundaries |
| success | #176641 | #72D5A0 | Confirmation, always text/icon too |
| warning | #925C13 | #F8C778 | Review required |
| danger | #B42318 | #FDA29B | Error or destructive action |

Typography: system sans-serif Latin; Arabic uses a locally bundled licensed Noto Sans Arabic or appropriate system fallback. Body 16px / 1.5, compact labels 14px, page title 24–28px; avoid loading third-party fonts that leak usage. Spacing scale 4/8/12/16/24/32/48px; radius 8px controls and 12px cards; restrained shadows. Minimum 44px comfortable touch target; WCAG 2.2 AA target and tested focus visibility. Design tokens do not guarantee contrast until combinations are tested.

## 3. Routes and navigation

| Route | Screen |
|---|---|
| `/` or `/write` | Main message workspace |
| `/onboarding` | Consent and profile setup |
| `/samples` | Own redacted examples |
| `/profiles` | Personal language/mode profiles and versions |
| `/history` | Opted-in saved messages only |
| `/feedback` | Proposed learning changes |
| `/settings/privacy` | Retention notice, export, deletion |
| `/admin` | Membership and aggregate usage, no private messages |

Use a desktop left navigation rail and mobile bottom navigation or accessible menu. No admin links for members, but server authorization is mandatory. Org switcher visible only if multiple authorized memberships. Show language/mode separately from interface locale.

## 4. Main workspace wireframe

```text
+------------------------------------------------------------+
| WritingLikeMe       Organization              Account     |
+------------------------------------------------------------+
| Write | Profiles | Samples | History | Settings            |
+------------------------------------------------------------+
| What do you want to say?                                  |
| [ editable multiline context                            ]  |
| Language [Arabic]  Mode [WhatsApp]  Dialect [Saudi]        |
| Style [My style]  Profile: Arabic / WhatsApp · approved    |
| [ ] Save to history (30 days)             [Generate]       |
+------------------------------------------------------------+
| Your draft                   Ready for review / warnings   |
| [ editable plain-text message, with correct RTL          ]  |
| [Copy]  [Regenerate]  [Save]  [Suggest learning from edit]   |
+------------------------------------------------------------+
| Review meaning before sending. Nothing is sent automatically.|
+------------------------------------------------------------+
```

Desktop: 2-column input/output when >= 1024px; below that stack vertically. Keep generate accessible and show progress without fake percentages. Cancel clears local wait but explain that inference may already have been billed. Avoid automatic clipboard reads; copy is a deliberate action. Use an aria-live polite success message.

## 5. Onboarding, profiles and feedback
- Consent page: clear explanation of why samples are used, approved provider, retention and deletion; never pre-check consent.
- Sample input: target language/mode, example text, redaction reminder, explicit ownership/permission checkbox. Show count and remaining budget. No full-chat import in MVP.
- Style profile: summary of inferred and manual preferences, evidence count and uncertainty; editable hard/soft/unknown choices. Before/after sample is illustrative; don't present mock data as learned output. Activate requires explicit confirmation. Compare revisions and show invalidated state after sample withdrawal.
- Feedback: show a text diff (only in current user's session), proposed rule changes, explanation and accept/reject controls. Separate consent for using edited text as a sample. Context-specific correction is not automatically a permanent rule.
- History: empty state explains default-off; display expiry date and delete control. Export/delete requires clear confirmation. Admin pages show counts and member state only.

## 6. Arabic and multilingual details
Use `lang` and `dir` on relevant message regions; `dir=auto` for free-form input, explicit RTL for Arabic output, CSS logical properties (`padding-inline`, `text-align:start`). Preserve original punctuation, line endings, Arabic comma, mixed Latin product identifiers and emoji. Render plain text using safe React text nodes; no unsafe HTML or Markdown interpretation. Test screen-reader reading order, mixed-direction URLs/numbers, copy/paste fidelity and cursor navigation. Do not apply CSS uppercase transforms to output. UI locale translations are separate from AI output language.

## 7. Required states and components
Buttons (primary/secondary/destructive/loading), accessible select/radio/checkbox, textarea, badge for actual state, validation summary, toast, confirmation dialog, skeleton/empty/error, no profile, profile invalidated, no connection, rate limit, model unavailable, duplicate in progress, saved/not saved. Label disabled controls and recovery action. Do not copy blocked output; highlight semantic/style warnings without altering text silently. Announce errors in text, not color alone.

## 8. Accessibility and QA
Use semantic headings and landmarks, form labels, focus traps/return in dialogs, error summaries and keyboard navigation; 200% zoom without clipping, responsive 320px width, reduced motion, adequate contrast and accessible touch targets. Test English and Arabic on desktop and mobile. Maintain component stories or fixture screens if useful, and visual regressions for both directions. See [TESTING.md](TESTING.md).
