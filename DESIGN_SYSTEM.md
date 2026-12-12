# Design System — WritingLikeMe

The workspace uses the owner’s neutral reference for its palette and editor layout.

## 1. Product personality
A quiet, professional writing workspace. Focus on the message, not AI decoration. Default output is plain text, not Markdown, and the user can edit every character. Avoid fake typing effects, distracting gradients and claims such as "100% human". Explain profile confidence and any limitations with concise language.

## 2. Design tokens
Use semantic CSS custom properties and test all combinations. Light mode first; dark mode after equivalent accessibility checks.

| Token | Light | Dark (proposed) | Usage |
|---|---|---|---|
| background | #F6F7F8 | #18191B | App canvas |
| surface | #FFFFFF | #222326 | Panels and editors |
| sidebar | #EDEFF1 | #202124 | Navigation |
| text | #191A1C | #F3F3F4 | Main text |
| text-muted | #52555C | #BABCC2 | Secondary labels |
| primary | #242527 | #EDEDEE | Primary actions |
| border | #D0D3D8 | #404248 | Dividers and panel edges |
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
+------------------+-----------------------------------------+
| WritingLikeMe    | Writing Workspace               Account |
| + New message    +-----------------------------------------+
| Workspace        |         What do you want to say?        |
| Style Studio     | [ Context                             ] |
| History          | [ English ] [ Sample style ] [ Type ]  |
| Learning         |                         [ Generate ]   |
| Settings         |                                         |
|                  | [ Your message                        ] |
|                  | [ Copy / Rewrite / Length   Approve   ] |
+------------------+-----------------------------------------+
```

The shell fills the viewport edge to edge. On desktop, a compact left sidebar sits beside the workspace header and editors. The context editor and draft use the available workspace width and stack at every viewport size. Put the output language, sample style, message type, and Generate control below the context editor. New drafts default to English. On mobile, move the sidebar into a menu and let the form controls wrap. Keep the action labels visible and announce copy feedback with a polite live region.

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

## Lovable workspace

The shell uses a 260 px desktop sidebar, a 72 px collapsed rail and a sliding modal drawer below 768 px. The header and sidebar stay in place while the page scrolls independently. The writing column is capped at 820 px. After generation starts, the composer stays at the lower edge of the scrolling workspace. The response editor keeps a fixed height during streaming and scrolls its own text.

The interface uses the Lovable neutral tokens in src/client/styles.css, the original light and dark palette, and the source's composer chips, response actions and starter cards. Theme settings follow Light, Dark or System and the interface can switch between English and Arabic. Existing browser overrides keep their storage keys. Logical spacing, Arabic/Urdu text direction, dialog focus management and reduced motion apply throughout the workspace.

The public landing header uses a sun or moon button to switch to the opposite theme. Choosing the system’s current theme returns the page to following the system preference. The icon button has a localized accessible label that names the theme it will switch to.

The account screens use the same tokens, headings and controls. They render existing account fields and learning status from the authenticated API. The workspace sample remains an explicitly labeled example.

## Shared interface tokens

The existing Lovable presentation uses neutral surfaces, a restrained green action/focus tint and semantic danger colors. The theme palette and interface scale live in src/client/styles.css. Tailwind utilities consume the same colors and radii.

| Role | Scale |
| --- | --- |
| Welcome | 28–32 px, weight 600, balanced wrapping |
| Page titles | 24 px, weight 600 |
| Section and dialog titles | 18 px, weight 600 |
| Drafts and text fields | 16 px, regular. The draft editor uses 1.7 line height and a 72-character maximum measure. |
| Body | 15 px, regular |
| Navigation, buttons, options and form labels | 14 px, weight 500 for controls and labels |
| Helper text and compact metadata | 13 px |
| Grid | 4, 8, 12, 16, 24, 32 and 48 px |
| Controls | 40 px desktop. Touch controls and ordinary form fields use 44 px on mobile. |
| Corners | 6 px for small indicators, 9 px for controls, 14 px for panels and 18 px for overlays |
| Motion | 140, 200 and 240 ms for interaction, transition and drawer movement, with reduced-motion overrides |

Local font stacks include Arabic, Bangla, Urdu and Hindi fallbacks. They avoid web-font swaps. The first-paint script reads only appearance and interface-language preferences. The saved draft keeps its own language, direction and whitespace.

Composer and settings lists use the shared Radix select with checked, highlighted and disabled states. Large or native form contexts retain browser type-ahead and use the same field height, border, padding and focus ring. The popover and list position within the viewport. Portal layers are named for drawers, dialogs, menus, select lists and notices. Deletion confirmation uses the shared modal. Native mobile keyboard behavior depends on the browser. The layout requests content resizing using the [viewport meta element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport).

Administrative roles and actions use presentation labels. Counts and dates use the active locale. Status badges carry text, and draft lists group entries by date.

## Public landing page

The public site extends WritingLikeMe's green accents with an evergreen hero and a pale comparison panel. The large sans-serif headline and italic accent carry the opening. Arabic keeps its native script treatment and logical layout. The English, Arabic and Bangla comparisons use illustrative copy. The showcase uses optimized captures from the running application with synthetic data, and loads one screen at a time.

The public header uses a collapsible mobile drawer and the same saved appearance and interface settings as the workspace. The footer, privacy link and sign-in actions have visible labels. Page motion is limited to reveals and state changes and is disabled when reduced motion is requested.

## Platform console

The console has independent navigation, UTC date controls, compact metrics, textual chart values, table overflow containment and explicit confirmation for privileged changes. It uses existing theme tokens.
