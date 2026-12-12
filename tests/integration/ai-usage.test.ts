import { cloudflareWorkerMetrics } from "../../src/worker/cloudflare-metrics.ts";
import { applyD1Migrations } from "cloudflare:test";
import type { D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeAll, expect, it, vi } from "vitest";
import { reserveInvocation, providerUsage } from "../../src/worker/ai-usage.ts";
import { pricing } from "../../src/worker/ai-pricing.ts";

const db = env.DB;
beforeAll(async () => {
	const { TEST_MIGRATIONS } = env as typeof env & { TEST_MIGRATIONS: D1Migration[] };
	await applyD1Migrations(db, TEST_MIGRATIONS);
	await db
		.prepare(
			"INSERT INTO users(id,issuer,subject,email,created_at,status) VALUES ('meter','fixture','meter','meter@example.invalid',1,'active')",
		)
		.run();
});
const fixture = {
	userId: "meter",
	provider: "workers-ai" as const,
	model: pricing.model,
	feature: "translate",
	inputBytes: 200,
	outputLimit: 450,
};
const reserve = () => reserveInvocation(db, { ...fixture, requestId: crypto.randomUUID() });

it("atomically reserves free protection budget and reconciles metered and cancelled inference once", async () => {
	await db
		.prepare("UPDATE platform_settings SET free_protection=1,day_neurons=20 WHERE id=1")
		.run();
	const calls = await Promise.all([reserve(), reserve()]);
	const reserved = calls.filter((call) => call !== null);
	expect(reserved).toHaveLength(1);
	await reserved[0]?.settle("succeeded", { input: 100, output: 25 }, 7);
	await reserved[0]?.settle("failed", { input: 1, output: 1 });
	const second = await reserve();
	expect(second).not.toBeNull();
	await second?.settle("cancelled");
	expect(await reserve()).toBeNull();
	const rows = await db
		.prepare(
			"SELECT status,input_tokens,output_tokens,first_token_ms,estimated_neurons,reserved_neurons FROM ai_invocations ORDER BY CASE WHEN status='succeeded' THEN 0 ELSE 1 END",
		)
		.all();
	expect(rows.results).toMatchObject([
		{ status: "succeeded", input_tokens: 100, output_tokens: 25, first_token_ms: 7 },
		{ status: "cancelled", estimated_neurons: null },
	]);
	expect(rows.results).toHaveLength(2);
	const gemini = await reserveInvocation(db, {
		...fixture,
		provider: "gemini",
		model: "gemini-3.5-flash-lite",
		requestId: crypto.randomUUID(),
	});
	expect(gemini).not.toBeNull();
	await gemini?.settle("succeeded", { input: 100, output: 25 });
	expect(
		await db
			.prepare("SELECT reserved_neurons FROM ai_invocations WHERE provider='gemini'")
			.first("reserved_neurons"),
	).toBe(0);
	await db.prepare("UPDATE platform_settings SET gemini=0 WHERE id=1").run();
	expect(
		await reserveInvocation(db, {
			...fixture,
			provider: "gemini",
			model: "gemini-3.5-flash-lite",
			requestId: crypto.randomUUID(),
		}),
	).toBeNull();
	expect(
		await reserveInvocation(db, {
			...fixture,
			model: "unknown-paid-model",
			requestId: crypto.randomUUID(),
		}),
	).toBeNull();
});
it("reads token metadata from both adapters without persisting provider content", () => {
	expect(
		providerUsage({
			usage: { prompt_tokens: 43, completion_tokens: 32 },
			response: "synthetic text",
		}),
	).toEqual({ input: 43, output: 32 });
	expect(
		providerUsage({
			usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 19, thoughtsTokenCount: 2 },
		}),
	).toEqual({ input: 8, output: 21 });
});

it("enforces the monthly gross cap and provider and feature limits before inference", async () => {
	await db.prepare("DELETE FROM ai_invocations WHERE user_id='meter'").run();
	await db
		.prepare(
			"UPDATE platform_settings SET free_protection=0,month_budget_cents=1,workers_daily=0,feature_daily=0 WHERE id=1",
		)
		.run();
	const costly = { ...fixture, inputBytes: 100_000, requestId: crypto.randomUUID() };
	expect(await reserveInvocation(db, costly)).toBeNull();
	await db
		.prepare("UPDATE platform_settings SET month_budget_cents=0,workers_daily=1 WHERE id=1")
		.run();
	const first = await reserve();
	expect(first).not.toBeNull();
	await first?.settle("succeeded", { input: 100, output: 30 });
	expect(await reserve()).toBeNull();
	await db.prepare("UPDATE platform_settings SET workers_daily=0,feature_daily=1 WHERE id=1").run();
	expect(await reserve()).toBeNull();
	expect(
		await reserveInvocation(db, { ...fixture, feature: "rewrite", requestId: crypto.randomUUID() }),
	).not.toBeNull();
});

it("reports GraphQL permission and response errors as unavailable", async () => {
	const fixtureEnv = {
		DB: db,
		APP_ORIGIN: "https://fixture.example.invalid",
		CF_ANALYTICS_SCRIPT: "writing-fixture",
		CF_ANALYTICS_ACCOUNT_ID: "fixture",
		CF_ANALYTICS_TOKEN: "synthetic",
	};
	for (const response of [
		new Response("", { status: 403 }),
		Response.json({ data: null, errors: [{ message: "No access" }] }),
	]) {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => response),
		);
		try {
			expect(await cloudflareWorkerMetrics(fixtureEnv)).toEqual({ status: "unavailable" });
		} finally {
			vi.unstubAllGlobals();
		}
	}
});
