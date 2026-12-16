import { z } from "zod";

const MAX_THUMB_BYTES = 1_000_000;

export interface BlueskyConfig {
	service: string;
	identifier: string;
	appPassword: string;
}

export function getBlueskyConfig(): BlueskyConfig | null {
	const identifier = process.env.BLUESKY_IDENTIFIER;
	const appPassword = process.env.BLUESKY_APP_PASSWORD;
	if (!identifier || !appPassword) {
		return null;
	}
	const service = process.env.BLUESKY_SERVICE || "https://bsky.social";
	return { service: service.replace(/\/+$/, ""), identifier, appPassword };
}

export interface LinkCard {
	url: string;
	title: string;
	description: string;
	imageUrl: string | null;
}

export function buildLinkPostRecord(
	card: LinkCard,
	createdAt: Date,
	thumb?: unknown,
) {
	return {
		$type: "app.bsky.feed.post",
		text: card.url,
		createdAt: createdAt.toISOString(),
		facets: [
			{
				index: {
					byteStart: 0,
					byteEnd: new TextEncoder().encode(card.url).length,
				},
				features: [{ $type: "app.bsky.richtext.facet#link", uri: card.url }],
			},
		],
		embed: {
			$type: "app.bsky.embed.external",
			external: {
				uri: card.url,
				title: card.title,
				description: card.description,
				...(thumb ? { thumb } : {}),
			},
		},
	};
}

export function blueskyWebUrl(atUri: string, handle: string) {
	const rkey = atUri.split("/").pop();
	return `https://bsky.app/profile/${handle}/post/${rkey}`;
}

const sessionResponse = z.object({
	accessJwt: z.string(),
	did: z.string(),
	handle: z.string(),
});
const uploadBlobResponse = z.object({ blob: z.unknown() });
const createRecordResponse = z.object({ uri: z.string() });

async function xrpc(
	config: BlueskyConfig,
	method: string,
	init: RequestInit,
): Promise<unknown> {
	const response = await fetch(`${config.service}/xrpc/${method}`, {
		...init,
		method: "POST",
		signal: AbortSignal.timeout(15_000),
	});
	if (!response.ok) {
		const body = (await response.text()).slice(0, 300);
		throw new Error(`Bluesky ${method} returned ${response.status}: ${body}`);
	}
	return response.json();
}

async function uploadThumb(
	config: BlueskyConfig,
	accessJwt: string,
	imageUrl: string,
): Promise<unknown> {
	try {
		const image = await fetch(imageUrl, {
			headers: { Accept: "image/jpeg,image/png" },
			signal: AbortSignal.timeout(15_000),
		});
		const contentType = image.headers.get("content-type") ?? "";
		if (!image.ok || !contentType.startsWith("image/")) {
			throw new Error(`${imageUrl} returned ${image.status} ${contentType}`);
		}
		const bytes = await image.arrayBuffer();
		if (bytes.byteLength > MAX_THUMB_BYTES) {
			throw new Error(`${imageUrl} is ${bytes.byteLength} bytes`);
		}
		const uploaded = await xrpc(config, "com.atproto.repo.uploadBlob", {
			headers: {
				Authorization: `Bearer ${accessJwt}`,
				"Content-Type": contentType,
			},
			body: bytes,
		});
		return uploadBlobResponse.parse(uploaded).blob;
	} catch (error) {
		console.warn("Posting to Bluesky without a thumbnail:", error);
		return undefined;
	}
}

export async function postLinkToBluesky(
	config: BlueskyConfig,
	card: LinkCard,
): Promise<string> {
	const session = sessionResponse.parse(
		await xrpc(config, "com.atproto.server.createSession", {
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				identifier: config.identifier,
				password: config.appPassword,
			}),
		}),
	);

	const thumb = card.imageUrl
		? await uploadThumb(config, session.accessJwt, card.imageUrl)
		: undefined;

	const created = createRecordResponse.parse(
		await xrpc(config, "com.atproto.repo.createRecord", {
			headers: {
				Authorization: `Bearer ${session.accessJwt}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				repo: session.did,
				collection: "app.bsky.feed.post",
				record: buildLinkPostRecord(card, new Date(), thumb),
			}),
		}),
	);

	return blueskyWebUrl(created.uri, session.handle);
}
