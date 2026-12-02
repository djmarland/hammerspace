import type { ComponentProps } from "react";
import PostBody from "@/components/Blog/PostBody";
import ReadingTimeStatic from "@/components/Blog/ReadingTimeStatic";

type PostBodyStaticProps = Omit<ComponentProps<typeof PostBody>, "readingTime">;

export default function PostBodyStatic(props: PostBodyStaticProps) {
	return (
		<PostBody
			{...props}
			readingTime={
				<ReadingTimeStatic wordCount={props.post.wordCount} variant="footer" />
			}
		/>
	);
}
