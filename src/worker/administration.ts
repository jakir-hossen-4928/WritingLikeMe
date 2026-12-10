import type { Administration, Employee, Role } from "../shared/account.ts";
import { audit } from "./accounts.ts";

const administrator = (allowAdmin = "?=0") => `EXISTS (
	SELECT 1 FROM memberships a
	JOIN users u ON u.id=a.user_id AND u.status='active'
	JOIN organizations o ON o.id=a.org_id AND o.status='active'
	WHERE a.org_id=? AND a.user_id=? AND a.status='active' AND a.role='admin'
	AND (a.is_owner=1 OR (${allowAdmin}))
)`;

export async function readAdministration(
	db: D1Database,
	orgId: string,
	actorId: string,
	search: string,
	status: string,
	offset: number,
): Promise<Administration> {
	const [employees, invitations, events, usage] = await db.batch([
		db
			.prepare(`SELECT u.id,u.email,p.full_name AS name,
			CASE WHEN m.is_owner=1 THEN 'owner' ELSE m.role END AS role,
			CASE WHEN u.status='disabled' THEN 'disabled' ELSE m.status END AS status,
			u.last_login_at AS lastLoginAt, p.onboarded_at IS NOT NULL AS onboarded
			FROM memberships m JOIN users u ON u.id=m.user_id LEFT JOIN user_preferences p ON p.user_id=u.id
			WHERE m.org_id=? AND ${administrator()}
			AND (?='' OR instr(lower(u.email),?)>0 OR instr(lower(p.full_name),?)>0)
			AND (?='' OR (CASE WHEN u.status='disabled' THEN 'disabled' ELSE m.status END)=?)
			ORDER BY u.email,u.id LIMIT 50 OFFSET ?`)
			.bind(orgId, orgId, actorId, 0, search, search, search, status, status, offset),
		db
			.prepare(`SELECT id,email_normalized AS email,CASE WHEN is_owner=1 THEN 'owner' ELSE role END AS role,expires_at AS expiresAt
			FROM invitations WHERE org_id=? AND status='pending' AND expires_at>? AND ${administrator()}
			ORDER BY created_at DESC LIMIT 50`)
			.bind(orgId, Date.now(), orgId, actorId, 0),
		db
			.prepare(`SELECT id,action,target_id AS targetId,created_at AS createdAt FROM audit_events
			WHERE org_id=? AND ${administrator()} ORDER BY created_at DESC,id DESC LIMIT 25`)
			.bind(orgId, orgId, actorId, 0),
		db
			.prepare(`SELECT COUNT(*) AS attempts, COUNT(CASE WHEN status='succeeded' THEN 1 END) AS successful
			FROM operations WHERE org_id=? AND kind='generation' AND created_at>=? AND ${administrator()}`)
			.bind(orgId, Date.now() - 30 * 86_400_000, orgId, actorId, 0),
	]);
	return {
		employees: employees.results as Employee[],
		invitations: invitations.results as Administration["invitations"],
		audit: events.results as Administration["audit"],
		usage: usage.results[0] as Administration["usage"],
	};
}

export async function inviteEmployee(
	db: D1Database,
	orgId: string,
	actorId: string,
	email: string,
	role: "member" | "admin",
	requestId: string,
) {
	const id = crypto.randomUUID();
	const now = Date.now();
	const [, inserted] = await db.batch([
		db
			.prepare(`UPDATE invitations SET status='expired' WHERE org_id=? AND email_normalized=?
			AND status='pending' AND expires_at<=? AND ${administrator()}`)
			.bind(orgId, email, now, orgId, actorId, Number(role === "admin")),
		db
			.prepare(`INSERT INTO invitations (id,org_id,email_normalized,role,created_by,expires_at,created_at)
			SELECT ?,?,?,?,?,?,? WHERE ${administrator()} AND NOT EXISTS (
			  SELECT 1 FROM users u JOIN memberships m ON m.user_id=u.id WHERE m.org_id=? AND lower(u.email)=?
			) ON CONFLICT DO NOTHING`)
			.bind(
				id,
				orgId,
				email,
				role,
				actorId,
				now + 7 * 86_400_000,
				now,
				orgId,
				actorId,
				Number(role === "admin"),
				orgId,
				email,
			),
		audit(db, orgId, actorId, "invitation.created", id, requestId),
	]);
	return inserted.meta.changes ? id : null;
}

export async function revokeInvitation(
	db: D1Database,
	orgId: string,
	actorId: string,
	id: string,
	requestId: string,
) {
	const [updated] = await db.batch([
		db
			.prepare(`UPDATE invitations SET status='revoked' WHERE id=? AND org_id=? AND status='pending'
			AND ${administrator("invitations.role='member' AND invitations.is_owner=0")}`)
			.bind(id, orgId, orgId, actorId),
		audit(db, orgId, actorId, "invitation.revoked", id, requestId),
	]);
	return Boolean(updated.meta.changes);
}

export async function updateEmployee(
	db: D1Database,
	orgId: string,
	actorId: string,
	targetId: string,
	role: Role,
	status: "active" | "disabled",
	requestId: string,
) {
	const [updated] = await db.batch([
		db
			.prepare(`UPDATE memberships AS target SET role=?, is_owner=?, status=?
			WHERE target.org_id=? AND target.user_id=?
			AND EXISTS (SELECT 1 FROM memberships a
			  JOIN users u ON u.id=a.user_id AND u.status='active'
			  JOIN organizations o ON o.id=a.org_id AND o.status='active'
			  WHERE a.org_id=target.org_id AND a.user_id=? AND a.status='active' AND a.role='admin'
			  AND (a.is_owner=1 OR (target.role='member' AND ?='member')))
			AND (target.is_owner=0 OR target.status!='active' OR (?='owner' AND ?='active') OR EXISTS (
			  SELECT 1 FROM memberships other JOIN users u ON u.id=other.user_id AND u.status='active'
			  WHERE other.org_id=target.org_id AND other.user_id!=target.user_id AND other.is_owner=1 AND other.status='active'
			))`)
			.bind(
				role === "owner" ? "admin" : role,
				Number(role === "owner"),
				status,
				orgId,
				targetId,
				actorId,
				role,
				role,
				status,
			),
		audit(db, orgId, actorId, "membership.updated", targetId, requestId),
	]);
	return Boolean(updated.meta.changes);
}

export async function renameOrganization(
	db: D1Database,
	orgId: string,
	actorId: string,
	name: string,
	requestId: string,
) {
	const [updated] = await db.batch([
		db
			.prepare(`UPDATE organizations SET name=? WHERE id=? AND ${administrator()}`)
			.bind(name, orgId, orgId, actorId, 1),
		audit(db, orgId, actorId, "organization.renamed", orgId, requestId),
	]);
	return Boolean(updated.meta.changes);
}
