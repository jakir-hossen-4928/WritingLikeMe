import type { Session } from "../shared/account.ts";
import type { FirebaseIdentity } from "./identity.ts";

export function requirePlatformRole(session: Session, superOnly = false) {
	return session.actor.role === "super_admin" || (!superOnly && session.actor.role === "admin");
}
export function hasRecentAuthentication(identity: FirebaseIdentity, now = Date.now()) {
	return now - identity.authTime <= 300_000;
}
