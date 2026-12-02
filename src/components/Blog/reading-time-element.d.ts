import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
	namespace JSX {
		interface IntrinsicElements {
			"reading-time": DetailedHTMLProps<
				HTMLAttributes<HTMLElement>,
				HTMLElement
			> & {
				"data-variant"?: "meta" | "footer";
				"data-wordcount"?: number;
			};
		}
	}
}
