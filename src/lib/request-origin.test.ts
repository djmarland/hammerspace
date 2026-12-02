import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { expectedOrigin, isOriginAllowed } from "@/lib/request-origin";

const expected = "https://example.com";

describe("isOriginAllowed", () => {
	it("rejects a POST with no Origin header", () => {
		assert.equal(isOriginAllowed("POST", null, expected), false);
	});

	it("rejects an Origin that does not match", () => {
		assert.equal(
			isOriginAllowed("POST", "https://evil.example", expected),
			false,
		);
		assert.equal(
			isOriginAllowed("POST", "http://example.com", expected),
			false,
		);
		assert.equal(isOriginAllowed("POST", "null", expected), false);
	});

	it("allows a matching Origin", () => {
		assert.equal(isOriginAllowed("POST", expected, expected), true);
		assert.equal(isOriginAllowed("DELETE", expected, expected), true);
	});

	it("allows GET, HEAD and OPTIONS without an Origin", () => {
		for (const method of ["GET", "HEAD", "OPTIONS", "get"]) {
			assert.equal(isOriginAllowed(method, null, expected), true);
		}
	});

	it("does not treat an empty Origin header as a match", () => {
		assert.equal(isOriginAllowed("PUT", "", expected), false);
	});
});

describe("expectedOrigin", () => {
	it("prefers the configured public URL over the request URL", () => {
		assert.equal(
			expectedOrigin("http://127.0.0.1:4321/api/x", "https://example.com/app"),
			"https://example.com",
		);
	});

	it("falls back to the request URL when nothing is configured", () => {
		assert.equal(
			expectedOrigin("http://localhost:4321/api/x", undefined),
			"http://localhost:4321",
		);
	});

	it("falls back to the request URL when the configured URL is malformed", () => {
		assert.equal(
			expectedOrigin("http://localhost:4321/api/x", "not a url"),
			"http://localhost:4321",
		);
	});
});
