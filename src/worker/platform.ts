import type { PlatformSettings } from "../shared/platform.ts";
import { utcDay } from "./ai-pricing.ts";
import type { FirebaseIdentity, IdentityEnv } from "./identity.ts";
import { firebaseRequest } from "./identity.ts";

export async function platformDashboard(
	db: D1Database,
	actor: string,
	search: string,
	offset: number,
	status = "",
	role = "",
	sort = "recent",
) {
	const guard =
		"EXISTS (SELECT 1 FROM users WHERE id=? AND status='active' AND platform_role IN ('admin','super_admin'))";
	const order =
		sort === "name"
			? "lower(COALESCE(display_name,email)),id"
			: sort === "activity"
				? "last_login_at DESC,id"
				: "created_at DESC,id";
	const [users, totals, usage, audit] = await db.batch([
		db
			.prepare(`SELECT id,email,display_name AS name,platform_role AS role,status,last_login_at AS lastLoginAt,
		 daily_generation_limit AS dailyLimit,photo_url AS photo,created_at AS createdAt,updated_at AS updatedAt,
   (SELECT COUNT(*) FROM operations WHERE user_id=u.id AND kind='generation') AS generations,
   (SELECT COUNT(*) FROM operations WHERE user_id=u.id AND kind='generation' AND created_at>=?) AS dailyUsage,EXISTS(SELECT 1 FROM user_preferences WHERE user_id=u.id) AS onboarded
		 FROM users u WHERE firebase_uid IS NOT NULL AND deleted_at IS NULL AND ${guard}
		 AND (?='' OR instr(lower(email),?)>0 OR instr(lower(display_name),?)>0 OR instr(lower(id),?)>0)
   AND (?='' OR status=?) AND (?='' OR platform_role=?) ORDER BY ${order} LIMIT 50 OFFSET ?`)
			.bind(
				utcDay(Date.now()),
				actor,
				search,
				search,
				search,
				search,
				status,
				status,
				role,
				role,
				offset,
			),
		db
			.prepare(`SELECT COUNT(*) AS total, COUNT(CASE WHEN status='active' THEN 1 END) AS active,
		 COUNT(CASE WHEN status='disabled' THEN 1 END) AS suspended FROM users WHERE firebase_uid IS NOT NULL
		 AND deleted_at IS NULL AND ${guard}`)
			.bind(actor),
		db
			.prepare(`SELECT COUNT(*) AS attempts,COUNT(CASE WHEN status='succeeded' THEN 1 END) AS successful
		 FROM operations WHERE kind='generation' AND created_at>=? AND ${guard}`)
			.bind(Date.now() - 30 * 86_400_000, actor),
		db
			.prepare(`SELECT id,actor_id AS actorId,target_id AS targetId,action,request_id AS requestId,created_at AS createdAt
		 FROM platform_audit WHERE ${guard} ORDER BY created_at DESC,id DESC LIMIT 50`)
			.bind(actor),
	]);
	return {
		users: users.results,
		totals: totals.results[0],
		usage: usage.results[0],
		audit: audit.results,
		database: "ok",
	};
}

export async function updatePlatformUser(
	db: D1Database,
	actor: string,
	target: string,
	status: "active" | "disabled",
	limit: number,
	requestId: string,
	role?: "user" | "admin" | "super_admin",
	expectedUpdatedAt?: number,
) {
	const event = crypto.randomUUID();
	const now = Date.now();
	const [audit] = await db.batch([
		db
			.prepare(`INSERT INTO platform_audit(id,actor_id,target_id,action,created_at,request_id)
   SELECT ?,?,target.id,CASE WHEN (? IS NOT NULL AND target.platform_role<>?) THEN 'role.changed'
    WHEN target.status<>? THEN CASE WHEN ?='active' THEN 'account.reactivated' ELSE 'account.suspended' END
    ELSE 'quota.changed' END,?,?
   FROM users target WHERE target.id=? AND target.id<>? AND target.firebase_uid IS NOT NULL AND target.deleted_at IS NULL
   AND (? IS NULL OR target.updated_at=?)
   AND (target.status<>? OR target.daily_generation_limit<>? OR (? IS NOT NULL AND target.platform_role<>?))
   AND EXISTS(SELECT 1 FROM users a WHERE a.id=? AND a.status='active' AND a.deleted_at IS NULL
    AND (a.platform_role='super_admin' OR (a.platform_role='admin' AND target.platform_role='user' AND ? IS NULL)))
   AND (target.platform_role<>'super_admin' OR (?='active' AND COALESCE(?,'super_admin')='super_admin')
    OR EXISTS(SELECT 1 FROM users other WHERE other.id<>target.id AND other.status='active' AND other.deleted_at IS NULL AND other.platform_role='super_admin'))
   AND (?='active' OR NOT EXISTS(SELECT 1 FROM memberships m WHERE m.user_id=target.id AND m.is_owner=1
     AND m.status='active' AND NOT EXISTS(SELECT 1 FROM memberships n JOIN users u ON u.id=n.user_id AND u.status='active'
     WHERE n.org_id=m.org_id AND n.user_id<>target.id AND n.is_owner=1 AND n.status='active')))`)
			.bind(
				event,
				actor,
				role ?? null,
				role ?? null,
				status,
				status,
				now,
				requestId,
				target,
				actor,
				expectedUpdatedAt ?? null,
				expectedUpdatedAt ?? null,
				status,
				limit,
				role ?? null,
				role ?? null,
				actor,
				role ?? null,
				status,
				role ?? null,
				status,
			),
		db
			.prepare(`UPDATE users SET status=?,daily_generation_limit=?,platform_role=COALESCE(?,platform_role),updated_at=?
    WHERE id=? AND EXISTS(SELECT 1 FROM platform_audit WHERE id=?)`)
			.bind(status, limit, role ?? null, now, target, event),
	]);
	return audit.meta.changes > 0;
}

export async function updatePlatformSettings(
	db: D1Database,
	actor: string,
	value: PlatformSettings,
	id: string,
) {
	const [update] = await db.batch([
		db
			.prepare(`UPDATE platform_settings SET registration=?,generation=?,learning=?,history=?,workers_ai=?,gemini=?,maintenance=?,
  free_protection=?,day_neurons=?,month_budget_cents=?,workers_daily=?,gemini_daily=?,feature_daily=?,monthly_requests=?,daily_tokens=?,concurrent_requests=?,max_input=?,max_output=?,revision=revision+1
  WHERE id=1 AND revision=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND status='active' AND deleted_at IS NULL AND platform_role='super_admin')`)
			.bind(
				Number(value.registration),
				Number(value.generation),
				Number(value.learning),
				Number(value.history),
				Number(value.workers_ai),
				Number(value.gemini),
				Number(value.maintenance),
				Number(value.free_protection),
				value.day_neurons,
				value.month_budget_cents,
				value.workers_daily,
				value.gemini_daily,
				value.feature_daily,
				value.monthly_requests,
				value.daily_tokens,
				value.concurrent_requests,
				value.max_input,
				value.max_output,
				value.revision,
				actor,
			),
		db
			.prepare(`INSERT INTO platform_audit(id,actor_id,target_id,action,created_at,request_id)
  SELECT ?,?,'platform','settings.updated',?,? WHERE changes()>0`)
			.bind(crypto.randomUUID(), actor, Date.now(), id),
	]);
	return update.meta.changes > 0;
}

export async function exportPersonalData(db: D1Database, userId: string) {
	const queries = {
		account:
			"SELECT id,email,display_name,photo_url,created_at,updated_at,last_login_at FROM users WHERE id=?",
		profile: "SELECT * FROM user_preferences WHERE user_id=?",
		samples: "SELECT * FROM writing_samples WHERE user_id=?",
		profiles: "SELECT * FROM profile_versions WHERE user_id=?",
		messages: "SELECT * FROM saved_outputs WHERE user_id=? AND expires_at>unixepoch()*1000",
		learning: "SELECT * FROM feedback_proposals WHERE user_id=? AND expires_at>unixepoch()*1000",
		learningCorrections:
			"SELECT * FROM learning_corrections WHERE user_id=? AND created_at > unixepoch()*1000 - COALESCE((SELECT learning_retention_days FROM user_preferences WHERE user_id=learning_corrections.user_id),30)*86400000",
		learningVersions: "SELECT * FROM learning_versions WHERE user_id=?",
		usage: "SELECT org_id,id,kind,status,created_at,completed_at FROM operations WHERE user_id=?",
	};
	const entries = Object.entries(queries);
	const results = await db.batch(
		entries.map(([, sql]) => db.prepare(sql + " LIMIT 1001").bind(userId)),
	);
	if (results.some((result) => result.results.length > 1000)) return null;
	return Object.fromEntries(entries.map(([key], index) => [key, results[index].results]));
}

export async function deletePersonalAccount(env: IdentityEnv, identity: FirebaseIdentity) {
	const db = env.DB;
	const user = await db
		.prepare("SELECT id,deleted_at AS deletedAt FROM users WHERE firebase_uid=? AND issuer=?")
		.bind(identity.uid, identity.issuer)
		.first<{ id: string; deletedAt: number | null }>();
	if (!user) return "missing";
	if (!user.deletedAt) {
		const now = Date.now();
		const permitted = `id=? AND platform_role!='super_admin' AND NOT EXISTS(
			SELECT 1 FROM memberships m WHERE m.user_id=users.id AND m.is_owner=1 AND m.status='active'
			AND NOT EXISTS(SELECT 1 FROM memberships n JOIN users u ON u.id=n.user_id AND u.status='active'
			WHERE n.org_id=m.org_id AND n.user_id!=m.user_id AND n.is_owner=1 AND n.status='active'))`;
		// The tombstone blocks recreation by an ID token already issued for this UID.
		const deleted = "EXISTS (SELECT 1 FROM users WHERE id=? AND deleted_at IS NOT NULL)";
		const [marked] = await db.batch([
			db
				.prepare(`UPDATE users SET status='disabled',deleted_at=?,email='deleted-'||id||'@example.invalid',
			 display_name=NULL,photo_url=NULL,email_verified=0,updated_at=? WHERE ${permitted}`)
				.bind(now, now, user.id),
			db
				.prepare(`UPDATE ai_invocations SET user_id=NULL WHERE user_id=? AND ${deleted}`)
				.bind(user.id, user.id),
			...[
				"feedback_proposals",
				"learning_corrections",
				"learning_versions",
				"learning_rate",
				"saved_outputs",
				"profile_source_samples",
				"profile_versions",
				"profile_heads",
				"writing_samples",
				"operations",
				"user_preferences",
				"personal_gemini_keys",
				"privacy_requests",
			].map((table) =>
				db.prepare(`DELETE FROM ${table} WHERE user_id=? AND ${deleted}`).bind(user.id, user.id),
			),
			db
				.prepare(`UPDATE memberships SET status='disabled' WHERE user_id=? AND ${deleted}`)
				.bind(user.id, user.id),
			db
				.prepare(`UPDATE invitations SET email_normalized='deleted-'||id||'@example.invalid'
			 WHERE accepted_by=? AND ${deleted}`)
				.bind(user.id, user.id),
			db
				.prepare(`DELETE FROM quota_windows WHERE scope='user' AND scope_key=? AND ${deleted}`)
				.bind(user.id, user.id),
		]);
		if (!marked.meta.changes) return "owner";
	}
	const result = await firebaseRequest(env, "delete", identity.token).catch(() => null);
	return result?.ok ? "deleted" : "retry";
}
