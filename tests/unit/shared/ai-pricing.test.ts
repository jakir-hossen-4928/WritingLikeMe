import { expect, it } from "vitest";
import {
	estimateMilliNeurons,
	estimatedOverage,
	utcDay,
	utcMonth,
} from "../../../src/worker/ai-pricing.ts";

it("prices the reviewed model using integer milli-Neurons", () => {
	expect(estimateMilliNeurons(1_000_000, 1_000_000)).toBe(36_364_000);
});
it("charges daily overage without carrying unused allocation into another day", () => {
	expect(estimatedOverage([1000, 11_000, 13_000])).toBeCloseTo(0.044);
});
it("uses UTC boundaries across midnight and month rollover", () => {
	const now = Date.parse("2026-12-31T23:59:59Z");
	expect(utcDay(now)).toBe(Date.UTC(2026, 11, 31));
	expect(utcDay(now + 1000)).toBe(Date.UTC(2027, 0, 1));
	expect(utcMonth(now, 1)).toBe(Date.UTC(2027, 0, 1));
});
