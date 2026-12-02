import Link from "next/link";
import SidePageHeader from "@/components/Blog/SidePageHeader";
import SiteTemplate from "@/components/Templates/SiteTemplate/SiteTemplate";

export default function NotFound() {
	return (
		<SiteTemplate header={<SidePageHeader title="Page not found" />}>
			<div className="piko-prose">
				<p>There&apos;s nothing at this address.</p>
				<p>
					Try the <Link href="/posts">list of posts</Link> or go back to the{" "}
					<Link href="/">homepage</Link>.
				</p>
			</div>
		</SiteTemplate>
	);
}
