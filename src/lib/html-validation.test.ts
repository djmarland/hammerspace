import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { renderMarkdown } from "@/lib/markdown";
import { validateDocument, validatePostContent } from "@/lib/html-validation";

const kitchenSink = readFileSync(
	path.join(process.cwd(), "tests/fixtures/kitchen-sink.md"),
	"utf8",
);

function asDocument(body: string) {
	return `<!doctype html><html lang="en"><head><title>x</title></head><body><main><article>${body}</article></main></body></html>`;
}

describe("validatePostContent", () => {
	it("accepts every renderer feature", async () => {
		assert.deepEqual(await validatePostContent(kitchenSink), []);
	});

	it("reports a stray end tag with an excerpt", async () => {
		const errors = await validatePostContent("Hello\n\n</div>");
		assert.ok(errors.length > 0);
		assert.ok(
			errors.some((error) => error.excerpt.includes("</div>")),
			JSON.stringify(errors),
		);
	});

	it("reports an <li> outside a list with an excerpt", async () => {
		const errors = await validatePostContent("<li>Orphan</li>");
		assert.ok(
			errors.some(
				(error) =>
					error.ruleId === "element-permitted-parent" &&
					error.excerpt === "<li>",
			),
			JSON.stringify(errors),
		);
	});
});

describe("renderMarkdown options stay valid", () => {
	const variants = {
		"headingOffset: 1": { headingOffset: 1 },
		'headingLinkBase: "/posts/x"': { headingLinkBase: "/posts/x" },
		optimizeImages: { optimizeImages: true },
	};

	for (const [name, options] of Object.entries(variants)) {
		it(name, async () => {
			const html = asDocument(renderMarkdown(kitchenSink, options));
			assert.deepEqual(await validateDocument(html), []);
		});
	}
});
