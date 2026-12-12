import { z } from "zod";
import type { IdentityEnv } from "./identity.ts";

const metricsResponse = z.object({
	data: z
		.object({
			viewer: z.object({
				accounts: z.array(
					z.object({
						workersInvocationsAdaptive: z.array(
							z.object({
								sum: z.object({
									requests: z.number().nonnegative(),
									errors: z.number().nonnegative(),
								}),
							}),
						),
					}),
				),
			}),
		})
		.optional(),
	errors: z.array(z.unknown()).nullable().optional(),
});

export async function cloudflareWorkerMetrics(env: IdentityEnv, now = Date.now()) {
	const account = env.CF_ANALYTICS_ACCOUNT_ID,
		token = env.CF_ANALYTICS_TOKEN;
	if (!account || !token || !env.APP_ORIGIN?.startsWith("https://") || !env.CF_ANALYTICS_SCRIPT)
		return { status: "not-configured" } as const;
	try {
		const result = await fetch("https://api.cloudflare.com/client/v4/graphql", {
			method: "POST",
			redirect: "error",
			signal: AbortSignal.timeout(3000),
			headers: { authorization: "Bearer " + token, "content-type": "application/json" },
			body: JSON.stringify({
				query: `query($account: string!,$worker: string!,$start: Time!,$end: Time!){
      viewer { accounts(filter:{accountTag:$account}){
        workersInvocationsAdaptive(limit:1,filter:{scriptName:$worker,datetime_geq:$start,datetime_leq:$end}){sum{requests errors}}
      } }
    }`,
				variables: {
					account,
					worker: env.CF_ANALYTICS_SCRIPT,
					start: new Date(now - 86_400_000).toISOString(),
					end: new Date(now).toISOString(),
				},
			}),
		});
		if (!result.ok) return { status: "unavailable" } as const;
		const parsed = metricsResponse.safeParse(await result.json());
		const sum =
			parsed.success && !parsed.data.errors?.length
				? parsed.data.data?.viewer.accounts[0]?.workersInvocationsAdaptive[0]?.sum
				: undefined;
		return sum
			? ({ status: "available", checkedAt: now, ...sum } as const)
			: ({ status: "unavailable" } as const);
	} catch {
		return { status: "unavailable" } as const;
	}
}
