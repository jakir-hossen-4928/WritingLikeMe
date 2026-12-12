# WritingLikeMe administration

Open /admin/login and use the approved Google account. The Firebase token is validated on the Worker. An active D1 platform role authorizes access. User registration always starts at User. Admins can manage regular users and inspect metadata. Super Admins can also manage roles, global limits and feature flags. Mutations require an authentication time within five minutes and a same-origin request. The UI requests Google reauthentication when an administrator confirms a change.

## Bootstrap the first Super Admin

1. In the intended environment, sign in with the approved Google account to provision its D1 record. Finish onboarding for access to the normal writing workspace.
2. In Firebase Authentication, verify the exact UID and verified email in the intended project. In the reviewed D1 database, query the row by the verified UID and cross-check its internal ID, status and role. Bind parameters through the operator's D1 tooling.
3. For the initial bootstrap only, run the following guarded statement through an authorized D1 operator after obtaining approval for a hosted mutation. Verify exactly one row changed and record the operator, time, environment and authorization in the release record.

    UPDATE users SET platform_role='super_admin', updated_at=?
    WHERE firebase_uid=? AND id=? AND status='active' AND deleted_at IS NULL
      AND email_verified=1 AND auth_provider='google.com'
      AND NOT EXISTS (SELECT 1 FROM users WHERE platform_role='super_admin'
        AND status='active' AND deleted_at IS NULL);

4. Sign in again at /admin/login and verify Super Admin access. Use the Users screen for subsequent management. Test with local synthetic identities independently of bootstrap.

Encourage Google account MFA or passkeys for privileged accounts. Google account security is managed by Google. The application does not assert an MFA claim for federated Google sessions.

## Dashboard

The overview uses D1 totals, recent sign-ins and generation attempts. An active user in a period has a recent Google sign-in or a recorded operation in that period. This is an activity proxy rather than browser presence. Date ranges use UTC. The Users view supports filtering, sorting, paginating and checking usage and account details. The latest 50 privileged events appear in Audit Logs, including request ID when available. Prompts, outputs, learning text and API keys are excluded.

Cloudflare Worker requests and errors appear in System Health when analytics is configured. The latest successful dashboard response shows D1 connectivity. Bindings are configuration signals. They do not probe Firebase or run inference.

## Cloudflare analytics configuration

Build for an approved environment with WLM_ENABLE_CLOUDFLARE_ANALYTICS=1 and provision the CF_ANALYTICS_TOKEN and CF_ANALYTICS_ACCOUNT_ID Worker secrets through the approved release workflow. Restrict the token to read analytics for the intended account and Worker as supported by the current permission model. The fixed environment binding supplies the Worker name. Test the query in staging first. The dashboard continues to work if analytics is unavailable. No browser receives the management token.

[Cloudflare Worker analytics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) · [Workers permissions](https://developers.cloudflare.com/workers/authorization/workers/)
