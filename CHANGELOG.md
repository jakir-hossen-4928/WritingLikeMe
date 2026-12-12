# Changelog

## Unreleased

- Enabled the Cloudflare production URL for WritingLikeMe and added it to the Firebase Authentication authorized domains.

- Added a screenshot-led GitHub README, contribution instructions, and the MIT license. Contributors can use their own Firebase project and an isolated local D1 database.

- Keep the sidebar’s Settings and account controls within the sidebar when an account name or email is long.

- Replaced the landing header’s theme dropdown with a sun and moon button.

- Keep the workspace, forms and streaming drafts mounted through Firebase token renewal and temporary session-check failures. End confirmed invalid sessions on the landing page.

- Added platform administration, role and feature controls, provider usage tracking, estimated AI costs and budget enforcement.

- Added the bilingual public landing page, multilingual product demo, application showcase and public search metadata.
- Moved the writer to /workspace and added /login with automatic onboarding and return-to-workspace routing.

- Save and search input alongside generated text in opt-in message history. Older drafts remain readable.

- Refined the workspace, forms, account pages and overlays with shared typography, controls, theme colors and responsive spacing.
- Added keyboard-friendly composer and settings selects, localized administration labels, first-paint appearance and a focused confirmation for history deletion.

- Integrated the Lovable sidebar, mobile drawer, writer, response actions, Google sign-in styling and account screens with the existing Firebase and Cloudflare backend.
- Added saved draft search and reopening, date grouping and System appearance.


All notable changes to the project will be recorded here. Use a versioned release history and human-readable notes. Distinguish changes to specifications from shipped functionality.

## [Unreleased]

### Added

- Opt-in correction learning, a Learning Center, per-language versioned preferences, review and restore actions, and Style Studio visibility of approved learned preferences.

### Changed
- Added confirmed deletion for individual saved drafts and the full message history.
- Keep the response editor and its controls steady as streamed text wraps and overflows.
- Stream text directly into the draft editor so the same field remains in place when editing becomes available.
- Use the native Gemini generation endpoints and show provider-specific key, access, and quota errors.
- Accept Gemini authorization keys and add a visibility toggle and immediate whitespace cleanup to the key field.
- Normalize pasted Gemini keys and show a format error before reauthentication when the input is invalid.
- Made Gemini key setup visible in profiles and declared the Worker encryption secret for local development. Background session checks preserve the current view during temporary outages.
- Enabled automatic saving of completed drafts for users with message history enabled. Added access to older history entries and display of saved writing preferences in Style Studio.
- Live drafts now stream into the workspace, with a stop control and editing after completion.
- Enabled live Workers AI in authenticated local development and added opt-in Google Gemini drafting with an encrypted API key per user.
- Removed the Department field from onboarding and profile editing.
- Raised the writing style preference limit to 3,000 characters and updated draft generation to apply the saved style guide.
- Fixed Firebase account lookup in the Worker runtime by rejecting redirects without using an unsupported fetch mode.
- Replaced the retired Workers AI model with Gemma 4 after live English and Arabic draft checks. Applied the initial D1 migrations and deployed the public Google sign-in build to the production custom domain.
- WLM-012 uses a neutral, full-viewport workspace with a compact sidebar, composer toolbar, and stacked draft panel. English remains the default output language.
- WLM-001 replaces the standalone SPA with TanStack Start on Workers and keeps the typed Cloudflare CLI configuration. Application routes render on the server and unknown API routes retain their JSON 404 response.
- The development brief puts the UI and writing workspace ahead of backend integration. ADR 0008 records the framework decision.

### Added
- WLM-005 adds public Google sign-in, personal D1 workspaces, export and deletion. WLM-015 adds separate platform roles, account suspension, usage limits, and audit events.
- A local preview with responsive navigation, English and Arabic RTL, light and dark themes, and an editable sample draft workflow with comparison, approval and clipboard copy.
- WLM-004 adds the initial D1 migration and integration coverage for repeat apply and selected ownership constraints. WLM-005 adds signed Firebase identity and UID-based account provisioning for `GET /api/v1/me`.
- Phase 0 foundation (WLM-001, WLM-002): React SPA and Worker built from one Vite project with typed `cloudflare.config.ts`, exact-pinned lockfile, source boundaries under `src/client`, `src/worker` and `src/shared`, Vitest unit and Workers-runtime integration suites, Playwright smoke suite, GitHub Actions CI, issue/PR templates and conventional-commit checking.
- ADR 0007 recording the `cf` CLI + Vite+ toolchain decision and the advisory-driven `vite-plus` pin.

### Planned
- Complete live Google sign-in and signed-in draft verification, plus the remaining style profile and learning features.

### Known limitations
- Server-side branch protection is unavailable: GitHub returns HTTP 403 for branch protection and rulesets on private repositories without a paid plan. The four CI checks run on every pull request, but nothing server-side blocks a direct push to `main`.
- `GET /api/v1/health` exposes minimal public health. The hosted OAuth callback and onboarding require a staging walkthrough.
- The `AI` binding is declared in staging and production. Local automated tests use a synthetic provider.

## [0.1.0] — 2026-12-08 (Specification baseline)

### Added
- Product requirements and acceptance criteria for an employee-specific multilingual writing assistant.
- Cloudflare-native architecture using Workers, D1, Workers AI and Access.
- Draft D1 schema, versioned API specification, style profile example and AI style engine design.
- Design system, security/privacy, testing, deployment and prioritized roadmap.
- Coding-agent instructions and architecture decision records.

### Limitations
- Documentation only. No working app, live API, deployed resources, model evaluation or production security audit.
- Reference SQL is a starting point, not a production migration. Cloudflare configuration, pricing, identity policy and model quality require verification during implementation.

## Real-time draft streaming

Expanded real-time drafts with a generation cursor, cancellation that preserves incomplete text, retry, and streaming translation, tone and improvement actions.
