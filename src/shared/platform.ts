import { z } from "zod";

export const platformSettings = z.strictObject({
	registration: z.boolean(),
	generation: z.boolean(),
	learning: z.boolean(),
	history: z.boolean(),
	workers_ai: z.boolean(),
	gemini: z.boolean(),
	maintenance: z.boolean(),
	free_protection: z.boolean(),
	day_neurons: z.number().int().min(1).max(10_000),
	month_budget_cents: z.number().int().min(0).max(10_000_000),
	workers_daily: z.number().int().min(0).max(100_000),
	gemini_daily: z.number().int().min(0).max(100_000),
	feature_daily: z.number().int().min(0).max(100_000),
	monthly_requests: z.number().int().min(0).max(100_000),
	daily_tokens: z.number().int().min(0).max(10_000_000),
	concurrent_requests: z.number().int().min(1).max(10),
	max_input: z.number().int().min(1).max(4000),
	max_output: z.number().int().min(32).max(1024),
	revision: z.number().int().nonnegative(),
});
export type PlatformSettings = z.infer<typeof platformSettings>;
