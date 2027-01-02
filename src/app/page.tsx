import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Atoms/Logo/Logo";
import PostBody from "@/components/Blog/PostBody";
import CoverHeading from "@/components/Blog/CoverHeading";
import ReadingTime from "@/components/Blog/ReadingTime";
import SiteTemplate from "@/components/Templates/SiteTemplate/SiteTemplate";
import { getImageDimensions } from "@/lib/assets";
import { getLatestPublicPosts } from "@/lib/posts";
import styles from "./page.module.css";
import { RssIcon } from "@/components/Icons/RssIcon.tsx";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
	title:
		"Hammerspace - A blog about Web Development, Software Engineering, and Technology in general",
};

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
	dateStyle: "medium",
});

export default async function HomePage() {
	const posts = await getLatestPublicPosts(5);
	const imageDimensions = await getImageDimensions(
		...posts.map((post) => post.content),
	);

	return (
		<SiteTemplate
			header={
				<div className={styles.hero}>
					<h1 className={styles.logo}>
						<Logo />
					</h1>
					<p className={styles.intro}>
						A blog about Web Development, Software Engineering, and Technology
						in general, plus maybe other topics of interest.
						<br />
						By{" "}
						<b>
							<Link href="/about">David Marland</Link>
						</b>
					</p>
					<nav className={styles.actions}>
						<Link href="/posts">Browse archive</Link>
						<a href="/feed.xml" className="piko-icon-link">
							<RssIcon />
							RSS feed
						</a>
					</nav>
				</div>
			}
		>
			<div className="piko-vstack">
				<section className="section">
					<div className={styles.postList}>
						{posts.map((post, index) => (
							<article key={post.id} className={styles.post}>
								<CoverHeading
									coverAsset={post.coverAsset}
									preload={index === 0}
									className="piko-vstack--small"
								>
									<h2 className={`${styles.postTitle} piko-t-h2`}>
										<Link href={`/posts/${post.slug}`}>{post.title}</Link>
									</h2>
									<div className={styles.meta}>
										{post.publishedAt && (
											<time dateTime={post.publishedAt.toISOString()}>
												{dateFormatter.format(post.publishedAt)}
											</time>
										)}
										{" · "}
										<ReadingTime wordCount={post.wordCount} />
									</div>
								</CoverHeading>
								<PostBody
									post={post}
									demoteHeadings
									imageDimensions={imageDimensions}
								/>
							</article>
						))}
					</div>
				</section>
				<section>
					<Link href="/posts" className="button">
						View all posts
					</Link>
				</section>
			</div>
		</SiteTemplate>
	);
}
