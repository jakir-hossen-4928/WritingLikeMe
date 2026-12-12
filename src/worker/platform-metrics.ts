import { estimatedOverage, dayMs, pricing, utcDay, utcMonth } from "./ai-pricing.ts";

const rollup = `COUNT(*) AS requests,
 COUNT(CASE WHEN status='succeeded' THEN 1 END) AS successful,
 COUNT(CASE WHEN status='failed' THEN 1 END) AS failed,
 COUNT(CASE WHEN status='cancelled' THEN 1 END) AS cancelled,
 AVG(duration_ms) AS latencyMs,AVG(first_token_ms) AS firstTokenMs,
 SUM(input_tokens) AS inputTokens,SUM(output_tokens) AS outputTokens,
 SUM(CASE WHEN provider='workers-ai' THEN COALESCE(estimated_neurons,reserved_neurons) ELSE 0 END)/1000.0 AS neurons,
 COUNT(CASE WHEN provider='workers-ai' AND estimated_neurons IS NULL THEN 1 END) AS unmeasured`;
type Daily = { day: number; neurons: number | null; requests: number; unmeasured: number };
export async function platformMetrics(
	db: D1Database,
	actor: string,
	start: number,
	end: number,
	now = Date.now(),
) {
	const guard =
		"EXISTS (SELECT 1 FROM users WHERE id=? AND status='active' AND deleted_at IS NULL AND platform_role IN ('admin','super_admin'))";
	const day = utcDay(now),
		month = utcMonth(now),
		lastMonth = utcMonth(now, -1);
	const range = "created_at>=? AND created_at<?";
	const breakdown = (column: "model" | "feature" | "provider" | "user_id") =>
		db
			.prepare(`
 SELECT ${column} AS label,${rollup} FROM ai_invocations WHERE ${range} AND ${guard}
 GROUP BY ${column} ORDER BY requests DESC LIMIT 50`)
			.bind(start, end, actor);
	const [
		accounts,
		generations,
		invocations,
		daily,
		models,
		features,
		providers,
		people,
		learning,
		languages,
		billing,
	] = await db.batch([
		db
			.prepare(`SELECT COUNT(CASE WHEN created_at>=? THEN 1 END) AS newToday,
   COUNT(CASE WHEN created_at>=? THEN 1 END) AS newMonth,
   COUNT(CASE WHEN last_login_at>=? OR EXISTS(SELECT 1 FROM operations WHERE user_id=u.id AND created_at>=?) THEN 1 END) AS activeToday,
   COUNT(CASE WHEN last_login_at>=? OR EXISTS(SELECT 1 FROM operations WHERE user_id=u.id AND created_at>=?) THEN 1 END) AS activeMonth
   FROM users u WHERE firebase_uid IS NOT NULL AND deleted_at IS NULL AND ${guard}`)
			.bind(day, month, day, day, month, month, actor),
		db
			.prepare(`SELECT COUNT(*) AS total, COUNT(CASE WHEN created_at>=? THEN 1 END) AS today,
   COUNT(CASE WHEN ${range} AND status='succeeded' THEN 1 END) AS successful,
   COUNT(CASE WHEN ${range} AND status='failed' THEN 1 END) AS failed,
   AVG(CASE WHEN ${range} AND completed_at IS NOT NULL THEN completed_at-created_at END) AS latencyMs
   FROM operations WHERE kind='generation' AND ${guard}`)
			.bind(day, start, end, start, end, start, end, actor),
		db
			.prepare(`SELECT ${rollup} FROM ai_invocations WHERE ${range} AND ${guard}`)
			.bind(start, end, actor),
		db
			.prepare(
				`SELECT (created_at/86400000)*86400000 AS day,${rollup} FROM ai_invocations WHERE ${range} AND ${guard} GROUP BY day ORDER BY day`,
			)
			.bind(start, end, actor),
		breakdown("model"),
		breakdown("feature"),
		breakdown("provider"),
		breakdown("user_id"),
		db
			.prepare(`SELECT
   (SELECT COUNT(*) FROM user_preferences WHERE learning_enabled=1) AS enabled,
   (SELECT COUNT(*) FROM user_preferences) AS profiles,
   COUNT(*) AS corrections, COUNT(CASE WHEN rule IS NOT NULL THEN 1 END) AS suggestions,
   COUNT(CASE WHEN status='accepted' THEN 1 END) AS accepted,
   COUNT(CASE WHEN status='rejected' THEN 1 END) AS rejected
   FROM learning_corrections WHERE ${range} AND ${guard}`)
			.bind(start, end, actor),
		db
			.prepare(
				`SELECT language,COUNT(*) AS corrections FROM learning_corrections WHERE ${range} AND ${guard} GROUP BY language`,
			)
			.bind(start, end, actor),
		db
			.prepare(
				`SELECT (created_at/86400000)*86400000 AS day,${rollup} FROM ai_invocations WHERE provider='workers-ai' AND created_at>=? AND ${guard} GROUP BY day ORDER BY day`,
			)
			.bind(lastMonth, actor),
	]);
	const dailyBilling = billing.results as Daily[];
	const current = dailyBilling.filter((row) => row.day >= month);
	const prior = dailyBilling.filter((row) => row.day < month);
	const today = current.find((row) => row.day === day);
	const monthly = estimatedOverage(current.map((row) => row.neurons ?? 0));
	const elapsed = (day - month) / dayMs + 1;
	return {
		start,
		end,
		checkedAt: now,
		resetAt: day + dayMs,
		accounts: accounts.results[0],
		generations: generations.results[0],
		invocations: invocations.results[0],
		daily: daily.results,
		models: models.results,
		features: features.results,
		providers: providers.results,
		people: people.results,
		learning: learning.results[0],
		languages: languages.results,
		billing: {
			source: "application-estimate",
			pricing,
			neuronsToday: today?.neurons ?? 0,
			unknownToday: today?.unmeasured ?? 0,
			freeRemainingToday: Math.max(0, pricing.dailyFree - (today?.neurons ?? 0)),
			overageToday: estimatedOverage([today?.neurons ?? 0]),
			overageMonth: monthly,
			overageLastMonth: estimatedOverage(prior.map((row) => row.neurons ?? 0)),
			grossCostToday: ((today?.neurons ?? 0) / 1000) * pricing.dollarsPerThousand,
			previousMonthNeurons: prior.reduce((sum, row) => sum + (row.neurons ?? 0), 0),
			projected: (monthly / elapsed) * ((utcMonth(now, 1) - month) / dayMs),
			days: dailyBilling.map((row) => ({
				...row,
				estimatedOverage: estimatedOverage([row.neurons ?? 0]),
			})),
		},
	};
}
