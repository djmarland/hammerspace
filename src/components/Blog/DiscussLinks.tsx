export interface DiscussLinksProps {
	mastodonUrl: string | null;
	blueskyUrl: string | null;
}

export default function DiscussLinks({
	mastodonUrl,
	blueskyUrl,
}: DiscussLinksProps) {
	if (!mastodonUrl && !blueskyUrl) {
		return null;
	}

	return (
		<p>
			Discuss this post on{" "}
			{mastodonUrl && (
				<a href={mastodonUrl} target="_blank" rel="noopener noreferrer">
					Mastodon
				</a>
			)}
			{mastodonUrl && blueskyUrl && " or "}
			{blueskyUrl && (
				<a href={blueskyUrl} target="_blank" rel="noopener noreferrer">
					Bluesky
				</a>
			)}
			.
		</p>
	);
}
