const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function expectedOrigin(
	requestUrl: string | URL,
	publicUrl: string | undefined,
): string {
	try {
		if (publicUrl) {
			return new URL(publicUrl).origin;
		}
	} catch {}
	return new URL(requestUrl).origin;
}

export function isOriginAllowed(
	method: string,
	originHeader: string | null,
	expected: string,
): boolean {
	if (SAFE_METHODS.has(method.toUpperCase())) {
		return true;
	}
	return originHeader !== null && originHeader === expected;
}
