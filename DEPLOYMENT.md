# Deployment and Operations

## 1. Environments

| Environment | Worker and D1 | App origin |
|---|---|---|
| Local | `writinglikeme-dev` in workerd with local D1 | `http://localhost:5173` or the port printed by Vite |
| Staging | `writinglikeme-staging` with separate D1 and Workers AI | Set the approved HTTPS hostname as `APP_ORIGIN` |
| Production | `writinglikeme-prod` with separate D1 and Workers AI | `https://writinglikeme.inventortech.sa` |

The typed `cloudflare.config.ts` maps D1, Workers AI, static assets and Observability. Keep workers.dev and preview URLs disabled. The local runtime uses real Firebase authentication for interactive sign-in and synthetic identity only in automated test fixtures.

Cloudflare MCP created and verified these resources in the account that owns `inventortech.sa` on 2026-12-10.

| Environment | Worker ID | D1 database ID |
|---|---|---|
| Staging | `d420cc71fcac4ba5b84bd3af5b4c2c25` | `c47c49ab-4104-42d1-85a4-b35d3e06ab1d` |
| Production | `3a0b035b41bf4d31978475a860666e84` | `0b96dccb-0982-4e13-8481-4d81b894b143` |

All three initial migrations were applied and verified in both databases on 2026-12-10. The production Worker serves `https://writinglikeme.inventortech.sa` with the production D1 and Workers AI bindings. The staging Worker is undeployed. Public preview URLs remain disabled.

Production version `42f2cdd7-3b9d-46d3-989d-54441ad769b3` includes the Firebase account lookup compatibility fix. The deployed model is `@cf/google/gemma-4-26b-a4b-it`.

## 2. Firebase

Copy `.env.example` to `.env.local` and set the Firebase Web API key from **Firebase Console > Project settings > General > Your apps > SDK setup and configuration**. Configure the same public `VITE_FIREBASE_*` values in the approved build environment. They identify the web app. Cloudflare deployment credentials belong in the CI secret store.

Use the existing Firebase project `writinglikeme-inventortech`. Under **Authentication > Sign-in method**, keep Google enabled as the sole provider. Under **Authentication > Settings > Authorized domains**, retain `localhost` and `writinglikeme.inventortech.sa`. Add a staging hostname only when assigned. Preserve the Firebase-provided auth helper domain.

If a non-organization test account sees a Google audience restriction, open **Google Cloud Console > Google Auth Platform > Audience** for the same project. The user type must be **External**. If publishing status is **Testing**, review the app branding, homepage, privacy policy and terms under **Branding**, then select **Publish app** once these are approved. Complete any verification shown by Google. Use a Google account outside the organization to confirm open signup.

References [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) and [Google OAuth audience](https://developers.google.com/workspace/guides/configure-oauth-consent).

## 3. Cloudflare release

1. Verify the intended account with `cf auth whoami` and inventory its Worker, D1 and custom domains. Confirm names, budget and environment before approved provisioning or remote writes. Use `cf cli search "apply D1 migrations"` and `cf deploy --help` to confirm supported commands.
2. Run `npm ci`, `npm run check`, local unit, integration and browser tests, `npm run security:check` and `npm run build`. The pinned `cf build` defaults to production. For local staging inspection, use `npm exec -- vp build --mode staging` with `CLOUDFLARE_VITE_FORCE_BUILD_OUTPUT=true` and verify the generated Worker name.
3. In approved staging, verify separate D1 and AI bindings and the pinned HTTPS origin. Rehearse migration and recovery, then verify Google signup with an external account, reload/session persistence, logout, suspension, direct API authorization, privacy export/deletion, and generation in English and Arabic using synthetic content.
4. For an approved production release, record the migration state and D1 recovery point, apply compatible reviewed migrations to the named production database, and deploy the Worker with its bindings and assets. Verify the custom domain and run the agreed smoke checks. Record the Worker deployment ID and monitor errors and costs.

### Draft providers

Workers AI is the default. An authenticated local `cf dev` session uses a remote AI binding for live drafts and keeps its D1 database local. Automated CI uses synthetic inference.

To enable personal Gemini keys, apply migration 0004 and set `GEMINI_KEY_ENCRYPTION_SECRET` to a base64-encoded random 32-byte value in the environment's Worker secrets. For local development place it in the gitignored `.dev.vars`. Set a separate value in each hosted environment and keep it stable across releases. Changing it prevents existing keys from being decrypted. Users can then replace their keys in My profile.

Users add or remove their own Gemini API key from My profile. Google Gemini is selectable when a key is saved. When selected, Gemini processes draft context, writing preferences, and relevant approved samples under [Google's terms](https://aistudio.google.com/docs/terms). Review applicable data-use terms before sending confidential text.

## 4. Platform administration

Public signup always creates a User. The platform UI manages active or suspended status and generation limits within the caller's role. An authorized D1 operator provisions platform Admin or Super Admin. After the person signs in, independently verify the Firebase UID and matching internal user ID. In the approved environment, bind both IDs and the reviewed role in a parameterized update of `users.platform_role` with `status='active' AND deleted_at IS NULL`. Record the authorization, actor, target and result in the change record, and verify the role with a fresh session. Organization roles follow the existing team process.

## 5. Operations and recovery

Record the release version, model and prompt version, resource IDs and operator. Monitor Firebase availability, Workers 5xx/429, D1 throughput, quota exhaustion and Workers AI cost. Keep message text, IDs from authentication tokens and credentials out of logs. Use explicit authorization for deployments and remote migrations.

Test fresh and forward migrations locally and rehearse isolation and recovery in staging. Worker rollback restores code. D1 recovery needs separate review and reconciliation of completed account deletions before reopening service. Document measured recovery objectives and use synthetic data for rehearsals.

## Platform release

Apply migration 0007 after 0006 in the approved environment before deploying the new Worker. See docs/ADMIN_GUIDE.md for initial Super Admin provisioning and optional least-privilege analytics. Verify actual provider token reporting and compare estimates against Cloudflare before release.
