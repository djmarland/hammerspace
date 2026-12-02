import crypto from "crypto";

export const ADMIN_AUTH_COOKIE = "admin_session";
export const ADMIN_SESSION_MAX_AGE_SECONDS = 18 * 60 * 60;

export interface AdminSessionPayload {
	sub: string;
	bootstrap: boolean;
	iat: number;
	exp: number;
}

export interface AdminSessionUser {
	userId: string;
	name: string | null;
	hasPasskey: boolean;
	bootstrap: boolean;
	loginTokenHash: string | null;
}

export function adminSessionCookieOptions(maxAge: number) {
	return {
		httpOnly: true,
		sameSite: "lax" as const,
		secure: process.env.NODE_ENV === "production",
		maxAge,
		path: "/",
	};
}

function getJwtSecret(): string {
	const secret = process.env.AUTH_JWT_SECRET ?? process.env.AUTH_SECRET;
	if (!secret) {
		throw new Error("Missing AUTH_JWT_SECRET (or AUTH_SECRET)");
	}
	return secret;
}

function base64urlEncode(value: string | Buffer): string {
	return Buffer.from(value).toString("base64url");
}

function base64urlDecodeToString(value: string): string {
	return Buffer.from(value, "base64url").toString("utf-8");
}

function createSignature(data: string): string {
	return crypto
		.createHmac("sha256", getJwtSecret())
		.update(data)
		.digest("base64url");
}

export function parseAdminSessionToken(
	token: string | undefined,
): AdminSessionPayload | null {
	if (!token) {
		return null;
	}

	const parts = token.split(".");
	if (parts.length !== 3) {
		return null;
	}

	const [headerPart, payloadPart, signaturePart] = parts;
	const signedData = `${headerPart}.${payloadPart}`;
	const expectedSignature = createSignature(signedData);
	const signatureBuffer = Buffer.from(signaturePart);
	const expectedBuffer = Buffer.from(expectedSignature);

	if (signatureBuffer.length !== expectedBuffer.length) {
		return null;
	}

	if (!crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
		return null;
	}

	try {
		const header = JSON.parse(base64urlDecodeToString(headerPart)) as {
			alg?: string;
			typ?: string;
		};
		if (header.alg !== "HS256" || header.typ !== "JWT") {
			return null;
		}

		const payload = JSON.parse(
			base64urlDecodeToString(payloadPart),
		) as AdminSessionPayload;
		if (
			!payload.sub ||
			typeof payload.exp !== "number" ||
			typeof payload.iat !== "number"
		) {
			return null;
		}
		if (payload.exp <= Math.floor(Date.now() / 1000)) {
			return null;
		}
		return payload;
	} catch {
		return null;
	}
}

export function hasValidAdminSessionToken(token: string | undefined): boolean {
	return parseAdminSessionToken(token) !== null;
}

export function createAdminSessionToken(
	userId: string,
	bootstrap: boolean,
): string {
	const now = Math.floor(Date.now() / 1000);
	const payload: AdminSessionPayload = {
		sub: userId,
		bootstrap,
		iat: now,
		exp: now + ADMIN_SESSION_MAX_AGE_SECONDS,
	};

	const header = base64urlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const body = base64urlEncode(JSON.stringify(payload));
	const signature = createSignature(`${header}.${body}`);
	return `${header}.${body}.${signature}`;
}

export async function getAdminSessionUserFromToken(
	token: string | undefined,
): Promise<AdminSessionUser | null> {
	const payload = parseAdminSessionToken(token);
	if (!payload) {
		return null;
	}

	const { prisma } = await import("@/lib/db");
	const user = await prisma.user.findUnique({
		where: { id: payload.sub },
		select: {
			id: true,
			name: true,
			loginTokenHash: true,
			credentials: {
				select: { credentialId: true },
			},
		},
	});

	if (!user) {
		return null;
	}

	return {
		userId: user.id,
		name: user.name,
		hasPasskey: user.credentials.length > 0,
		bootstrap: payload.bootstrap,
		loginTokenHash: user.loginTokenHash,
	};
}
