import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDocument } from "../src/lib/html-validation";

const baseUrl = new URL(process.env.BASE_URL ?? "http://localhost:3000");
const MAX_PAGES = 50;

const startPaths = [
	"/",
	"/posts",
	"/about",
	"/piko",
	"/tweets",
	"/admin/login",
	"/this-page-does-not-exist",
];

const skippedPrefixes = [
	"/api",
	"/admin",
	"/feed.xml",
	"/hue.css",
	"/icon.svg",
	"/_astro",
];

function shouldVisit(url: URL) {
	if (url.origin !== baseUrl.origin) return false;
	if (url.pathname === "/admin/login") return true;
	return !skippedPrefixes.some(
		(prefix) =>
			url.pathname === prefix || url.pathname.startsWith(`${prefix}/`),
	);
}

function linksIn(html: string, pageUrl: URL) {
	const links: URL[] = [];
	for (const [, href] of html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) {
		try {
			const url = new URL(href.replaceAll("&amp;", "&"), pageUrl);
			url.hash = "";
			links.push(url);
		} catch {
			continue;
		}
	}
	return links;
}

test("every crawled page is valid HTML", async (t) => {
	const queue = startPaths.map((path) => new URL(path, baseUrl));
	const seen = new Set(queue.map((url) => url.href));
	let visited = 0;

	while (queue.length && visited < MAX_PAGES) {
		const url = queue.shift()!;
		visited += 1;

		const response = await fetch(url);
		const contentType = response.headers.get("content-type") ?? "";
		if (!contentType.includes("text/html")) continue;
		const html = await response.text();

		for (const link of linksIn(html, url)) {
			if (shouldVisit(link) && !seen.has(link.href)) {
				seen.add(link.href);
				queue.push(link);
			}
		}

		await t.test(url.pathname + url.search, async () => {
			const errors = await validateDocument(html);
			assert.deepEqual(
				errors.map((e) => `${e.ruleId}: ${e.message} ${e.excerpt}`),
				[],
			);
		});
	}

	assert.ok(visited > startPaths.length, "the crawl found no links");
});
