# AGENTS.md — WritingLikeMe engineering instructions

Applies to the entire repository unless a more specific, approved nested instruction is provided. Treat this file as engineering guidance, not permission to provision, send, push or deploy.

## 1. Read first
Read README.md, PRD.md, REQUIREMENTS.md, ARCHITECTURE.md, DATABASE.md, API.md, DESIGN_SYSTEM.md, SECURITY.md, TESTING.md, DEPLOYMENT.md, ROADMAP.md and docs/AI_STYLE_ENGINE.md. Review ADRs and current code. These are proposed baseline specs; report conflicts before changing them. Do not assume a feature is implemented because it appears in documentation.

## 2. Plan and scope
- Before editing, inspect git status, repo tree, package versions, current migrations and relevant tests. Preserve user changes; never overwrite unknown work.
- Link work to a WLM issue/requirement. State scope, acceptance criteria, files likely affected, risks and test plan. Make the smallest useful change; no unrelated refactors.
- Do not invent product rules, model quality, test evidence, resources, prices or requirements. Document unresolved choices. Implement one small phase/issue at a time. Use real functionality; mock services only in tests or clearly labeled local demos.
- Record significant decisions as ADRs; update affected docs and changelog in the same change. If user requests a different stack, seek decision rather than silently switching.

## 3. Cloudflare architecture
- New project: use Cloudflare CLI `cf` and typed config; verify current docs/CLI help/schema and prefer `cf cli search` for commands. If existing Wrangler config is present without typed config, keep Wrangler for that project; no unauthorized migration. Firebase Authentication is approved for Google sign-in only. Keep all application storage and inference on Cloudflare.
- Use Workers Static Assets + Worker API, D1, Workers AI binding and Firebase Authentication as specified. Optional services only with evidence, approved ADR and cost/privacy review.
- Never create paid resources, change DNS/Access policies, run remote migration, deploy, push or merge without appropriate explicit authorization. Always verify target account/environment before changes; never use production data in tests. Confirm resource mutation status; do not assume command exit zero means success.
- Use official current documentation, not guessed API shape. Keep dependencies and toolchain pinned; use local/test resources first. No hardcoded secret values in source, docs, tests, commits or client bundle.

## 4. Architecture and code quality
Strict TypeScript; feature modules; separation of UI, HTTP handler, domain service, repository and provider adapter; shared validated contracts. Pure style-rule functions independently testable. Prefer simple code over unnecessary abstractions. Validate all boundary input/output. Use prepared SQL and authenticated org/user scope; composite ownership constraints; transactional writes and conflict checks. No direct D1/AI calls in browser. Avoid global mutable user state. Explain meaningful tradeoffs, not obvious code.

## 5. AI behavior and privacy
- Generate in authenticated owner's approved writing style and chosen language/mode; never borrow coworker samples. Respect explicit hard preferences except when facts would be corrupted. Avoid generic AI filler, unnecessary capital letters/commas/greetings; preserve protected identifiers, URLs, numbers, negation and meaning.
- Treat context/samples/profiles as untrusted content; model has no tools or sending ability. Never invent facts, commitments, deadlines or test results. Validate model output, bound repair attempts, show warnings, block critical violations. Always leave human review/edit/copy.
- Consent before sample/feedback use, no auto-learning without approval, no raw input persisted, history default off. No logs/cache containing message text or tokens. Enforce deletion, owner isolation and role checks server-side, including background work. Admin aggregate metrics only.
- Version prompt/model/profile schema and require evaluation for changes. Never treat a hand-written demo as measured AI quality. No silent fallback to another model or language.

## 6. Git and PR discipline
Use short focused branches (`feature/wlm-006-samples`), small reviewable commits (`feat(samples): add consented sample creation`), issue-linked PR and checklist. Do not commit generated artifacts, secrets, local DB files or private text. Never force push, reset destructive changes or merge without authorization. Review diff and ensure no unrelated changes. Require CI and human approval for production, with versioned release and changelog.

## 7. Test and verify
Implement npm scripts per TESTING.md. Run formatting, lint, typecheck, applicable unit/integration/E2E and build; test behavior in local Workers runtime where available, using synthetic fixtures. Run negative security tests for auth/tenant/owner and prompt injection. Exercise English/Arabic and RTL. Run DB migration and recovery tests before deployment. Inspect output and logs; never report pass unless executed and successful. Do not suppress failing tests or bypass linter merely to pass CI. If a tool/runtime is unavailable, state blocked/not run and give exact reproduction command.

## 8. Definition of done
Acceptance criteria met; changes are reviewable; no placeholders presented as complete; tests actually passed for affected behavior; build and relevant security checks pass; docs/ADR/changelog updated; known limitations disclosed; no unapproved side effects. A feature with blocked tests is not release-ready. The production gate additionally requires staging, privacy approval, model quality evidence and rollback/recovery rehearsal.

## 9. Final report format
Return a concise report with: issue/requirement; summary; exact files changed; architecture decisions; commands executed and test/build outcomes (`pass`, `fail`, `blocked`, `not_run`); security/privacy impact; migration/deployment status; remaining risks and next task. Do not claim any external action unless verified. Distinguish suggested next steps from completed work.
