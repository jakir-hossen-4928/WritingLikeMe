import type { ProfileUpdate } from "../shared/account.ts";
import type { FirebaseIdentity } from "./identity.ts";

export const activeMembership = `EXISTS (
	SELECT 1 FROM memberships m JOIN users u ON u.id = m.user_id AND u.status = 'active'
	JOIN organizations o ON o.id = m.org_id AND o.status = 'active'
	WHERE m.user_id = ? AND m.org_id = ? AND m.status = 'active'
)`;

export function audit(
	db: D1Database,
	orgId: string,
	actorId: string,
	action: string,
	targetId: string,
	requestId: string,
) {
	return db
		.prepare(
			`INSERT INTO audit_events (id,org_id,actor_id,action,target_id,request_id,created_at)
		 SELECT ?,?,?,?,?,?,? WHERE changes() > 0`,
		)
		.bind(crypto.randomUUID(), orgId, actorId, action, targetId, requestId, Date.now());
}

export async function allowAccountWrite(db: D1Database, identity: FirebaseIdentity) {
	const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity.uid));
	const key = btoa(String.fromCharCode(...new Uint8Array(digest)));
	const windowStart = Math.floor(Date.now() / 60_000);
	const updated = await db
		.prepare(
			`INSERT INTO account_write_limits (identity_key,window_start,used) VALUES (?,?,1)
		 ON CONFLICT(identity_key) DO UPDATE SET
		   used = CASE WHEN window_start < excluded.window_start THEN 1 ELSE used+1 END,
		   window_start = MAX(window_start, excluded.window_start)
		 WHERE window_start < excluded.window_start OR used < 30 RETURNING used`,
		)
		.bind(key, windowStart)
		.first("used");
	return updated !== null;
}

export async function saveProfile(
	db: D1Database,
	userId: string,
	orgId: string,
	profile: ProfileUpdate,
) {
	const now = Date.now();
	const writes = [];
	if (profile.sample) {
		const sample = profile.sample;
		writes.push(
			db
				.prepare(`INSERT INTO writing_samples
			(org_id,user_id,id,language,mode,text,approved_at,created_at)
			SELECT ?,?,?,?,'general',?,?,? WHERE ${activeMembership}
			 AND NOT EXISTS (SELECT 1 FROM user_preferences WHERE user_id=?)`)
				.bind(
					sample.orgId,
					userId,
					crypto.randomUUID(),
					sample.language,
					sample.text,
					now,
					now,
					userId,
					sample.orgId,
					userId,
				),
		);
	}
	writes.push(
		db
			.prepare(`INSERT INTO user_preferences
		(user_id,full_name,job_title,department,interface_language,output_language,style_notes,
		 history_enabled,learning_enabled,onboarded_at,updated_at)
		SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ${activeMembership}
		ON CONFLICT(user_id) DO UPDATE SET full_name=excluded.full_name,job_title=excluded.job_title,
		 department=excluded.department,interface_language=excluded.interface_language,
		 output_language=excluded.output_language,style_notes=excluded.style_notes,
		 history_enabled=excluded.history_enabled,learning_enabled=excluded.learning_enabled,updated_at=excluded.updated_at`)
			.bind(
				userId,
				profile.fullName,
				profile.jobTitle,
				profile.department,
				profile.interfaceLanguage,
				profile.outputLanguage,
				profile.styleNotes,
				Number(profile.historyEnabled),
				Number(profile.learningEnabled),
				now,
				now,
				userId,
				orgId,
			),
	);
	writes.push(
		db.prepare("UPDATE users SET updated_at=? WHERE id=? AND changes()>0").bind(now, userId),
	);
	const result = await db.batch(writes);
	return Boolean(result.at(-2)?.meta.changes);
}
