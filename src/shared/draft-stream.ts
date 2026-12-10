export const draftStreamType = "application/x-ndjson";

export type DraftStreamEvent =
	| { preview: string }
	| { finalizing: true }
	| { message: string; saved: boolean }
	| { error: "AI_UNAVAILABLE" | "FORBIDDEN" };

export async function* streamLines(reader: ReadableStreamDefaultReader<Uint8Array>) {
	const decoder = new TextDecoder();
	let pending = "";
	for (;;) {
		const { value, done } = await reader.read();
		pending += decoder.decode(value, { stream: !done });
		let end = pending.indexOf("\n");
		while (end !== -1) {
			yield pending.slice(0, end).trimEnd();
			pending = pending.slice(end + 1);
			end = pending.indexOf("\n");
		}
		if (pending.length > 131_072) throw new Error("Stream frame is too large");
		if (done) {
			if (pending) yield pending.trimEnd();
			return;
		}
	}
}
