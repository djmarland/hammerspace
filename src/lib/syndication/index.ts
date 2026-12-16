import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";
import { socialImageUrl } from "@/lib/social-image";
import { buildPublicUrl } from "@/lib/storage";
import { nowDate } from "@/lib/temporal";
import { getBlueskyConfig, postLinkToBluesky } from "./bluesky";
import { getMastodonConfig, postLinkToMastodon } from "./mastodon";

const SWEEP_INTERVAL_MS = 60_000;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function syndicationTargets() {
	return [
		getMastodonConfig() && "Mastodon",
		getBlueskyConfig() && "Bluesky",
	].filter((name): name is string => Boolean(name));
}

async function syndicateDuePosts() {
	const mastodon = getMastodonConfig();
	const bluesky = getBlueskyConfig();
	if (!mastodon && !bluesky) {
		return;
	}

	const now = nowDate();
	const posts = await prisma.post.findMany({
		where: {
			syndicatedAt: null,
			publishedAt: { lte: now, gte: new Date(now.getTime() - MAX_AGE_MS) },
		},
		select: {
			id: true,
			slug: true,
			title: true,
			summary: true,
			mastodonUrl: true,
			blueskyUrl: true,
			coverAsset: { select: { filename: true } },
		},
		orderBy: { publishedAt: "asc" },
	});

	for (const post of posts) {
		const link = absoluteUrl(`/posts/${post.slug}`);
		let { mastodonUrl, blueskyUrl } = post;

		if (mastodon && !mastodonUrl) {
			try {
				mastodonUrl = await postLinkToMastodon(mastodon, link, post.id);
				await prisma.post.update({
					where: { id: post.id },
					data: { mastodonUrl },
				});
			} catch (error) {
				console.error(`Couldn't post ${link} to Mastodon:`, error);
			}
		}

		if (bluesky && !blueskyUrl) {
			try {
				blueskyUrl = await postLinkToBluesky(bluesky, {
					url: link,
					title: post.title,
					description: post.summary,
					imageUrl: post.coverAsset
						? absoluteUrl(
								socialImageUrl(buildPublicUrl(post.coverAsset.filename)),
							)
						: null,
				});
				await prisma.post.update({
					where: { id: post.id },
					data: { blueskyUrl },
				});
			} catch (error) {
				console.error(`Couldn't post ${link} to Bluesky:`, error);
			}
		}

		if ((!mastodon || mastodonUrl) && (!bluesky || blueskyUrl)) {
			await prisma.post.update({
				where: { id: post.id },
				data: { syndicatedAt: nowDate() },
			});
		}
	}
}

type SyndicationState = {
	running: Promise<void> | null;
	runAgain: boolean;
	timer?: NodeJS.Timeout;
};

const globalForSyndication = globalThis as typeof globalThis & {
	syndication?: SyndicationState;
};

function getState(): SyndicationState {
	globalForSyndication.syndication ??= { running: null, runAgain: false };
	return globalForSyndication.syndication;
}

export function runSyndication(): Promise<void> {
	const state = getState();
	if (state.running) {
		state.runAgain = true;
		return state.running;
	}
	state.running = (async () => {
		do {
			state.runAgain = false;
			try {
				await syndicateDuePosts();
			} catch (error) {
				console.error("Syndication sweep failed:", error);
			}
		} while (state.runAgain);
	})().finally(() => {
		state.running = null;
	});
	return state.running;
}

export function startSyndicationTimer() {
	const state = getState();
	if (state.timer || syndicationTargets().length === 0) {
		return;
	}
	state.timer = setInterval(runSyndication, SWEEP_INTERVAL_MS);
	state.timer.unref();
	void runSyndication();
}
