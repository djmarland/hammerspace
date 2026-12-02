"use client";

import { usePathname } from "next/navigation";
import Pill from "@/components/Atoms/Pill/Pill";

interface ValidatorBadgeProps {
	siteUrl: string;
}

export default function ValidatorBadge({ siteUrl }: ValidatorBadgeProps) {
	const pathname = usePathname();
	const href = `https://validator.w3.org/nu/?doc=${encodeURIComponent(siteUrl + pathname)}`;

	return (
		<a href={href} data-state="success">
			<Pill>HTML ✓ valid</Pill>
		</a>
	);
}
