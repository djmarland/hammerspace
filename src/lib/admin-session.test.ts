import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
	ADMIN_SESSION_MAX_AGE_SECONDS,
	adminSessionCookieOptions,
	createAdminSessionToken,
	hasValidAdminSessionToken,
	parseAdminSessionToken,
} from "@/lib/admin-session";

const originalSecret = process.env.AUTH_JWT_SECRET;

beforeEach(() => {
	process.env.AUTH_JWT_SECRET = "test-secret";
});

afterEach(() => {
	if (originalSecret === undefined) {
		delete process.env.AUTH_JWT_SECRET;
	} else {
		process.env.AUTH_JWT_SECRET = originalSecret;
	}
});

describe("admin session token", () => {
	it("round-trips the user and bootstrap flag", () => {
		const token = createAdminSessionToken("user-1", true);
		const payload = parseAdminSessionToken(token);
		assert.equal(payload?.sub, "user-1");
		assert.equal(payload?.bootstrap, true);
		assert.equal(payload!.exp - payload!.iat, ADMIN_SESSION_MAX_AGE_SECONDS);
		assert.equal(hasValidAdminSessionToken(token), true);
	});

	it("rejects a missing or malformed token", () => {
		assert.equal(hasValidAdminSessionToken(undefined), false);
		assert.equal(hasValidAdminSessionToken(""), false);
		assert.equal(hasValidAdminSessionToken("a.b"), false);
	});

	it("rejects a tampered signature", () => {
		const [header, body, signature] = createAdminSessionToken(
			"user-1",
			false,
		).split(".");
		const flipped = signature.startsWith("A") ? "B" : "A";
		const tampered = `${header}.${body}.${flipped}${signature.slice(1)}`;
		assert.equal(hasValidAdminSessionToken(tampered), false);
	});

	it("rejects a tampered payload", () => {
		const [header, , signature] = createAdminSessionToken(
			"user-1",
			false,
		).split(".");
		const forged = Buffer.from(
			JSON.stringify({ sub: "admin", bootstrap: false, iat: 0, exp: 9e12 }),
		).toString("base64url");
		assert.equal(
			hasValidAdminSessionToken(`${header}.${forged}.${signature}`),
			false,
		);
	});

	it("rejects a token signed with another secret", () => {
		const token = createAdminSessionToken("user-1", false);
		process.env.AUTH_JWT_SECRET = "another-secret";
		assert.equal(hasValidAdminSessionToken(token), false);
	});

	it("rejects an expired token", (t) => {
		const token = createAdminSessionToken("user-1", false);
		const realNow = Date.now();
		t.mock.method(
			Date,
			"now",
			() => realNow + (ADMIN_SESSION_MAX_AGE_SECONDS + 1) * 1000,
		);
		assert.equal(hasValidAdminSessionToken(token), false);
	});
});

describe("adminSessionCookieOptions", () => {
	it("is httpOnly, lax and site-wide with the given max age", () => {
		const options = adminSessionCookieOptions(60);
		assert.equal(options.httpOnly, true);
		assert.equal(options.sameSite, "lax");
		assert.equal(options.path, "/");
		assert.equal(options.maxAge, 60);
	});
});
