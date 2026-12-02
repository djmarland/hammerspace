import type { HtmlValidationMessage } from "@/lib/html-validation";
import styles from "./HtmlValidationErrors.module.css";

interface HtmlValidationErrorsProps {
	errors: HtmlValidationMessage[] | undefined;
	blocks?: "save" | "publish";
}

export default function HtmlValidationErrors({
	errors,
	blocks,
}: HtmlValidationErrorsProps) {
	if (!errors?.length) return null;

	return (
		<div
			data-state={blocks ? "error" : "warning"}
			className="piko-state__box piko-vstack--small"
			role="region"
			aria-label="HTML validation errors"
		>
			<p>
				<strong>
					{errors.length === 1
						? "The rendered HTML has 1 error."
						: `The rendered HTML has ${errors.length} errors.`}
				</strong>{" "}
				{blocks
					? `Fix them before this post can be ${blocks === "save" ? "saved" : "published"}.`
					: "Drafts still save, but the post can't be published until they're fixed."}
			</p>
			<ul className="piko-ul">
				{errors.map((error, index) => (
					<li key={index} className="piko-li">
						{error.message}{" "}
						<span className={styles.rule}>({error.ruleId})</span>
						{error.excerpt && (
							<code className={styles.excerpt}>{error.excerpt}</code>
						)}
					</li>
				))}
			</ul>
		</div>
	);
}
