import type { Metadata } from "next";
import Image from "next/image";
import MarkdownContent from "@/components/Blog/MarkdownContent";
import SidePageHeader from "@/components/Blog/SidePageHeader";
import SiteTemplate from "@/components/Templates/SiteTemplate/SiteTemplate";
import Socials from "@/components/Molecules/Socials/Socials";
import { getImageDimensions } from "@/lib/assets";
import { isPostPublic } from "@/lib/blog";
import { getPostBySlug } from "@/lib/posts";
import profileImage from "./profile.jpeg";
import styles from "./page.module.css";

// Reads the DB on every request: a static prerender would query it at build
// time (where there is no real database) and bake that result in.
export const dynamic = "force-dynamic";

// Slug of the post whose content is rendered on the about page.
const ABOUT_POST_SLUG = "my-life-in-webdev-10-2026";

export const metadata: Metadata = {
	title: "About | Hammerspace",
};

export default async function AboutPage() {
	const post = await getPostBySlug(ABOUT_POST_SLUG);
	// Drafts and scheduled posts are reachable by direct URL, but shouldn't
	// leak onto the about page before they're published.
	const publicPost =
		post && post.status === "PUBLISHED" && isPostPublic(post.publishedAt)
			? post
			: null;
	const imageDimensions = publicPost
		? await getImageDimensions(publicPost.content)
		: {};

	return (
		<SiteTemplate
			header={
				<SidePageHeader title="About">
					<Image
						className={styles.profile}
						src={profileImage}
						sizes="140px"
						alt="David, wearing sunglasses, a hat and white shirt"
					/>
				</SidePageHeader>
			}
		>
			<div className="piko-prose">
				<p>
					Hello. My name is David Marland. I am a Web Developer, and have been
					pushing pixels around since 1999.
				</p>
				{publicPost && (
					<>
						<Socials />
						<MarkdownContent
							content={publicPost.content}
							imageDimensions={imageDimensions}
						/>
					</>
				)}
				<Socials />
			</div>
		</SiteTemplate>
	);
}
