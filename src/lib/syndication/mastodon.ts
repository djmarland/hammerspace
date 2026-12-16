import { z } from "zod";

export interface MastodonConfig {
	url: string;
	accessToken: string;
}

export function getMastodonConfig(): MastodonConfig | null {
	const url = process.env.MASTODON_URL;
	const accessToken = process.env.MASTODON_ACCESS_TOKEN;
	if (!url || !accessToken) {
		return null;
	}
	return { url: url.replace(/\/+$/, ""), accessToken };
}

const statusResponse = z.object({ url: z.string() });

export async function postLinkToMastodon(
	config: MastodonConfig,
	link: string,
	idempotencyKey: string,
): Promise<string> {
	const response = await fetch(`${config.url}/api/v1/statuses`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${config.accessToken}`,
			"Content-Type": "application/json",
			"Idempotency-Key": idempotencyKey,
		},
		body: JSON.stringify({ status: link, visibility: "public" }),
		signal: AbortSignal.timeout(15_000),
	});
	if (!response.ok) {
		const body = (await response.text()).slice(0, 300);
		throw new Error(`Mastodon returned ${response.status}: ${body}`);
	}
	return statusResponse.parse(await response.json()).url;
}
