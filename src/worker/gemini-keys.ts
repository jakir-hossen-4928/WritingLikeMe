import type { IdentityEnv } from "./identity.ts";

const encoder = new TextEncoder();
const decode = (value: string) =>
	Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
const encode = (value: Uint8Array) => btoa(String.fromCharCode(...value));

async function encryptionKey(secret: string) {
	const bytes = decode(secret);
	if (bytes.length !== 32) throw new Error("Invalid Gemini key encryption secret");
	return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function hasGeminiKey(db: D1Database, userId: string) {
	return Boolean(
		await db.prepare("SELECT 1 FROM personal_gemini_keys WHERE user_id=?").bind(userId).first(),
	);
}

export async function storeGeminiKey(
	db: D1Database,
	userId: string,
	secret: string,
	apiKey: string,
) {
	const key = await encryptionKey(secret);
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const encrypted = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv, additionalData: encoder.encode(userId) },
		key,
		encoder.encode(apiKey),
	);
	const result = await db
		.prepare(`INSERT INTO personal_gemini_keys(user_id,ciphertext,nonce)
			SELECT ?,?,? FROM users WHERE id=? AND status='active' AND deleted_at IS NULL
			ON CONFLICT(user_id) DO UPDATE SET ciphertext=excluded.ciphertext,nonce=excluded.nonce`)
		.bind(userId, encode(new Uint8Array(encrypted)), encode(iv), userId)
		.run();
	return result.meta.changes > 0;
}

export async function readGeminiKey(env: IdentityEnv, userId: string) {
	if (!env.GEMINI_KEY_ENCRYPTION_SECRET) return undefined;
	const saved = await env.DB.prepare(
		"SELECT ciphertext,nonce FROM personal_gemini_keys WHERE user_id=?",
	)
		.bind(userId)
		.first<{ ciphertext: string; nonce: string }>();
	if (!saved) return undefined;
	const decrypted = await crypto.subtle.decrypt(
		{ name: "AES-GCM", iv: decode(saved.nonce), additionalData: encoder.encode(userId) },
		await encryptionKey(env.GEMINI_KEY_ENCRYPTION_SECRET),
		decode(saved.ciphertext),
	);
	return new TextDecoder().decode(decrypted);
}
