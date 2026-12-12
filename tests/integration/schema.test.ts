import { applyD1Migrations } from "cloudflare:test";
import type { D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, expect, it } from "vitest";

declare namespace Cloudflare {
	interface Env {
		TEST_MIGRATIONS: D1Migration[];
	}
}

const db = env.DB;
const migrations = (env as typeof env & Cloudflare.Env).TEST_MIGRATIONS;
beforeAll(async () => {
	await applyD1Migrations(db, migrations.slice(0, 1));
	await db.batch([
		db.prepare(
			"INSERT INTO organizations (id, name, created_at) VALUES ('org-a', 'A', 1), ('org-b', 'B', 1)",
		),
		db.prepare(
			"INSERT INTO users (id, issuer, subject, email, created_at) VALUES ('writer', 'https://wlm-test.cloudflareaccess.com', 'sub-a', 'a@example.invalid', 1)",
		),
		db.prepare(
			"INSERT INTO memberships (org_id, user_id, role, created_at) VALUES ('org-a', 'writer', 'member', 1)",
		),
	]);
	await applyD1Migrations(db, migrations.slice(0, -1));
	await db.batch([
		db.prepare(
			"INSERT INTO operations (org_id,user_id,id,kind,idempotency_key,request_hmac,status,created_at) VALUES ('org-a','writer','legacy-draft','generation','legacy-draft','fixture','succeeded',1)",
		),
		db.prepare(
			"INSERT INTO saved_outputs (org_id,user_id,operation_id,text,source,created_at,expires_at) VALUES ('org-a','writer','legacy-draft','Older output','generated',1,2)",
		),
	]);
	await applyD1Migrations(db, migrations);
});

it("tracks migrations and reapplies without replacing existing data", async () => {
	await applyD1Migrations(db, migrations);
	expect(await db.prepare("SELECT COUNT(*) AS count FROM d1_migrations").first("count")).toBe(
		migrations.length,
	);
	expect(await db.prepare("SELECT COUNT(*) AS count FROM organizations").first("count")).toBe(2);
	expect(
		await db
			.prepare("SELECT text, input_text FROM saved_outputs WHERE operation_id='legacy-draft'")
			.first(),
	).toEqual({ text: "Older output", input_text: null });
});

it("requires membership in the sample's own organization", async () => {
	const insert = db.prepare(
		"INSERT INTO writing_samples (org_id, user_id, id, language, mode, text, approved_at, created_at) VALUES (?, 'writer', 'sample', 'en', 'general', 'Synthetic sample', 1, 1)",
	);
	await expect(insert.bind("org-b").run()).rejects.toThrow("FOREIGN KEY constraint failed");
	expect((await insert.bind("org-a").run()).success).toBe(true);
});

it("rejects incomplete profile provenance on a generation operation", async () => {
	const insert = db.prepare(
		"INSERT INTO operations (org_id, user_id, id, kind, idempotency_key, request_hmac, status, created_at, profile_version_id) VALUES ('org-a', 'writer', 'op-id', 'generation', 'idempotency', 'test-hmac', 'pending', 1, 'version-a')",
	);
	await expect(insert.run()).rejects.toThrow("CHECK constraint failed");
});
