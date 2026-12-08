import { describe, expect, it } from "vitest";
import { apiFailure, apiSuccess } from "../../../src/shared/api.ts";

describe("API envelopes", () => {
	it("wraps a success payload with its request ID", () => {
		const body = apiSuccess({ status: "ok" }, "request-1");
		expect(body).toEqual({ data: { status: "ok" }, requestId: "request-1" });
		expect(JSON.parse(JSON.stringify(body))).toEqual(body);
	});

	it("omits the fields map unless one is supplied", () => {
		const failure = apiFailure("NOT_FOUND", "Unknown API route.", "request-2");
		expect(failure).toEqual({
			error: { code: "NOT_FOUND", message: "Unknown API route." },
			requestId: "request-2",
		});
		expect("fields" in failure.error).toBe(false);
	});

	it("includes a fields map when validation details are supplied", () => {
		const failure = apiFailure("VALIDATION_ERROR", "Invalid body.", "request-3", {
			text: "is required",
		});
		expect(failure.error.fields).toEqual({ text: "is required" });
	});
});
