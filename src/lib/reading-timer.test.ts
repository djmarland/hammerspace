import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	calculateReadingMinutes,
	calculateWordsPerMinute,
	formatDuration,
	normalizeWordsPerMinute,
} from "./reading-timer.ts";

describe("calculateReadingMinutes", () => {
	it("rounds up", () => {
		assert.equal(calculateReadingMinutes(201, 200), 2);
		assert.equal(calculateReadingMinutes(400, 200), 2);
	});
	it("is never less than one minute", () => {
		assert.equal(calculateReadingMinutes(0, 200), 1);
		assert.equal(calculateReadingMinutes(10, 500), 1);
	});
	it("follows the reading speed", () => {
		assert.equal(calculateReadingMinutes(1000, 100), 10);
		assert.equal(calculateReadingMinutes(1000, 250), 4);
	});
});

describe("calculateWordsPerMinute", () => {
	it("derives wpm from elapsed time", () => {
		assert.equal(calculateWordsPerMinute(600, 180000), 200);
		assert.equal(calculateWordsPerMinute(1000, 30000), 2000);
	});
	it("returns 0 when no time elapsed", () => {
		assert.equal(calculateWordsPerMinute(600, 0), 0);
	});
	it("is at least 1", () => {
		assert.equal(calculateWordsPerMinute(1, 3600000), 1);
	});
});

describe("normalizeWordsPerMinute", () => {
	it("rounds and clamps", () => {
		assert.equal(normalizeWordsPerMinute(212.6), 213);
		assert.equal(normalizeWordsPerMinute(0), 1);
		assert.equal(normalizeWordsPerMinute(-5), 1);
	});
	it("falls back for non-finite values", () => {
		assert.equal(normalizeWordsPerMinute(Number.NaN), 200);
		assert.equal(normalizeWordsPerMinute(Number.NaN, 300), 300);
	});
});

describe("formatDuration", () => {
	it("formats as hh:mm:ss", () => {
		assert.equal(formatDuration(0), "00:00:00");
		assert.equal(formatDuration(65000), "00:01:05");
		assert.equal(formatDuration(3723000), "01:02:03");
	});
	it("clamps negatives", () => {
		assert.equal(formatDuration(-10), "00:00:00");
	});
});
