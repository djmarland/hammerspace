import Pill from "@/components/Atoms/Pill/Pill";

interface ValidatorBadgeProps {
	siteUrl: string;
	pathname: string;
}

export default function ValidatorBadge({
	siteUrl,
	pathname,
}: ValidatorBadgeProps) {
	const href = `https://validator.w3.org/nu/?doc=${encodeURIComponent(siteUrl + pathname)}`;

	return (
		<a href={href} data-state="success">
			<Pill>HTML ✓ valid</Pill>
		</a>
	);
}
