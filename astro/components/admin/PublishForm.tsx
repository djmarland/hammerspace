import { useMemo, useState, type ChangeEvent } from "react";
import {
	formatDateTimeLocalValue,
	formatSlugDateSuffix,
	parseDateTimeLocalAsDate,
} from "@/lib/temporal";
import HtmlValidationErrors from "@/components/Admin/HtmlValidationErrors";
import type { HtmlValidationMessage } from "@/lib/html-validation";
import styles from "@/app/admin/posts/[id]/publish/PublishForm.module.css";

interface PublishFormProps {
	actionUrl: string;
	postId: string;
	initialSlug: string;
	initialPublishedAt: string;
	isFirstPublish: boolean;
	htmlErrors?: HtmlValidationMessage[];
	message?: string;
	errors?: Record<string, string[]>;
}

export default function PublishForm({
	actionUrl,
	postId,
	initialSlug,
	initialPublishedAt,
	isFirstPublish,
	htmlErrors,
	message,
	errors,
}: PublishFormProps) {
	const [slug, setSlug] = useState(initialSlug);
	const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
	const [pending, setPending] = useState(false);

	const previewSlug = useMemo(() => {
		if (!isFirstPublish) {
			return slug;
		}
		const publishDate = parseDateTimeLocalAsDate(publishedAt);
		if (!publishDate) {
			return slug;
		}
		return `${slug}${formatSlugDateSuffix(publishDate)}`;
	}, [slug, publishedAt, isFirstPublish]);

	return (
		<form
			method="POST"
			action={actionUrl}
			className="piko-vstack"
			onSubmit={() => setPending(true)}
		>
			<input type="hidden" name="postId" value={postId} />

			{message && (
				<p data-state="error" className="piko-state__box">
					{message}
				</p>
			)}

			{htmlErrors?.length ? (
				<div className="piko-vstack--small">
					<HtmlValidationErrors errors={htmlErrors} blocks="publish" />
					<p>
						<a href={`/admin/posts/${postId}/edit`}>
							Fix the HTML in the editor
						</a>
					</p>
				</div>
			) : null}

			<label className={styles.field}>
				<span>Slug</span>
				<input
					type="text"
					name="slug"
					required
					value={slug}
					onChange={(event: ChangeEvent<HTMLInputElement>) =>
						setSlug(event.currentTarget.value)
					}
					aria-invalid={errors?.slug ? "true" : "false"}
				/>
				{errors?.slug && (
					<span data-state="error" className="piko-state__text">
						{errors.slug[0]}
					</span>
				)}
			</label>
			<code>{previewSlug}</code>

			<label className={styles.field}>
				<span>Publish at</span>
				<div className="piko-hstack">
					<input
						type="datetime-local"
						name="publishedAt"
						value={publishedAt}
						onChange={(event: ChangeEvent<HTMLInputElement>) =>
							setPublishedAt(event.currentTarget.value)
						}
						aria-invalid={errors?.publishedAt ? "true" : "false"}
					/>
					<button
						type="button"
						onClick={() => setPublishedAt(formatDateTimeLocalValue(new Date()))}
					>
						Set to now
					</button>
				</div>
				{errors?.publishedAt && (
					<span data-state="error" className="piko-state__text">
						{errors.publishedAt[0]}
					</span>
				)}
			</label>

			<div className="piko-hstack">
				<button
					className="piko-button--primary"
					type="submit"
					disabled={pending}
				>
					{pending ? "Publishing..." : "Publish"}
				</button>
				<a className="piko-button" href={`/admin/posts/${postId}/edit`}>
					Cancel
				</a>
			</div>
		</form>
	);
}
