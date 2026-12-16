import { Fragment } from "react";
import DiscussLinks, {
	type DiscussLinksProps,
} from "@/components/Blog/DiscussLinks";
import { cx } from "@/components/cx";
import { socials } from "@/lib/socials";
import styles from "./Socials.module.css";

export default function Socials({
	discussion,
}: {
	discussion?: DiscussLinksProps;
}) {
	return (
		<div className={cx(styles.socials, "piko-card", "piko-prose__block")}>
			{discussion && <DiscussLinks {...discussion} />}
			<h3 className="piko-t-h5">Find me in these places:</h3>
			<dl className={styles.list}>
				{socials.map((social) => (
					<Fragment key={social.name}>
						<dt>{social.name}:</dt>
						<dd>
							<a
								href={social.href}
								target="_blank"
								rel="me noopener noreferrer"
							>
								{social.handle}
							</a>
						</dd>
					</Fragment>
				))}
			</dl>
		</div>
	);
}
