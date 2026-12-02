import type { ComponentProps } from "react";
import SiteTemplate from "@/components/Templates/SiteTemplate/SiteTemplate";
import { PathnameProvider } from "../shims/pathname";

type SiteProps = ComponentProps<typeof SiteTemplate> & { pathname: string };

export default function Site({ pathname, ...props }: SiteProps) {
	return (
		<PathnameProvider pathname={pathname}>
			<SiteTemplate {...props} />
		</PathnameProvider>
	);
}
