import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { cx } from "@/components/cx";
import type { PublicPostSummary } from "@/lib/posts";
import styles from "./CoverImage.module.css";

interface CoverImageProps {
	cover: NonNullable<PublicPostSummary["coverAsset"]>;
	sizes: string;
	// Width of the CSS background used when there's a dark variant: CSS can
	// only pick by pixel density, not by `sizes`.
	backgroundWidth: number;
	preload?: boolean;
	className?: string;
}

function toImageSet(src: string, width: number) {
	const { props } = getImageProps({ src, alt: "", width, height: width });
	if (!props.srcSet) return `url("${props.src}")`;
	const candidates = props.srcSet.split(", ").map((candidate) => {
		const [url, density] = candidate.split(" ");
		return `url("${url}") ${density}`;
	});
	return `image-set(${candidates.join(", ")})`;
}

// Small screens get one modest size at every density: an exact match for a 3x
// phone isn't worth several times the bytes on a faded, decorative image.
function toNarrowUrl(src: string) {
	return getImageProps({ src, alt: "", width: 414, height: 414 }).props.src;
}

// A decorative cover. With a dark variant, browsers that support images in
// light-dark() paint it as a background that follows the colour scheme;
// others keep the plain (light) image.
export default function CoverImage({
	cover,
	sizes,
	backgroundWidth,
	preload,
	className,
}: CoverImageProps) {
	const narrow = cover.darkUrl && {
		light: toNarrowUrl(cover.url),
		dark: toNarrowUrl(cover.darkUrl),
	};
	const themedStyle =
		cover.darkUrl && narrow
			? ({
					"--cover-image": `light-dark(${toImageSet(cover.url, backgroundWidth)}, ${toImageSet(cover.darkUrl, backgroundWidth)})`,
					"--cover-image-narrow": `light-dark(url("${narrow.light}"), url("${narrow.dark}"))`,
				} as CSSProperties)
			: undefined;

	return (
		<>
			{preload &&
				narrow &&
				(["light", "dark"] as const).map((scheme) => (
					<link
						key={scheme}
						rel="preload"
						as="image"
						href={narrow[scheme]}
						media={`(max-width: 40rem) and (prefers-color-scheme: ${scheme})`}
						fetchPriority="high"
					/>
				))}
			<Image
				src={cover.url}
				alt=""
				aria-hidden="true"
				fill
				preload={preload && !themedStyle}
				sizes={sizes}
				className={cx(className, themedStyle && styles.fallback)}
			/>
			{themedStyle && (
				<span
					aria-hidden="true"
					className={cx(className, styles.themed)}
					style={themedStyle}
				/>
			)}
		</>
	);
}
