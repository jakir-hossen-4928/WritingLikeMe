# WritingLikeMe Lovable UI integration

**Requirements** WLM-012 writer, WLM-013 saved history and WLM-014 personalized learning.

**Source** Lovable main commit [f520fba2ca8844255d444dab0127f584f5afc444](https://github.com/jakir-hossen-4928/writing-like-me/commit/f520fba2ca8844255d444dab0127f584f5afc444).

**Target** feature/lovable-ui-integration, based on 8cb677de1cbb559b6ddad7f5ef4dc226cd4ad22d. The baseline is retained as rollback/lovable-ui-integration-base.

## Integration

| Area | Presentation and integration |
| --- | --- |
| Application shell | Adapted App, AppShell, Preferences, Modal and GoogleSignInButton. The shell owns drawer, collapse and account menus. App still gates route content on the existing account and onboarding state. |
| Writing workspace | Adapted MessageComposer, MessageResponse, starter cards and response controls. The local workspace still validates inputs and owns request lifetime, provider selection, preview consumption and final editing. |
| Learning Center and Style Studio | Applied the Lovable tokens, page heading and consent panel to the working pages. Correction comparison, decisions and version restoration are from the authenticated learning API. |
| Profile and administration | Restyled the existing forms, with their original actions, consent controls and capability checks. |
| History | Adapted SearchDialog, recent drafts, grouped history and saved-draft detail. Existing deletion and retention controls remain functional. |
| Styles and dependencies | Replaced the old workspace shell, editor and styles. Removed the unused textarea wrapper. Added pinned Radix dialog 1.1.15, dropdown menu 2.1.16 and popover 1.1.15. The existing npm lockfile and Vite/Cloudflare configuration remain in use. |

The Lovable disabled session, catch-all 503, preview screens, fixture, migration references and unused component library were inspected and excluded. The source reference needed a one-token JSX repair in the temporary clone to render its workspace for screenshots.

## Source and toolchain comparison

The reference uses Bun, TanStack Start 1.168.61, Router 1.170.42 and the Lovable Vite preset. Its Vitest tests exercise preview interactions. The integration target uses npm, Start 1.170.1, Router 1.171.0, Vite+ with the Cloudflare plugin, Workers-runtime Vitest tests and Playwright. The local TanStack build regenerates its own route tree. The reference API routes and alternate server entry are absent from the integrated application.

## Files

- Application and routes: src/client/App.tsx, src/client/styles.css and src/routes/$section.tsx.
- Shell: src/client/ui/AppShell.tsx, Preferences.tsx, SearchDialog.tsx, Modal.tsx and GoogleSignInButton.tsx.
- Writer: src/client/writer/WritingWorkspace.tsx, MessageComposer.tsx and MessageResponse.tsx. Removed src/client/components/textarea.tsx.
- Account: src/client/account/AccountStatus.tsx, StyleStudioPage.tsx, LearningCenter.tsx, HistoryPage.tsx, ProfilePage.tsx, AdminPage.tsx and PlatformPage.tsx.
- Tooling and tests: package.json, package-lock.json, tests/e2e/account.spec.ts and tests/e2e/workspace.spec.ts.
- Documentation: DESIGN_SYSTEM.md, ARCHITECTURE.md, TESTING.md, ROADMAP.md, CHANGELOG.md, this report, the ADR and its index. Screenshots are under docs/ui-integration.

## API mapping

| UI | Existing integration |
| --- | --- |
| Google sign-in, registration and logout | Firebase popup, token observer and browser persistence. GET /api/v1/me verifies the ID token and provisions/synchronizes the personal D1 workspace. |
| Profile, onboarding and approved initial sample | PUT /api/v1/me/profile. The existing optional onboarding sample remains consented. |
| Composer and response actions | POST /api/v1/generate. Workers AI and configured Gemini use the existing adapters. NDJSON previews remain separate from the validated final message. |
| Learning consent and decisions, correction history and versions | GET/POST /api/v1/me/learning and GET /api/v1/me/learning?view=profiles. The Worker applies eligible accepted preferences to later drafts. |
| Recent messages, history, search and deletion | GET/DELETE /api/v1/me/history. Search filters owner-scoped pages in browser memory. Disabling automatic history prevents new saves and hides sidebar recents. Existing drafts remain accessible for review or deletion. |
| Gemini key, export and account deletion | Existing /api/v1/me/gemini-key, /api/v1/me/export and DELETE /api/v1/me handlers. |
| Organization/platform administration | Existing /api/v1/orgs/.../admin/... and /api/v1/platform/admin endpoints. |

No production database migration, resource mutation, push or deployment was performed.

## Screenshot evidence

| View | Baseline | Integrated | Lovable reference |
| --- | --- | --- | --- |
| Desktop | [Previous workspace](ui-integration/before-desktop-workspace.png) | [Workspace at 1440 px](ui-integration/after-1440.png) | [Reference at 1440 px](ui-integration/reference-1440.png) |
| Mobile | [Previous Arabic dark workspace](ui-integration/before-mobile-arabic-dark.png) | [Workspace at 390 px](ui-integration/after-390.png), [Arabic dark at 320 px](ui-integration/mobile-arabic-dark.png) | [Reference at 390 px](ui-integration/reference-390.png) |

The baseline and integrated signed-in browser screenshots use synthetic test fixtures. The reference screenshots show the Lovable development preview.

## Verification results

| Command or check | Result |
| --- | --- |
| npm run check with application paths | Pass. Regenerated binding types and route tree, then checked formatting, lint and TypeScript. |
| npm run test:unit | Pass, 3 tests. |
| npm run test:integration | Pass, 8 local Worker/D1 tests. |
| npm run test:e2e -- --workers=1 | Pass, 16 Playwright tests against the local Worker. |
| npm run build | Pass, including the Worker SSR bundle. The 565 kB minified application entry exceeds the build's 500 kB warning threshold. |
| npm run security:check | Pass, npm reported zero vulnerabilities. |
| git diff --check | Pass. |
| Responsive layout | Pass at 320, 375, 390, 430, 768, 1024, 1440 and 1920 px in Chromium. Verified no horizontal workspace overflow, sidebar collapse, modal drawer focus return and system theme. The sample workspace passed the automated axe checks on desktop and Arabic dark mobile. |
| Live accounts and providers | Firebase popup opening observed. Credential completion, live hosted D1 provisioning, live provider streams and physical mobile keyboard behavior remain unverified. |

The stream fixture verified incremental chunks, stable editor geometry, final editability, Stop preserving the incomplete response, and return to the previously completed response. See the [desktop stream](ui-integration/streaming-desktop.png), [mobile stream](ui-integration/streaming-mobile.png) and [completed test draft](ui-integration/desktop-workspace.png).

## Verification environment

The application ran in the local Worker with CI=true so the automated browser tests used synthetic accounts and provider streams. A separate browser smoke run opened the real Firebase OAuth handler from localhost and stopped before credential entry. The untracked writing-like-me-main export appeared in the project during work and was preserved. Formatting and linting target the application files, and Tailwind scans the application source directories.

## Limits and verification boundaries

- The existing data model has one language-scoped active preference profile and standalone saved drafts. Manual profile selection, saved draft renaming and post-onboarding sample CRUD are outside the current API. Style Studio and the output-language selector surface the existing active profile behavior.
- Live Google credential completion, a hosted D1 account, real Workers AI and Gemini calls, and a physical mobile keyboard require an approved test account and test environment. Browser viewport tests cover layout, but cannot establish native keyboard and safe-area behavior.
- The production bundle still emits a large JavaScript chunk warning.

## Rollback

The integration branch and baseline ref allow a clean comparison without touching local edits. To inspect or run the baseline, create a separate checkout with git worktree add --detach ../WritingLikeMe-baseline rollback/lovable-ui-integration-base. Install dependencies from that checkout's lockfile and use its local development workflow. Production needs no rollback because the integration was never deployed.
