export function isLocalPreview(url: URL, builtForDevelopment: boolean) {
	return (
		builtForDevelopment &&
		url.protocol === "http:" &&
		["127.0.0.1", "[::1]", "localhost"].includes(url.hostname)
	);
}
export function matchesAppOrigin(url: URL, origin?: string) {
	return url.protocol === "https:" && url.origin === origin;
}
