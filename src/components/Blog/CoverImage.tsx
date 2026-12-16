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
	const themedStyle = cover.darkUrl
		? ({
				"--cover-image": `light-dark(${toImageSet(cover.url, backgroundWidth)}, ${toImageSet(cover.darkUrl, backgroundWidth)})`,
			} as CSSProperties)
		: undefined;

	return (
		<>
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
