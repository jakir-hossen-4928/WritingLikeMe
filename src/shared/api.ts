/**
 * Response envelopes and error codes from API.md §Conventions and
 * §Status and error codes. Shared by the Worker (which constructs them)
 * and the client (which parses them); contains no server configuration.
 */

export type ApiErrorCode =
	| "VALIDATION_ERROR"
	| "PROFILE_REQUIRED"
	| "UNSUPPORTED_LANGUAGE"
	| "AUTH_REQUIRED"
	| "INVALID_TOKEN"
	| "MEMBERSHIP_INACTIVE"
	| "FORBIDDEN"
	| "ORIGIN_DENIED"
	| "NOT_FOUND"
	| "REVISION_CONFLICT"
	| "IDEMPOTENCY_CONFLICT"
	| "RESULT_NOT_RETAINED"
	| "LAST_ADMIN"
	| "PAYLOAD_TOO_LARGE"
	| "INSUFFICIENT_SAMPLES"
	| "PROFILE_INVALIDATED"
	| "UNSAFE_OUTPUT"
	| "QUOTA_EXCEEDED"
	| "AI_UNAVAILABLE"
	| "SERVICE_UNAVAILABLE"
	| "AI_TIMEOUT";

export interface ApiSuccess<T> {
	readonly data: T;
	readonly requestId: string;
}

export interface ApiFailure {
	readonly error: {
		readonly code: ApiErrorCode;
		readonly message: string;
		readonly fields?: Record<string, string>;
	};
	readonly requestId: string;
}

export function apiSuccess<T>(data: T, requestId: string): ApiSuccess<T> {
	return { data, requestId };
}

export function apiFailure(
	code: ApiErrorCode,
	message: string,
	requestId: string,
	fields?: Record<string, string>,
): ApiFailure {
	return {
		error: fields === undefined ? { code, message } : { code, message, fields },
		requestId,
	};
}
