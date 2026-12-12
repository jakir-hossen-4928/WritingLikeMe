# WritingLikeMe UI polish report

The WLM-012 workspace and navigation, WLM-013 history and WLM-014 learning surfaces now share a visual system with account onboarding, profile, provider settings, administration and public pages. This is a presentation change on feature/lovable-ui-integration.

## Audit findings and fixes

| Finding | Refinement |
| --- | --- |
| Small labels, uneven headings and mismatched control sizes | Shared typography scale, page-heading treatment, form field sizing, padding, control corners and icon sizing. System fonts support the five output scripts without web-font loading shifts. |
| Weak field borders and sidebar contrast | Semantic input border, action, focus, surface and muted-text tokens for both themes. Visible error and focus treatment on the composer. |
| Native composer lists felt disconnected from other overlays | Shared Radix Select for language, mode, communication type, Saudi/MSA dialect, provider and appearance. Added checked states, keyboard type-ahead, focus return and collision-aware sizing. Profile and administrative forms keep native form controls and their own accessible labels. |
| Workspace was busy above the editor | Removed the decorative welcome eyebrow. Kept the starter actions, growing composer and smaller secondary controls. Response text uses a consistent reading measure and preserves original whitespace. |
| Recent drafts were a flat list, and deletion ran through inline controls | Grouped recent drafts by date with truncation. Confirmations use a modal with Cancel and a destructive action. |
| Administration and learning information was hard to scan | Added grouped counts, localized roles and action captions, semantic status badges and locale-aware dates. Added clear Style Studio loading, empty and failure states. |
| Theme appeared after client startup; 404 used bare typography | Applied saved theme and language before hydration and gave the 404 the same reading width and recovery button as the rest of the interface. |
| Short mobile viewports crowd the composer | Added safe-area-aware viewport metadata, compact control layout and collision bounds. Physical software keyboard behavior remains unverified. |

## Screen comparisons

Screenshots use isolated Playwright accounts, synthetic data and a local Worker. The desktop captures use a 1440 px light viewport. The mobile captures use a 390 px dark viewport. The two sign-in captures use different session states. The before version was captured with a signed-in fixture on the sign-in route, and the after capture shows the signed-out Google sign-in screen.

| Screen | Desktop | Mobile |
| --- | --- | --- |
| Writing workspace | [Before](ui-polish/before/workspace-light-1440.png) · [After](ui-polish/after/workspace-light-1440.png) | [Before](ui-polish/before/workspace-dark-390.png) · [After](ui-polish/after/workspace-dark-390.png) |
| Style Studio | [Before](ui-polish/before/style-studio-light-1440.png) · [After](ui-polish/after/style-studio-light-1440.png) | [Before](ui-polish/before/style-studio-dark-390.png) · [After](ui-polish/after/style-studio-dark-390.png) |
| Learning Center | [Before](ui-polish/before/learning-light-1440.png) · [After](ui-polish/after/learning-light-1440.png) | [Before](ui-polish/before/learning-dark-390.png) · [After](ui-polish/after/learning-dark-390.png) |
| Message History | [Before](ui-polish/before/history-light-1440.png) · [After](ui-polish/after/history-light-1440.png) | [Before](ui-polish/before/history-dark-390.png) · [After](ui-polish/after/history-dark-390.png) |
| Settings | [Before](ui-polish/before/settings-light-1440.png) · [After](ui-polish/after/settings-light-1440.png) | [Before](ui-polish/before/settings-dark-390.png) · [After](ui-polish/after/settings-dark-390.png) |
| My Profile and provider | [Before](ui-polish/before/profile-and-provider-light-1440.png) · [After](ui-polish/after/profile-and-provider-light-1440.png) | [Before](ui-polish/before/profile-and-provider-dark-390.png) · [After](ui-polish/after/profile-and-provider-dark-390.png) |
| Team management | [Before](ui-polish/before/teams-light-1440.png) · [After](ui-polish/after/teams-light-1440.png) | [Before](ui-polish/before/teams-dark-390.png) · [After](ui-polish/after/teams-dark-390.png) |
| Platform administration | [Before](ui-polish/before/administration-light-1440.png) · [After](ui-polish/after/administration-light-1440.png) | [Before](ui-polish/before/administration-dark-390.png) · [After](ui-polish/after/administration-dark-390.png) |
| Onboarding | [Before](ui-polish/before/onboarding-light-1440.png) · [After](ui-polish/after/onboarding-light-1440.png) | [Before](ui-polish/before/onboarding-dark-390.png) · [After](ui-polish/after/onboarding-dark-390.png) |
| Google sign-in | [Before](ui-polish/before/sign-in-light-1440.png) · [After](ui-polish/after/sign-in-light-1440.png) | [Before](ui-polish/before/sign-in-dark-390.png) · [After](ui-polish/after/sign-in-dark-390.png) |
| Privacy policy | [Before](ui-polish/before/privacy-light-1440.png) · [After](ui-polish/after/privacy-light-1440.png) | [Before](ui-polish/before/privacy-dark-390.png) · [After](ui-polish/after/privacy-dark-390.png) |
| Terms of service | [Before](ui-polish/before/terms-light-1440.png) · [After](ui-polish/after/terms-light-1440.png) | [Before](ui-polish/before/terms-dark-390.png) · [After](ui-polish/after/terms-dark-390.png) |
| Expired session | [Before](ui-polish/before/expired-light-1440.png) · [After](ui-polish/after/expired-light-1440.png) | [Before](ui-polish/before/expired-dark-390.png) · [After](ui-polish/after/expired-dark-390.png) |
| Restricted account | [Before](ui-polish/before/restricted-light-1440.png) · [After](ui-polish/after/restricted-light-1440.png) | [Before](ui-polish/before/restricted-dark-390.png) · [After](ui-polish/after/restricted-dark-390.png) |
| Sign-in unavailable | [Before](ui-polish/before/unavailable-light-1440.png) · [After](ui-polish/after/unavailable-light-1440.png) | [Before](ui-polish/before/unavailable-dark-390.png) · [After](ui-polish/after/unavailable-dark-390.png) |
| 404 | [Before](ui-polish/before/not-found-light-1440.png) · [After](ui-polish/after/not-found-light-1440.png) | [Before](ui-polish/before/not-found-dark-390.png) · [After](ui-polish/after/not-found-dark-390.png) |

The provider panel is below the profile form. Additional screenshots show [the desktop API key control](ui-polish/after/api-key-light-1440.png) and [the mobile API key control](ui-polish/after/api-key-dark-390.png) in their default masked state.

## Files changed in this polish pass

- Shared interface and shell: src/client/styles.css, src/client/ui/SelectField.tsx, Modal.tsx, AppShell.tsx and Preferences.tsx.
- Workspace: src/client/writer/MessageComposer.tsx and WritingWorkspace.tsx.
- Account pages: src/client/account/AdminPage.tsx, PlatformPage.tsx, HistoryPage.tsx, LearningCenter.tsx and StyleStudioPage.tsx.
- Routes: src/routes/__root.tsx and src/routes/$section.tsx.
- Dependencies: package.json and package-lock.json. Added @radix-ui/react-select 2.2.6.
- Tests: tests/e2e/visual-audit.spec.ts, workspace.spec.ts, account.spec.ts and smoke.spec.ts.
- Documentation and evidence: DESIGN_SYSTEM.md, CHANGELOG.md, this report and docs/ui-polish.

## Verification

| Check | Observed result |
| --- | --- |
| npm run check with application paths | Pass. Binding types and route tree regenerated. Formatting, lint and strict TypeScript passed. The unrelated local Lovable export stayed outside the checked paths. |
| npm run test:unit | Pass, 3 tests. |
| npm run test:integration | Pass, 8 local Worker/D1 tests. |
| npm run test:e2e -- --workers=2 | Pass, 18 Chromium tests. Included input and keyboard interactions, Arabic RTL, theme before hydration, permissions, history and fixture-backed streaming cancellation. |
| Responsive and visual audit | 16 representative routes at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px in light and dark mode. No horizontal main-content overflow observed. Stored 32 before and 34 after captures. |
| Automated accessibility | No axe violations in the tested route content at the screenshot sizes using the selected WCAG 2.x A/AA rules. Workspace checks also covered navigation and controls. |
| npm run build | Pass for client and Cloudflare Worker SSR. The 567 kB minified entry still exceeds the build's 500 kB warning threshold. |
| npm run security:check | Pass, npm reported zero vulnerabilities. |
| git diff --check | Pass. |

## Acceptance boundaries

Provider options reflect the currently configured providers. The existing backend has an active writing profile by output language, standalone history drafts and no independent AI model, writing-profile or tone selector contract. The application continues to use its existing history search and tone adjustment action.

Playwright exercises the isolated UI and existing stream fixtures. Live authentication and AI inference, physical mobile keyboards, device safe areas, assistive technology and cross-browser behavior require separate acceptance. Automated axe checks cover the tested states and cannot establish full WCAG conformance.

No production deployment, migration, push or remote configuration change was performed.
