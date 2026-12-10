import { apiFailure, apiSuccess } from "../shared/api.ts";
import type { ApiErrorCode } from "../shared/api.ts";

export const securityHeaders = {
	"cache-control": "private, no-store",
	"x-content-type-options": "nosniff",
	"x-frame-options": "DENY",
	"referrer-policy": "no-referrer",
	"permissions-policy": "camera=(), microphone=(), geolocation=()",
};

export function success<T>(data: T, id: string, status = 200) {
	return Response.json(apiSuccess(data, id), {
		status,
		headers: { ...securityHeaders, "cache-control": "no-store" },
	});
}

export function failure(code: ApiErrorCode, message: string, id: string, status: number) {
	return Response.json(apiFailure(code, message, id), {
		status,
		headers: {
			...securityHeaders,
			"cache-control": "no-store",
			...(status === 429 ? { "retry-after": "60" } : {}),
		},
	});
}

export async function readJson(
	request: Request,
): Promise<{ value: unknown } | { error: "VALIDATION_ERROR" | "PAYLOAD_TOO_LARGE" }> {
	if (
		!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "") ||
		!request.body
	)
		return { error: "VALIDATION_ERROR" };
	const stream = request.body.getReader();
	const decoder = new TextDecoder("utf-8", { fatal: true });
	let total = 0;
	let text = "";
	try {
		for (;;) {
			const { value, done } = await stream.read();
			if (done) break;
			total += value.byteLength;
			if (total > 16_384) {
				await stream.cancel();
				return { error: "PAYLOAD_TOO_LARGE" };
			}
			text += decoder.decode(value, { stream: true });
		}
		return { value: JSON.parse(text + decoder.decode()) as unknown };
	} catch {
		await stream.cancel().catch(() => {});
		return { error: "VALIDATION_ERROR" };
	}
}
