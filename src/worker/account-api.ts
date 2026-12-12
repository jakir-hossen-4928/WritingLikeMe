import { platformSettings } from "../shared/platform.ts";
import { personalQuota, readPlatformSettings } from "./ai-usage.ts";
import { dayMs, utcDay } from "./ai-pricing.ts";
import { platformMetrics } from "./platform-metrics.ts";
import { cloudflareWorkerMetrics } from "./cloudflare-metrics.ts";
import { hasRecentAuthentication, requirePlatformRole } from "./platform-authorization.ts";
import {
	inviteSchema,
	geminiKeySchema,
	membershipUpdateSchema,
	organizationSchema,
	profileUpdateSchema,
} from "../shared/account.ts";
import type { DraftHistoryItem } from "../shared/account.ts";
import { z } from "zod";
import { allowAccountWrite, saveProfile } from "./accounts.ts";
import {
	inviteEmployee,
	readAdministration,
	renameOrganization,
	revokeInvitation,
	updateEmployee,
} from "./administration.ts";
import { failure, readJson, success } from "./http.ts";
import {
	readSession,
	requireOrganizationMembership,
	requireRole,
	verifyIdentity,
} from "./identity.ts";
import type { IdentityEnv } from "./identity.ts";
import {
	deletePersonalAccount,
	exportPersonalData,
	platformDashboard,
	updatePlatformUser,
	updatePlatformSettings,
} from "./platform.ts";
import { generateDraft } from "./generation.ts";
import { learningApi } from "./learning.ts";
import { draftStreamType } from "../shared/draft-stream.ts";
import { hasGeminiKey, storeGeminiKey } from "./gemini-keys.ts";

export async function accountApi(
	request: Request,
	env: IdentityEnv,
	url: URL,
	id: string,
): Promise<Response | undefined> {
	const { method } = request;
	const path = url.pathname;
	const me = path === "/api/v1/me" && method === "GET";
	const remove = path === "/api/v1/me" && method === "DELETE";
	const exportData = path === "/api/v1/me/export" && method === "GET";
	const history = path === "/api/v1/me/history" && method === "GET";
	const learning = path === "/api/v1/me/learning" && (method === "GET" || method === "POST");
	const deleteHistory = path === "/api/v1/me/history" && method === "DELETE";
	const generate = path === "/api/v1/generate" && method === "POST";
	const platform = path === "/api/v1/platform/admin" && method === "GET";
	const platformConfig = path === "/api/v1/platform/admin/settings" && method === "PATCH";
	const quota = path === "/api/v1/me/usage" && method === "GET";
	const platformTarget =
		method === "PATCH"
			? /^\/api\/v1\/platform\/admin\/users\/([\w-]{1,100})$/.exec(path)?.[1]
			: undefined;
	const profile = path === "/api/v1/me/profile" && method === "PUT";
	const geminiKey = path === "/api/v1/me/gemini-key" && (method === "PUT" || method === "DELETE");
	const admin =
		/^\/api\/v1\/orgs\/([a-zA-Z0-9_-]{1,100})\/admin\/(dashboard|invitations|members|settings)(?:\/([a-zA-Z0-9_-]{1,100}))?$/.exec(
			path,
		);
	if (
		!me &&
		!remove &&
		!exportData &&
		!history &&
		!learning &&
		!deleteHistory &&
		!generate &&
		!platform &&
		!quota &&
		!platformTarget &&
		!platformConfig &&
		!profile &&
		!geminiKey &&
		!admin
	)
		return undefined;
	const invalid = () => failure("VALIDATION_ERROR", "Check the submitted fields.", id, 400);
	const forbidden = () =>
		failure("FORBIDDEN", "You do not have permission for this action.", id, 403);
	const missing = () => failure("NOT_FOUND", "Account record not found.", id, 404);
	const conflict = () =>
		failure(
			"REVISION_CONFLICT",
			"The account record could not be updated. Refresh and try again.",
			id,
			409,
		);
	const identity = await verifyIdentity(request, env);
	if ("error" in identity) {
		const unavailable = identity.error === "SERVICE_UNAVAILABLE";
		return failure(
			identity.error,
			unavailable ? "Google sign-in is unavailable." : "Sign in with Google.",
			id,
			unavailable ? 503 : 401,
		);
	}
	const correctOrigin =
		env.APP_ORIGIN &&
		url.origin === env.APP_ORIGIN &&
		request.headers.get("origin") === env.APP_ORIGIN &&
		["", "same-origin"].includes(request.headers.get("sec-fetch-site") ?? "");
	if (remove) {
		if (!correctOrigin)
			return failure(
				"ORIGIN_DENIED",
				"Use the WritingLikeMe application to make this change.",
				id,
				403,
			);
		if (Date.now() - identity.authTime > 300_000)
			return failure("REAUTH_REQUIRED", "Sign in again before deleting your account.", id, 403);
		if (!(await allowAccountWrite(env.DB, identity)))
			return failure("QUOTA_EXCEEDED", "Try again in a minute.", id, 429);
		const result = await deletePersonalAccount(env, identity);
		if (result === "owner") return conflict();
		if (result === "missing") return missing();
		return result === "deleted"
			? success({ deleted: true }, id)
			: failure("DELETION_PENDING", "Identity deletion needs a retry.", id, 503);
	}
	if (me && !(await allowAccountWrite(env.DB, identity)))
		return failure("QUOTA_EXCEEDED", "Try again in a minute.", id, 429);
	const sessionResult = await readSession(env.DB, identity, me);
	if ("error" in sessionResult)
		return failure(
			sessionResult.error,
			sessionResult.error === "ACCOUNT_SUSPENDED"
				? "Your account is suspended."
				: sessionResult.error === "DELETION_PENDING"
					? "Identity deletion needs a retry."
					: "Open your account before continuing.",
			id,
			403,
		);
	const { session } = sessionResult;
	const actorId = session.actor.id;
	if (learning && !session.profile) return forbidden();
	if (learning && method === "GET")
		return learningApi(env, session, id, undefined, url.searchParams.get("view") === "profiles");
	if (quota) return success(await personalQuota(env.DB, actorId), id);
	if (me) {
		if (requirePlatformRole(session))
			await env.DB.prepare(
				`INSERT OR IGNORE INTO platform_audit(id,actor_id,target_id,action,created_at,request_id) VALUES(?,?,?,'admin.sign_in',?,?)`,
			)
				.bind(
					"signin:" + actorId + ":" + identity.authTime,
					actorId,
					actorId,
					identity.authTime,
					id,
				)
				.run();
		const geminiKeyStorageEnabled = Boolean(env.GEMINI_KEY_ENCRYPTION_SECRET);
		return success(
			{
				...session,
				geminiKeyStorageEnabled,
				geminiAvailable: geminiKeyStorageEnabled && (await hasGeminiKey(env.DB, actorId)),
			},
			id,
		);
	}
	if (exportData) {
		if (Date.now() - identity.authTime > 300_000)
			return failure("REAUTH_REQUIRED", "Sign in again before exporting your data.", id, 403);
		if (!(await allowAccountWrite(env.DB, identity)))
			return failure("QUOTA_EXCEEDED", "Try again in a minute.", id, 429);
		const output = await exportPersonalData(env.DB, actorId);
		return output ? success(output, id) : conflict();
	}
	if (history) {
		const limit = Number(url.searchParams.get("limit") ?? 50);
		const before = url.searchParams.get("before");
		const cursor = before === null ? null : /^(\d{1,15}):([A-Za-z0-9_-]{1,100})$/.exec(before);
		if (!Number.isInteger(limit) || limit < 1 || limit > 50 || (before !== null && !cursor))
			return invalid();
		const saved =
			await env.DB.prepare(`SELECT operation_id AS id,text,input_text AS input,created_at AS createdAt FROM saved_outputs
			WHERE org_id=? AND user_id=? AND expires_at>?
			AND (created_at,operation_id)<(?,?)
			ORDER BY created_at DESC,operation_id DESC LIMIT ?`)
				.bind(
					session.personalWorkspaceId,
					actorId,
					Date.now(),
					cursor ? Number(cursor[1]) : Number.MAX_SAFE_INTEGER,
					cursor?.[2] ?? "",
					limit,
				)
				.all<DraftHistoryItem>();
		return success(saved.results, id);
	}
	if (
		(platform || platformTarget || platformConfig) &&
		!requirePlatformRole(session, platformConfig)
	)
		return forbidden();
	if ((platformTarget || platformConfig) && !hasRecentAuthentication(identity))
		return failure(
			"REAUTH_REQUIRED",
			"Sign in again before making an administrative change.",
			id,
			403,
		);
	if (platform) {
		const search = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
		const offset = Number(url.searchParams.get("offset") ?? 0);
		const status = url.searchParams.get("status") ?? "",
			role = url.searchParams.get("role") ?? "";
		const sort = url.searchParams.get("sort") ?? "recent";
		const now = Date.now();
		const start = Number(url.searchParams.get("start") ?? utcDay(now) - 29 * dayMs);
		const end = Number(url.searchParams.get("end") ?? utcDay(now) + dayMs);
		if (
			search.length > 100 ||
			!Number.isInteger(offset) ||
			offset < 0 ||
			offset > 25000 ||
			!["", "active", "disabled"].includes(status) ||
			!["", "user", "admin", "super_admin"].includes(role) ||
			!["recent", "name", "activity"].includes(sort) ||
			!Number.isSafeInteger(start) ||
			!Number.isSafeInteger(end) ||
			start < 0 ||
			end <= start ||
			end - start > 91 * dayMs ||
			end > utcDay(now) + dayMs
		)
			return invalid();
		const [dashboard, metrics, settings, cloudflare] = await Promise.all([
			platformDashboard(env.DB, actorId, search, offset, status, role, sort),
			platformMetrics(env.DB, actorId, start, end, now),
			requirePlatformRole(session, true) ? readPlatformSettings(env.DB) : null,
			url.searchParams.get("cloudflare") === "1" ? cloudflareWorkerMetrics(env, now) : null,
		]);
		return success(
			{
				...dashboard,
				metrics,
				settings,
				cloudflare,
				aiConfigured: Boolean(env.AI),
				geminiConfigured: Boolean(env.GEMINI_KEY_ENCRYPTION_SECRET),
			},
			id,
		);
	}

	const orgId = admin?.[1] ?? "";
	const membership = requireOrganizationMembership(session, orgId);
	if (admin && (!session.actor || !membership)) return missing();
	if (admin && (!session.profile || !requireRole(membership, "admin"))) return forbidden();
	if (method === "GET" && admin?.[2] === "dashboard" && !admin[3] && session.actor) {
		const search = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
		const status = url.searchParams.get("status") ?? "";
		const page = Number(url.searchParams.get("page") ?? 1);
		if (
			search.length > 100 ||
			!["", "active", "disabled"].includes(status) ||
			!Number.isInteger(page) ||
			page < 1 ||
			page > 500
		)
			return invalid();
		return success(
			await readAdministration(env.DB, orgId, session.actor.id, search, status, (page - 1) * 50),
			id,
		);
	}

	const invite = admin?.[2] === "invitations" && method === "POST" && !admin[3];
	const revoke = admin?.[2] === "invitations" && method === "DELETE" && admin[3];
	const memberUpdate = admin?.[2] === "members" && method === "PATCH" && admin[3];
	const settingsUpdate = admin?.[2] === "settings" && method === "PATCH" && !admin[3];
	if (
		!profile &&
		!geminiKey &&
		!generate &&
		!learning &&
		!deleteHistory &&
		!platformTarget &&
		!platformConfig &&
		!invite &&
		!revoke &&
		!memberUpdate &&
		!settingsUpdate
	)
		return missing();
	if (!correctOrigin)
		return failure(
			"ORIGIN_DENIED",
			"Use the WritingLikeMe application to make this change.",
			id,
			403,
		);
	const body =
		revoke || (geminiKey && method === "DELETE") ? { value: null } : await readJson(request);
	if ("error" in body)
		return body.error === "PAYLOAD_TOO_LARGE"
			? failure(body.error, "Submitted data is too large.", id, 413)
			: invalid();
	if (!(await allowAccountWrite(env.DB, identity)))
		return failure("QUOTA_EXCEEDED", "Too many changes. Try again in a minute.", id, 429);

	if (learning) {
		const flags = await readPlatformSettings(env.DB);
		const action = z.object({ action: z.string() }).safeParse(body.value).data?.action;
		if ((!flags.learning || flags.maintenance) && action !== "delete" && action !== "reset")
			return failure("LEARNING_DISABLED", "Personalized learning is paused.", id, 503);
		return learningApi(env, session, id, body.value ?? null);
	}
	if (platformConfig) {
		const parsed = platformSettings.safeParse(body.value);
		if (!parsed.success) return invalid();
		return (await updatePlatformSettings(env.DB, actorId, parsed.data, id))
			? success({ updated: true }, id)
			: conflict();
	}
	if (deleteHistory) {
		const parsed = z
			.union([z.strictObject({ id: z.uuid() }), z.strictObject({ all: z.literal(true) })])
			.safeParse(body.value);
		if (!parsed.success) return invalid();
		const target = "id" in parsed.data ? parsed.data.id : null;
		const result = await env.DB.prepare(`DELETE FROM saved_outputs
			WHERE org_id=? AND user_id=? AND (? IS NULL OR operation_id=?)`)
			.bind(session.personalWorkspaceId, actorId, target, target)
			.run();
		return success({ deleted: result.meta.changes }, id);
	}

	if (generate)
		return generateDraft(
			env,
			session,
			body.value,
			id,
			request.headers
				.get("accept")
				?.split(",")
				.some((type) => type.trim() === draftStreamType),
		);
	if (geminiKey) {
		if (Date.now() - identity.authTime > 300_000)
			return failure("REAUTH_REQUIRED", "Sign in again to manage your Gemini key.", id, 403);
		if (method === "DELETE") {
			await env.DB.prepare("DELETE FROM personal_gemini_keys WHERE user_id=?").bind(actorId).run();
			return success({ configured: false }, id);
		}
		const parsed = z
			.strictObject({
				apiKey: geminiKeySchema,
			})
			.safeParse(body.value);
		if (!parsed.success)
			return failure(
				"INVALID_GEMINI_KEY_FORMAT",
				"Paste only the Gemini API key from Google AI Studio.",
				id,
				400,
			);
		if (!env.GEMINI_KEY_ENCRYPTION_SECRET)
			return failure("AI_UNAVAILABLE", "Gemini key storage is not configured.", id, 503);
		return (await storeGeminiKey(
			env.DB,
			actorId,
			env.GEMINI_KEY_ENCRYPTION_SECRET,
			parsed.data.apiKey,
		))
			? success({ configured: true }, id)
			: forbidden();
	}
	if (platformTarget) {
		const parsed = z
			.strictObject({
				status: z.enum(["active", "disabled"]),
				limit: z.number().int().min(0).max(1000),
				role: z.enum(["user", "admin", "super_admin"]).optional(),
				expectedUpdatedAt: z.number().int().nonnegative().optional(),
			})
			.safeParse(body.value);
		if (!parsed.success || (parsed.data.role && !requirePlatformRole(session, true)))
			return invalid();
		return (await updatePlatformUser(
			env.DB,
			actorId,
			platformTarget,
			parsed.data.status,
			parsed.data.limit,
			id,
			parsed.data.role,
			parsed.data.expectedUpdatedAt,
		))
			? success({ updated: true }, id)
			: forbidden();
	}
	if (profile) {
		const parsed = profileUpdateSchema.safeParse(body.value);
		if (!parsed.success) return invalid();
		const sample = parsed.data.sample;
		if (sample && session.profile) return conflict();
		if (sample && sample.orgId !== session.personalWorkspaceId) return missing();
		return (await saveProfile(env.DB, actorId, session.personalWorkspaceId, parsed.data))
			? success({ saved: true }, id)
			: conflict();
	}
	if (invite) {
		const parsed = inviteSchema.safeParse(body.value);
		if (!parsed.success) return invalid();
		if (parsed.data.role === "admin" && !requireRole(membership, "owner")) return forbidden();
		const inviteId = await inviteEmployee(
			env.DB,
			orgId,
			actorId,
			parsed.data.email,
			parsed.data.role,
			id,
		);
		return inviteId ? success({ id: inviteId }, id, 201) : conflict();
	}
	if (revoke)
		return (await revokeInvitation(env.DB, orgId, actorId, revoke, id))
			? success({ revoked: true }, id)
			: missing();
	if (memberUpdate) {
		const parsed = membershipUpdateSchema.safeParse(body.value);
		if (!parsed.success) return invalid();
		if (!requireRole(membership, "owner") && parsed.data.role !== "member") return forbidden();
		const target = await env.DB.prepare(
			"SELECT role,is_owner,status FROM memberships WHERE org_id=? AND user_id=?",
		)
			.bind(orgId, memberUpdate)
			.first<{ role: string; is_owner: number; status: string }>();
		if (!target) return missing();
		if (target.role === "admin" && !requireRole(membership, "owner")) return forbidden();
		return (await updateEmployee(
			env.DB,
			orgId,
			actorId,
			memberUpdate,
			parsed.data.role,
			parsed.data.status,
			id,
		))
			? success({ updated: true }, id)
			: target.is_owner
				? failure("LAST_ADMIN", "At least one active organization owner is required.", id, 409)
				: conflict();
	}
	const parsed = organizationSchema.safeParse(body.value);
	if (!parsed.success) return invalid();
	if (!requireRole(membership, "owner")) return forbidden();
	return (await renameOrganization(env.DB, orgId, actorId, parsed.data.name, id))
		? success({ updated: true }, id)
		: conflict();
}
