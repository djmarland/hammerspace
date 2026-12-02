import type { ReactNode } from "react";
import Footer from "@/components/Organisms/Footer/Footer";
import styles from "./SiteTemplate.module.css";

interface SiteTemplateProps {
	pathname: string;
	children?: ReactNode;
	header?: ReactNode;
	// Decorative layer rendered behind the top of the content column.
	backdrop?: ReactNode;
}

export default function SiteTemplate({
	pathname,
	children,
	header,
	backdrop,
}: SiteTemplateProps) {
	return (
		<div className={styles.siteTemplate}>
			<header data-theme="dark">
				<div className={styles.headerContent}>{header}</div>
			</header>
			<div className={styles.contentColumn}>
				{backdrop}
				<main className="piko-vstack--large">{children}</main>
				<Footer pathname={pathname} />
			</div>
		</div>
	);
}
