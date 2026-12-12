# WritingLikeMe public landing page

Branch: feature/lovable-ui-integration. Scope covers WLM-005 entry and onboarding, WLM-012 workspace navigation and public discovery.

## Implemented

- Responsive English and Arabic header, mobile drawer, appearance selection, hero and Google entry actions.
- Illustrative English, Arabic and Bangla comparisons, and a Bangla-to-Saudi-Arabic translation example. The writer also exposes Urdu and Hindi.
- Actual workspace, streaming, Style Studio, Learning Center, history and mobile screenshots with synthetic data. The screenshots come from the existing local Playwright evidence in docs/ui-integration and docs/ui-polish. The public versions are WebP. The favicon and social image are WritingLikeMe artwork.
- Editorial features, a three-step flow, illustrative correction, privacy controls, FAQ accordion, final CTA and footer.
- Server-rendered metadata, canonical URL, social card, JSON-LD, sitemap and robots.txt. Non-public HTML routes have a noindex header.
- The public application shell loads the Firebase observer asynchronously and keeps the protected workspace shell in a separate chunk. It routes returning users to /workspace, new users to /onboarding and signed-out users to /. /login and legacy /sign-in both use the existing Google authentication.

[Desktop screenshot](landing-page/landing-desktop.png) · [Arabic dark mobile screenshot](landing-page/landing-mobile-arabic-dark.png)

## Verification

| Check | Result |
| --- | --- |
| npm run check, scoped to application files | Pass. Generated bindings and routes, formatting, lint and TypeScript. |
| npm run test:unit | Pass, 3 tests. |
| npm run test:integration | Pass, 8 Worker/D1 tests. |
| npm run test:e2e | Pass, 21 tests. The landing suite passed again after the final desktop navigation style adjustment. |
| npm run build | Pass, client and Cloudflare SSR. |
| npm run security:check | Pass, zero vulnerabilities reported by npm. |
| Browser layout | Pass at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Also checked Arabic RTL and dark appearance at 390 px, keyboard drawer focus and FAQ interactions. |
| Google OAuth | The real Firebase popup opened locally. No credentials were submitted. Registration, return to the workspace, reload and logout were exercised in the isolated browser fixture. |

### Lighthouse

Lighthouse 13.8.0 ran on the unauthenticated production build. The compiled Worker ran in local Miniflare and was served with its compiled assets over a loopback test endpoint. These are laboratory results and do not measure the hosted site's field performance.

| Profile | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 100 | 100 | 100 | 100 | 1.2 s | 0 | 0 ms |
| Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0 | 0 ms |

## Files

- Public UI: src/client/public/LandingPage.tsx, PublicHeader.tsx, examples.ts and landing.css.
- Routing and session: src/routes/index.tsx, login.tsx, workspace.tsx and __root.tsx, src/client/App.tsx, src/client/ui/AppShell.tsx, src/client/account/session.ts, AccountStatus.tsx and ProfilePage.tsx, and src/server.ts.
- Public assets: public/favicon.png, public/robots.txt, public/sitemap.xml and public/landing.
- Tests: tests/e2e/landing.spec.ts, account.spec.ts, smoke.spec.ts, workspace.spec.ts and visual-audit.spec.ts.
- Documentation: DESIGN_SYSTEM.md, ARCHITECTURE.md, TESTING.md, ROADMAP.md, CHANGELOG.md, ADR 0014, this report and the screenshot folder.

## Release boundary

The Worker APIs, AI providers, D1 bindings and deployment configuration are the existing application services. This landing change adds no migration. A deployment of the combined branch still needs the earlier history migration 0006 before the Worker is updated. Live external-account registration, real provider verification and production Core Web Vitals remain release checks. The branch was not deployed or pushed.
