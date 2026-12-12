import { z } from "zod";

const language = z.enum(["en", "ar"]);
export const roleSchema = z.enum(["member", "admin", "owner"]);
export const emailSchema = z.email().trim().toLowerCase().max(254);
export const writingStyleLimit = 3000;
export const normalizeGeminiKey = (value: string) => value.replace(/[\s\u200B-\u200D\u2060]/g, "");
export const geminiKeySchema = z
	.string()
	.transform(normalizeGeminiKey)
	.pipe(
		z
			.string()
			.min(20)
			.max(512)
			.regex(/^(?:AQ\.)?[A-Za-z0-9_-]+$/),
	);
export const profileSchema = z.strictObject({
	fullName: z.string().trim().min(1).max(100),
	jobTitle: z.string().trim().max(100),
	department: z.string().trim().max(100),
	interfaceLanguage: language,
	outputLanguage: language,
	styleNotes: z.string().trim().max(writingStyleLimit),
	historyEnabled: z.boolean(),
	learningEnabled: z.boolean(),
});
export const profileUpdateSchema = profileSchema.extend({
	sample: z
		.strictObject({
			orgId: z.string().min(1).max(100),
			language,
			text: z.string().refine((text) => text.trim().length >= 5 && Array.from(text).length <= 2000),
			consent: z.literal(true),
		})
		.optional(),
});
export const inviteSchema = z.strictObject({
	email: emailSchema,
	role: z.enum(["member", "admin"]),
});
export const membershipUpdateSchema = z.strictObject({
	role: roleSchema,
	status: z.enum(["active", "disabled"]),
});
export const organizationSchema = z.strictObject({ name: z.string().trim().min(1).max(100) });

export type Role = z.infer<typeof roleSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
export type DraftHistoryItem = {
	id: string;
	text: string;
	input: string | null;
	createdAt: number;
};
export type Membership = {
	orgId: string;
	organizationName: string;
	role: Role;
	capabilities: { administerOrganization: boolean };
};
export type PlatformRole = "user" | "admin" | "super_admin";
export type Session = {
	geminiAvailable?: boolean;
	geminiKeyStorageEnabled?: boolean;
	actor: {
		id: string;
		email: string;
		name: string | null;
		photo: string | null;
		role: PlatformRole;
	};
	personalWorkspaceId: string;
	memberships: Membership[];
	profile: Profile | null;
	expiresAt: number;
};
export type Employee = {
	id: string;
	email: string;
	name: string | null;
	role: Role;
	status: "active" | "disabled";
	lastLoginAt: number | null;
	onboarded: number;
};
export type Administration = {
	employees: Employee[];
	invitations: Array<{ id: string; email: string; role: Role; expiresAt: number }>;
	audit: Array<{ id: string; action: string; targetId: string | null; createdAt: number }>;
	usage: { attempts: number; successful: number };
};
