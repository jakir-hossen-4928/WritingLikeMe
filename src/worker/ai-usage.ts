import { platformSettings, type PlatformSettings } from "../shared/platform.ts";
import { dayMs, estimateMilliNeurons, pricing, utcDay, utcMonth } from "./ai-pricing.ts";

type Provider = "workers-ai" | "gemini";
export type Usage = { input?: number; output?: number };
type Settle = "succeeded" | "failed" | "cancelled";
const flags = [
	"registration",
	"generation",
	"learning",
	"history",
	"workers_ai",
	"gemini",
	"maintenance",
	"free_protection",
] as const;

export async function readPlatformSettings(db: D1Database) {
	const row = await db
		.prepare(
			"SELECT registration,generation,learning,history,workers_ai,gemini,maintenance,free_protection,day_neurons,month_budget_cents,workers_daily,gemini_daily,feature_daily,monthly_requests,daily_tokens,concurrent_requests,max_input,max_output,revision FROM platform_settings WHERE id=1",
		)
		.first<
			Omit<PlatformSettings, (typeof flags)[number]> & Record<(typeof flags)[number], number>
		>();
	if (!row) throw new Error("Platform settings unavailable");
	return platformSettings.parse({
		...row,
		...Object.fromEntries(flags.map((flag) => [flag, Boolean(row[flag])])),
	});
}

const tokenValue = (value: unknown) =>
	typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 10_000_000
		? value
		: undefined;
export function providerUsage(response: unknown): Usage {
	if (!response || typeof response !== "object") return {};
	const data = response as {
		usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
		usageMetadata?: {
			promptTokenCount?: unknown;
			candidatesTokenCount?: unknown;
			thoughtsTokenCount?: unknown;
		};
	};
	const output = tokenValue(
		data.usage?.completion_tokens ?? data.usageMetadata?.candidatesTokenCount,
	);
	const input = tokenValue(data.usage?.prompt_tokens ?? data.usageMetadata?.promptTokenCount);
	return {
		...(input === undefined ? {} : { input }),
		...(output === undefined
			? {}
			: { output: output + (tokenValue(data.usageMetadata?.thoughtsTokenCount) ?? 0) }),
	};
}

export async function reserveInvocation(
	db: D1Database,
	data: {
		requestId: string;
		userId: string;
		provider: Provider;
		model: string;
		feature: string;
		inputBytes: number;
		outputLimit: number;
	},
) {
	const { provider, userId } = data;
	const now = Date.now();
	const day = utcDay(now);
	const month = utcMonth(now);
	const id = crypto.randomUUID();
	const platformFunded = provider === "workers-ai";
	const inputCeiling = data.inputBytes + 256;
	const tokens = inputCeiling + data.outputLimit;
	const neurons = platformFunded ? estimateMilliNeurons(inputCeiling, data.outputLimit) : 0;
	// The INSERT predicate and reservation are one SQLite write. Pending and ambiguous calls remain charged at the reservation.
	const result = await db
		.prepare(`INSERT INTO ai_invocations
 (id,request_id,user_id,provider,model,feature,created_at,status,reserved_tokens,reserved_neurons,pricing_version)
 SELECT ?,?,?,?,?,?,?,'in_flight',?,?,? FROM platform_settings s WHERE s.id=1
 AND s.maintenance=0 AND s.generation=1
 AND CASE WHEN ?='workers-ai' THEN s.workers_ai=1 ELSE s.gemini=1 END
 AND (?!='learning' OR s.learning=1)
 AND (?<>'workers-ai' OR ?=?)
 AND ?<=s.max_output
 AND EXISTS (SELECT 1 FROM users u WHERE u.id=? AND u.status='active' AND u.deleted_at IS NULL)
 AND (SELECT COUNT(*) FROM ai_invocations WHERE user_id=? AND status='in_flight' AND created_at>=?)<s.concurrent_requests
 AND (CASE WHEN ?='workers-ai' THEN s.workers_daily ELSE s.gemini_daily END=0 OR
  (SELECT COUNT(*) FROM ai_invocations WHERE provider=? AND created_at>=?)<CASE WHEN ?='workers-ai' THEN s.workers_daily ELSE s.gemini_daily END)
 AND (s.feature_daily=0 OR (SELECT COUNT(*) FROM ai_invocations WHERE feature=? AND user_id=? AND created_at>=?)<s.feature_daily)
 AND (s.monthly_requests=0 OR (SELECT COUNT(*) FROM ai_invocations WHERE user_id=? AND created_at>=?)<s.monthly_requests)
 AND (s.daily_tokens=0 OR ? + COALESCE((SELECT SUM(CASE WHEN input_tokens IS NULL OR output_tokens IS NULL THEN reserved_tokens ELSE input_tokens+output_tokens END) FROM ai_invocations WHERE user_id=? AND created_at>=?),0)<=s.daily_tokens)
 AND (?='gemini' OR (
   (s.free_protection=0 OR ?+COALESCE((SELECT SUM(COALESCE(estimated_neurons,reserved_neurons)) FROM ai_invocations WHERE provider='workers-ai' AND created_at>=?),0)<=s.day_neurons*1000)
   AND (s.month_budget_cents=0 OR ?+COALESCE((SELECT SUM(COALESCE(estimated_neurons,reserved_neurons)) FROM ai_invocations WHERE provider='workers-ai' AND created_at>=?),0)<=CAST(s.month_budget_cents*10000.0/? AS INTEGER))
 ))`)
		.bind(
			id,
			data.requestId,
			userId,
			provider,
			data.model,
			data.feature,
			now,
			tokens,
			neurons,
			platformFunded ? pricing.version : null,
			provider,
			data.feature,
			provider,
			data.model,
			pricing.model,
			data.outputLimit,
			userId,
			userId,
			now - 180000,
			provider,
			provider,
			day,
			provider,
			data.feature,
			userId,
			day,
			userId,
			month,
			tokens,
			userId,
			day,
			provider,
			neurons,
			day,
			neurons,
			month,
			pricing.dollarsPerThousand,
		)
		.run();
	if (!result.meta.changes) return null;
	return {
		settle: async (status: Settle, usage: Usage = {}, firstTokenMs?: number) => {
			const input = tokenValue(usage.input),
				output = tokenValue(usage.output);
			const measured =
				platformFunded && input !== undefined && output !== undefined
					? estimateMilliNeurons(input, output)
					: null;
			await db
				.prepare(
					`UPDATE ai_invocations SET status=?,input_tokens=?,output_tokens=?,estimated_neurons=?,duration_ms=?,first_token_ms=? WHERE id=? AND status='in_flight'`,
				)
				.bind(
					status,
					input ?? null,
					output ?? null,
					measured,
					Date.now() - now,
					firstTokenMs ?? null,
					id,
				)
				.run();
		},
	};
}

export async function personalQuota(db: D1Database, userId: string, now = Date.now()) {
	const start = utcDay(now);
	const result = await db
		.prepare(`SELECT daily_generation_limit AS dailyLimit,
 (SELECT COUNT(*) FROM operations WHERE user_id=users.id AND kind='generation' AND created_at>=?) AS requests,
 (SELECT COUNT(*) FROM operations WHERE user_id=users.id AND kind='generation' AND created_at>=? AND status='succeeded') AS completed
 FROM users WHERE id=? AND status='active'`)
		.bind(start, start, userId)
		.first<{ dailyLimit: number; requests: number; completed: number }>();
	return (
		result && {
			...result,
			remaining: Math.max(0, result.dailyLimit - result.requests),
			resetAt: start + dayMs,
		}
	);
}
