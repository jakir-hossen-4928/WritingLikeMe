# Deployment and Operations

## 1. Environments

| Environment | Worker and D1 | App origin |
|---|---|---|
| Local | `writinglikeme-dev` in workerd with local D1 | `http://localhost:5173` or the port printed by Vite |
| Staging | `writinglikeme-staging` with separate D1 and Workers AI | Set the approved HTTPS hostname as `APP_ORIGIN` |
| Production | `writinglikeme-prod` with separate D1 and Workers AI | `https://writinglikeme-prod.almukhtaritech-sa.workers.dev` |

The typed `cloudflare.config.ts` maps D1, Workers AI, static assets and Observability. The production worker uses its `workers.dev` URL. Preview URLs are disabled. The local runtime uses real Firebase authentication for interactive sign-in and synthetic identity only in automated test fixtures.

Cloudflare MCP created and verified these resources in the account that owns `inventortech.sa` on 2026-12-10.

| Environment | Worker ID | D1 database ID |
|---|---|---|
| Staging | `d420cc71fcac4ba5b84bd3af5b4c2c25` | `c47c49ab-4104-42d1-85a4-b35d3e06ab1d` |
| Production | `3a0b035b41bf4d31978475a860666e84` | `0b96dccb-0982-4e13-8481-4d81b894b143` |

The three initial migrations were applied and verified in both databases on 2026-12-10. On 2026-12-12, the production Worker moved from `writinglikeme.inventortech.sa` to `writinglikeme-prod.almukhtaritech-sa.workers.dev` after the old hostname began serving a different site. The production D1 and Workers AI bindings are attached to the active Worker.

Production version `42f2cdd7-3b9d-46d3-989d-54441ad769b3` includes the Firebase account lookup compatibility fix. The deployed model is `@cf/google/gemma-4-26b-a4b-it`.

## 2. Firebase

Copy `.env.example` to `.env.local` and fill in the `VITE_FIREBASE_*` values from **Firebase Console > Project settings > General > Your apps > SDK setup and configuration**. Configure the same public values in the approved build environment. The Worker pins token verification to the configured Firebase project ID. Cloudflare deployment credentials belong in the CI secret store.

Use the existing Firebase project `writinglikeme-inventortech`. Under **Authentication > Sign-in method**, keep Google enabled as the sole provider. Under **Authentication > Settings > Authorized domains**, retain `writinglikeme-prod.almukhtaritech-sa.workers.dev`. Add a staging hostname only when assigned. Preserve the Firebase-provided auth helper domain.

If a non-organization test account sees a Google audience restriction, open **Google Cloud Console > Google Auth Platform > Audience** for the same project. The user type must be **External**. If publishing status is **Testing**, review the app branding, homepage, privacy policy and terms under **Branding**, then select **Publish app** once these are approved. Complete any verification shown by Google. Use a Google account outside the organization to confirm open signup.

References [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) and [Google OAuth audience](https://developers.google.com/workspace/guides/configure-oauth-consent).

### Local sign-in and drafting

1. In a Firebase project you control, register a web app, enable the Google sign-in provider, and authorize `localhost` in Authentication settings. Copy `.env.example` to `.env.local` and fill it with the web app configuration.
2. Set a local D1 UUID in your shell. Reuse the same UUID when you restart the dev server to keep your local accounts and settings. Use a separate D1 database for each Firebase project.

   **PowerShell**

   ```powershell
   $env:WLM_LOCAL_D1_ID = '73c0835e-8d8a-4c8d-b020-9555341776cf'
   npm exec -- cf d1 migrations apply $env:WLM_LOCAL_D1_ID --local
   npm run dev
   ```

   **Bash**

   ```sh
   export WLM_LOCAL_D1_ID=73c0835e-8d8a-4c8d-b020-9555341776cf
   npm exec -- cf d1 migrations apply "$WLM_LOCAL_D1_ID" --local
   npm run dev
   ```

3. Open `http://localhost:5173` and continue with Google. For live drafts, follow [Draft providers](#draft-providers).

The hosted configuration in this repository targets the WritingLikeMe deployment. Before hosting a fork, set your own Worker and D1 resources, origin, domain, and Firebase project. Update the canonical URLs in the app, sitemap, and robots file to your domain.

## 3. Cloudflare release

1. Verify the intended account with `cf auth whoami` and inventory its Worker, D1 and custom domains. Confirm names, budget and environment before approved provisioning or remote writes. Use `cf cli search "apply D1 migrations"` and `cf deploy --help` to confirm supported commands.
2. Run `npm ci`, `npm run check`, local unit, integration and browser tests, `npm run security:check` and `npm run build`. The pinned `cf build` defaults to production. For local staging inspection, use `npm exec -- vp build --mode staging` with `CLOUDFLARE_VITE_FORCE_BUILD_OUTPUT=true` and verify the generated Worker name.
3. In approved staging, verify separate D1 and AI bindings and the pinned HTTPS origin. Rehearse migration and recovery, then verify Google signup with an external account, reload/session persistence, logout, suspension, direct API authorization, privacy export/deletion, and generation in English and Arabic using synthetic content.
4. For an approved production release, record the migration state and D1 recovery point, apply compatible reviewed migrations to the named production database, and deploy the Worker with its bindings and assets. Verify the production URL and run the agreed smoke checks. Record the Worker deployment ID and monitor errors and costs.

### Draft providers

Workers AI is the hosted default. To enable live Workers AI locally, authenticate the Cloudflare CLI to an account you control with Workers AI access. Set `WLM_ENABLE_WORKERS_AI=1` before starting `npm run dev`. Inference uses the remote binding and D1 stays local. Automated tests use synthetic inference.

To enable personal Gemini keys, apply migration 0004 and set `GEMINI_KEY_ENCRYPTION_SECRET` to a base64-encoded random 32-byte value in the environment's Worker secrets. For local development place it in the gitignored `.dev.vars`. Set a separate value in each hosted environment and keep it stable across releases. Changing it prevents existing keys from being decrypted. Users can then replace their keys in My profile.

The local CLI may warn about a missing Gemini encryption secret when running without Gemini.

Users add or remove their own Gemini API key from My profile. Google Gemini is selectable when a key is saved. When selected, Gemini processes draft context, writing preferences, and relevant approved samples under [Google's terms](https://aistudio.google.com/docs/terms). Review applicable data-use terms before sending confidential text.

## 4. Platform administration

Public signup always creates a User. The platform UI manages active or suspended status and generation limits within the caller's role. An authorized D1 operator provisions platform Admin or Super Admin. After the person signs in, independently verify the Firebase UID and matching internal user ID. In the approved environment, bind both IDs and the reviewed role in a parameterized update of `users.platform_role` with `status='active' AND deleted_at IS NULL`. Record the authorization, actor, target and result in the change record, and verify the role with a fresh session. Organization roles follow the existing team process.

## 5. Operations and recovery

Record the release version, model and prompt version, resource IDs and operator. Monitor Firebase availability, Workers 5xx/429, D1 throughput, quota exhaustion and Workers AI cost. Keep message text, IDs from authentication tokens and credentials out of logs. Use explicit authorization for deployments and remote migrations.

Test fresh and forward migrations locally and rehearse isolation and recovery in staging. Worker rollback restores code. D1 recovery needs separate review and reconciliation of completed account deletions before reopening service. Document measured recovery objectives and use synthetic data for rehearsals.

## Platform release

Apply migration 0007 after 0006 in the approved environment before deploying the new Worker. See docs/ADMIN_GUIDE.md for initial Super Admin provisioning and optional least-privilege analytics. Verify actual provider token reporting and compare estimates against Cloudflare before release.
