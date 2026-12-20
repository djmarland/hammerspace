import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { optimizedImageFilenames, renderMarkdown } from "@/lib/markdown";

const ASSET = "https://assets.hammerspace.co.uk/uploaded/screenshot.png";

describe("optimizedImageFilenames", () => {
	it("lists each image on the assets host once", () => {
		const markdown = [
			`![One](${ASSET})`,
			`![Again](${ASSET} "Title")`,
			"![Other](https://example.com/other.png)",
			"[Link](https://assets.hammerspace.co.uk/uploaded/file.pdf)",
			"![Ref][ref]",
			"",
			"[ref]: https://assets.hammerspace.co.uk/uploaded/ref.jpg",
		].join("\n");
		assert.deepEqual(optimizedImageFilenames(markdown), [
			"screenshot.png",
			"ref.jpg",
		]);
	});
});

describe("renderMarkdown images", () => {
	it("gives optimised images their real size", () => {
		const html = renderMarkdown(`![Shot](${ASSET})`, {
			optimizeImages: true,
			imageDimensions: { "screenshot.png": { width: 400, height: 300 } },
		});
		assert.match(html, /srcset="[^"]*640w/);
		assert.match(
			html,
			/sizes="\(max-width: 56rem\) min\(400px, 100vw\), min\(400px, 67vw\)"/,
		);
		assert.match(html, /width="400" height="300"/);
	});

	it("leaves images of unknown size as they are", () => {
		const html = renderMarkdown(`![Shot](${ASSET})`, { optimizeImages: true });
		assert.equal(html, `<p><img src="${ASSET}" alt="Shot"></p>\n`);
	});
});
