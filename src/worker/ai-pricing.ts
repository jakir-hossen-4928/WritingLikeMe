export const dayMs = 86_400_000;
export const pricing = {
	version: "2026-12-12",
	source: "https://developers.cloudflare.com/workers-ai/platform/pricing/",
	model: "@cf/google/gemma-4-26b-a4b-it" as const,
	inputPerMillion: 9091,
	outputPerMillion: 27273,
	dailyFree: 10_000,
	dollarsPerThousand: 0.011,
	subscriptionFloor: 5,
};

export function utcDay(now: number) {
	return Math.floor(now / dayMs) * dayMs;
}

export function utcMonth(now: number, offset = 0) {
	const date = new Date(now);
	return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1);
}

// Store integer milli-Neurons so small requests are tracked conservatively without rounding each to a whole Neuron.
export function estimateMilliNeurons(input: number, output: number) {
	return Math.ceil((input * pricing.inputPerMillion + output * pricing.outputPerMillion) / 1000);
}

export function estimatedOverage(dayTotals: readonly number[]) {
	return (
		(dayTotals.reduce((sum, neurons) => sum + Math.max(0, neurons - pricing.dailyFree), 0) / 1000) *
		pricing.dollarsPerThousand
	);
}
