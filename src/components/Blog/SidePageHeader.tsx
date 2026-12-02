import type { ReactNode } from "react";
import Logo from "@/components/Atoms/Logo/Logo";
import styles from "./SidePageHeader.module.css";

interface SidePageHeaderProps {
	title: string;
	children?: ReactNode;
}

export default function SidePageHeader({
	title,
	children,
}: SidePageHeaderProps) {
	return (
		<div className={styles.header}>
			<div className={styles.logo}>
				<a href="/">
					<Logo />
				</a>
			</div>
			<h1 className="piko-t-h1">{title}</h1>
			{children}
		</div>
	);
}
