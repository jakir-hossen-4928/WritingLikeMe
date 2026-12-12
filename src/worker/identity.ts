import { createRemoteJWKSet, jwtVerify } from "jose";
import { emailSchema } from "../shared/account.ts";
import type { Membership, PlatformRole, Profile, Session } from "../shared/account.ts";

const googleKeys = createRemoteJWKSet(
	new URL(
		"https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
	),
	{ timeoutDuration: 3000 },
);

export type IdentityEnv = {
	DB: D1Database;
	APP_ORIGIN?: string;
	AI?: Pick<Ai, "run">;
	FIREBASE_API_KEY?: string;
	FIREBASE_PROJECT_ID?: string;
	GEMINI_KEY_ENCRYPTION_SECRET?: string;
	CF_ANALYTICS_ACCOUNT_ID?: string;
	CF_ANALYTICS_TOKEN?: string;
	CF_ANALYTICS_SCRIPT?: string;
};
export type FirebaseIdentity = {
	uid: string;
	issuer: string;
	email: string;
	name: string | null;
	photo: string | null;
	expiresAt: number;
	authTime: number;
	token: string;
};

export async function firebaseRequest(
	env: IdentityEnv,
	method: "lookup" | "delete",
	token: string,
) {
	const key = env.FIREBASE_API_KEY ?? import.meta.env?.VITE_FIREBASE_API_KEY;
	if (!key) throw new Error("Firebase configuration unavailable");
	const endpoint = new URL("https://identitytoolkit.googleapis.com/v1/accounts:" + method);
	endpoint.searchParams.set("key", key);
	return fetch(endpoint, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ idToken: token }),
		redirect: "manual", // Firebase tokens must stay on the Identity Toolkit endpoint.
		signal: AbortSignal.timeout(4000),
	});
}

export async function verifyIdentity(
	request: Request,
	env: IdentityEnv,
): Promise<
	FirebaseIdentity | { error: "AUTH_REQUIRED" | "INVALID_TOKEN" | "SERVICE_UNAVAILABLE" }
> {
	const header = request.headers.get("authorization");
	if (!header) return { error: "AUTH_REQUIRED" };
	const token = /^Bearer ([\w.-]+)$/i.exec(header)?.[1];
	if (!token || token.length > 8192) return { error: "INVALID_TOKEN" };
	const project = env.FIREBASE_PROJECT_ID ?? import.meta.env?.VITE_FIREBASE_PROJECT_ID;
	if (!project) return { error: "SERVICE_UNAVAILABLE" };
	const issuer = "https://securetoken.google.com/" + project;
	let payload;
	try {
		({ payload } = await jwtVerify(token, googleKeys, {
			issuer,
			audience: project,
			algorithms: ["RS256"],
			requiredClaims: ["sub", "exp", "iat", "auth_time"],
		}));
	} catch (error) {
		return {
			error:
				error instanceof TypeError ||
				(error instanceof Error && ["JWKSTimeout", "JOSEError"].includes(error.name))
					? "SERVICE_UNAVAILABLE"
					: "INVALID_TOKEN",
		};
	}
	const email = emailSchema.safeParse(payload.email);
	const firebase = payload.firebase as { sign_in_provider?: unknown; tenant?: unknown } | undefined;
	const now = Date.now() / 1000;
	if (
		!payload.sub ||
		payload.sub.length > 128 ||
		typeof payload.iat !== "number" ||
		payload.iat > now ||
		typeof payload.exp !== "number" ||
		typeof payload.auth_time !== "number" ||
		payload.auth_time <= 0 ||
		payload.auth_time > now ||
		!email.success ||
		payload.email_verified !== true ||
		firebase?.sign_in_provider !== "google.com" ||
		firebase.tenant !== undefined
	)
		return { error: "INVALID_TOKEN" };
	try {
		const response = await firebaseRequest(env, "lookup", token);
		if (!response.ok)
			return {
				error:
					response.status === 400 || response.status === 401
						? "INVALID_TOKEN"
						: "SERVICE_UNAVAILABLE",
			};
		const data = (await response.json()) as {
			users?: Array<{
				localId: string;
				disabled?: boolean;
				validSince?: string;
				emailVerified?: boolean;
				email?: string;
			}>;
		};
		const user = data.users?.[0];
		const validSince = Number(user?.validSince ?? 0);
		if (
			!user ||
			user.localId !== payload.sub ||
			user.disabled ||
			user.emailVerified !== true ||
			user.email?.toLowerCase() !== email.data ||
			!Number.isFinite(validSince) ||
			payload.auth_time < validSince
		)
			return { error: "INVALID_TOKEN" };
	} catch {
		return { error: "SERVICE_UNAVAILABLE" };
	}
	const photo =
		typeof payload.picture === "string" &&
		/^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(payload.picture) &&
		payload.picture.length <= 2048
			? payload.picture
			: null;
	return {
		uid: payload.sub,
		issuer,
		email: email.data,
		expiresAt: payload.exp * 1000,
		authTime: payload.auth_time * 1000,
		token,
		name: typeof payload.name === "string" ? payload.name.trim().slice(0, 100) || null : null,
		photo,
	};
}

export async function readSession(
	db: D1Database,
	identity: FirebaseIdentity,
	provision = false,
): Promise<
	{ session: Session } | { error: "ACCOUNT_SUSPENDED" | "MEMBERSHIP_INACTIVE" | "DELETION_PENDING" }
> {
	if (provision) {
		const now = Date.now();
		const personalId = "'personal-' || u.id";
		await db.batch([
			db
				.prepare(`INSERT INTO users (id,issuer,subject,email,created_at,updated_at,last_login_at,firebase_uid,display_name,photo_url,email_verified,auth_provider)
				SELECT ?,?,?,?,?,?,?,?,?,?,1,'google.com' FROM platform_settings WHERE id=1 AND registration=1 AND maintenance=0 ON CONFLICT(issuer,subject) DO NOTHING`)
				.bind(
					crypto.randomUUID(),
					identity.issuer,
					identity.uid,
					identity.email,
					now,
					now,
					identity.authTime,
					identity.uid,
					identity.name,
					identity.photo,
				),
			db
				.prepare(`UPDATE users SET email=?,display_name=?,photo_url=?,updated_at=?,last_login_at=MAX(COALESCE(last_login_at,0),?)
				WHERE firebase_uid=? AND issuer=? AND status='active' AND (email IS NOT ? OR display_name IS NOT ? OR photo_url IS NOT ? OR COALESCE(last_login_at,0)<?)`)
				.bind(
					identity.email,
					identity.name,
					identity.photo,
					now,
					identity.authTime,
					identity.uid,
					identity.issuer,
					identity.email,
					identity.name,
					identity.photo,
					identity.authTime,
				),
			db
				.prepare(`INSERT INTO organizations (id,name,created_at) SELECT ${personalId},'Personal workspace',? FROM users u
				WHERE firebase_uid=? AND issuer=? AND status='active' ON CONFLICT(id) DO NOTHING`)
				.bind(now, identity.uid, identity.issuer),
			db
				.prepare(`INSERT INTO memberships (org_id,user_id,role,created_at) SELECT ${personalId},u.id,'member',? FROM users u
				WHERE firebase_uid=? AND issuer=? AND status='active' ON CONFLICT(org_id,user_id) DO NOTHING`)
				.bind(now, identity.uid, identity.issuer),
			db
				.prepare(`INSERT INTO personal_workspaces (user_id,org_id) SELECT u.id,${personalId} FROM users u
				WHERE firebase_uid=? AND issuer=? AND status='active' ON CONFLICT(user_id) DO NOTHING`)
				.bind(identity.uid, identity.issuer),
		]);
	}
	const user = await db
		.prepare(`SELECT u.id,u.email,u.display_name AS name,u.photo_url AS photo,u.status,
		u.platform_role AS role,u.deleted_at AS deletedAt,p.org_id AS workspaceId FROM users u LEFT JOIN personal_workspaces p ON p.user_id=u.id WHERE u.firebase_uid=? AND u.issuer=?`)
		.bind(identity.uid, identity.issuer)
		.first<{
			id: string;
			email: string;
			name: string | null;
			photo: string | null;
			status: string;
			deletedAt: number | null;
			role: PlatformRole;
			workspaceId: string | null;
		}>();
	if (user?.deletedAt) return { error: "DELETION_PENDING" };
	if (user?.status === "disabled") return { error: "ACCOUNT_SUSPENDED" };
	if (!user?.workspaceId) return { error: "MEMBERSHIP_INACTIVE" };
	const [memberships, profile] = await Promise.all([
		db
			.prepare(`SELECT m.org_id AS orgId,o.name AS organizationName,CASE WHEN m.is_owner=1 THEN 'owner' ELSE m.role END AS role
			FROM memberships m JOIN organizations o ON o.id=m.org_id AND o.status='active'
			WHERE m.user_id=? AND m.status='active' ORDER BY m.org_id`)
			.bind(user.id)
			.all<Omit<Membership, "capabilities">>(),
		db
			.prepare(`SELECT full_name AS fullName,job_title AS jobTitle,department,interface_language AS interfaceLanguage,
			output_language AS outputLanguage,style_notes AS styleNotes,history_enabled AS historyEnabled,learning_enabled AS learningEnabled
			FROM user_preferences WHERE user_id=?`)
			.bind(user.id)
			.first<Profile>(),
	]);
	return {
		session: {
			actor: {
				id: user.id,
				email: user.email,
				name: user.name,
				photo: user.photo,
				role: user.role,
			},
			personalWorkspaceId: user.workspaceId,
			memberships: memberships.results.map((membership) => ({
				...membership,
				capabilities: { administerOrganization: membership.role !== "member" },
			})),
			profile: profile
				? {
						...profile,
						historyEnabled: Boolean(profile.historyEnabled),
						learningEnabled: Boolean(profile.learningEnabled),
					}
				: null,
			expiresAt: identity.expiresAt,
		},
	};
}

export function requireOrganizationMembership(session: Session, orgId: string) {
	return session.memberships.find((membership) => membership.orgId === orgId);
}
export function requireRole(membership: Membership | undefined, role: "admin" | "owner") {
	return membership?.role === "owner" || (role === "admin" && membership?.role === "admin");
}
