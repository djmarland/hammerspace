import type { PublicPostDetail } from "@/lib/posts.ts";
import { getNextPost, getPreviousPost } from "@/lib/posts.ts";
import styles from "./PostNavigator.module.css";
import { cx } from "@/components/cx.ts";
import { PublicationDate } from "@/components/Atoms/PublicationDate.tsx";
import { RssIcon } from "@/components/Icons/RssIcon.tsx";

type AdjacentPost = Awaited<ReturnType<typeof getNextPost>>;

export const PostNavigator = async ({
	currentPost,
}: {
	currentPost: PublicPostDetail;
}) => {
	const [nextPost, previousPost] = await Promise.all([
		getNextPost(currentPost),
		getPreviousPost(currentPost),
	]);

	return <PostNavigatorLinks nextPost={nextPost} previousPost={previousPost} />;
};

export const PostNavigatorLinks = ({
	nextPost,
	previousPost,
}: {
	nextPost: AdjacentPost;
	previousPost: AdjacentPost;
}) => {
	return (
		<aside className={styles.wrap}>
			<nav className={styles.postNavigator}>
				{previousPost && (
					<a
						href={`/posts/${previousPost.slug}`}
						className={cx(styles.link, styles.arrow, styles.prev)}
					>
						{previousPost.title}
						<PublicationDate
							date={previousPost.publishedAt}
							className="piko-t-meta"
						/>
					</a>
				)}
				{nextPost && (
					<a
						href={`/posts/${nextPost.slug}`}
						className={cx(styles.link, styles.arrow, styles.next)}
					>
						{nextPost.title}
						<PublicationDate
							date={nextPost.publishedAt}
							className="piko-t-meta"
						/>
					</a>
				)}
				<a
					href="/posts"
					className={cx(styles.link, styles.all, "piko-icon-link")}
				>
					All Posts
				</a>
				<a
					href="/feed.xml"
					className={cx(styles.link, styles.feed, "piko-icon-link")}
				>
					<RssIcon />
					RSS feed
				</a>
			</nav>
		</aside>
	);
};
