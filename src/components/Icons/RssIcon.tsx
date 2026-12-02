import { cx } from "@/components/cx.ts";
import type { FC, HTMLAttributes } from "react";

export const RssIcon: FC<HTMLAttributes<SVGElement>> = ({ className }) => (
	<svg
		className={cx("piko-icon", className)}
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 -960 960 960"
	>
		<path d="M143.5-143.5Q120-167 120-200t23.5-56.5T200-280t56.5 23.5T280-200t-23.5 56.5T200-120t-56.5-23.5M680-120q0-117-44-218.5T516-516 338.5-636 120-680v-120q142 0 265 53t216 146 146 216 53 265zm-240 0q0-67-25-124.5T346-346t-101.5-69T120-440v-120q92 0 171.5 34.5T431-431t94.5 139.5T560-120z" />
	</svg>
);
