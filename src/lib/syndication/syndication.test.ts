import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import {
	blueskyWebUrl,
	buildLinkPostRecord,
	postLinkToBluesky,
} from "@/lib/syndication/bluesky";
import { postLinkToMastodon } from "@/lib/syndication/mastodon";

const card = {
	url: "https://example.com/posts/héllo-12-2026",
	title: "Hello",
	description: "A summary",
	imageUrl: null,
};

function jsonResponse(body: unknown, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

afterEach(() => {
	mock.restoreAll();
});

describe("buildLinkPostRecord", () => {
	it("makes the whole text a link facet, counted in UTF-8 bytes", () => {
		const record = buildLinkPostRecord(card, new Date("2026-12-16T12:00:00Z"));
		assert.equal(record.text, card.url);
		assert.deepEqual(record.facets[0].index, {
			byteStart: 0,
			byteEnd: card.url.length + 1,
		});
		assert.equal(record.facets[0].features[0].uri, card.url);
		assert.equal(record.createdAt, "2026-12-16T12:00:00.000Z");
	});

	it("adds a link card, with the thumbnail only when there is one", () => {
		const without = buildLinkPostRecord(card, new Date());
		assert.deepEqual(without.embed.external, {
			uri: card.url,
			title: "Hello",
			description: "A summary",
		});

		const thumb = { $type: "blob", size: 10 };
		const withThumb = buildLinkPostRecord(card, new Date(), thumb);
		assert.deepEqual(
			(withThumb.embed.external as { thumb?: unknown }).thumb,
			thumb,
		);
	});
});

describe("blueskyWebUrl", () => {
	it("turns an at:// URI into a bsky.app link", () => {
		assert.equal(
			blueskyWebUrl("at://did:plc:abc/app.bsky.feed.post/3kxyz", "me.example"),
			"https://bsky.app/profile/me.example/post/3kxyz",
		);
	});
});

describe("postLinkToMastodon", () => {
	const config = { url: "https://mastodon.example", accessToken: "token" };

	it("posts just the link and returns the status URL", async () => {
		const fetchMock = mock.method(globalThis, "fetch", async () =>
			jsonResponse({ url: "https://mastodon.example/@me/1" }),
		);

		const url = await postLinkToMastodon(config, card.url, "post-id");

		assert.equal(url, "https://mastodon.example/@me/1");
		const [requestUrl, init] = fetchMock.mock.calls[0].arguments as [
			string,
			RequestInit,
		];
		assert.equal(requestUrl, "https://mastodon.example/api/v1/statuses");
		const headers = init.headers as Record<string, string>;
		assert.equal(headers.Authorization, "Bearer token");
		assert.equal(headers["Idempotency-Key"], "post-id");
		assert.deepEqual(JSON.parse(init.body as string), {
			status: card.url,
			visibility: "public",
		});
	});

	it("throws with the status when Mastodon refuses", async () => {
		mock.method(globalThis, "fetch", async () =>
			jsonResponse({ error: "nope" }, 401),
		);
		await assert.rejects(
			postLinkToMastodon(config, card.url, "post-id"),
			/Mastodon returned 401/,
		);
	});
});

describe("postLinkToBluesky", () => {
	const config = {
		service: "https://pds.example",
		identifier: "me.example",
		appPassword: "app-password",
	};

	it("logs in, creates the post and returns its bsky.app URL", async () => {
		const fetchMock = mock.method(globalThis, "fetch", async (url: string) => {
			if (url.endsWith("createSession")) {
				return jsonResponse({
					accessJwt: "jwt",
					did: "did:plc:abc",
					handle: "me.example",
				});
			}
			return jsonResponse({
				uri: "at://did:plc:abc/app.bsky.feed.post/3kxyz",
				cid: "cid",
			});
		});

		const url = await postLinkToBluesky(config, card);

		assert.equal(url, "https://bsky.app/profile/me.example/post/3kxyz");
		const [createUrl, init] = fetchMock.mock.calls[1].arguments as [
			string,
			RequestInit,
		];
		assert.equal(
			createUrl,
			"https://pds.example/xrpc/com.atproto.repo.createRecord",
		);
		const body = JSON.parse(init.body as string);
		assert.equal(body.repo, "did:plc:abc");
		assert.equal(body.record.text, card.url);
	});

	it("still posts when the thumbnail can't be fetched", async () => {
		mock.method(console, "warn", () => {});
		const fetchMock = mock.method(globalThis, "fetch", async (url: string) => {
			if (url.endsWith("createSession")) {
				return jsonResponse({
					accessJwt: "jwt",
					did: "did:plc:abc",
					handle: "me.example",
				});
			}
			if (url.startsWith("https://images.example")) {
				return new Response("missing", { status: 404 });
			}
			return jsonResponse({
				uri: "at://did:plc:abc/app.bsky.feed.post/3kxyz",
			});
		});

		await postLinkToBluesky(config, {
			...card,
			imageUrl: "https://images.example/cover.jpg",
		});

		const body = JSON.parse(
			(fetchMock.mock.calls[2].arguments[1] as RequestInit).body as string,
		);
		assert.equal(body.record.embed.external.thumb, undefined);
	});
});
