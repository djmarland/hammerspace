import { useCallback } from "react";
import { actions } from "astro:actions";
import PostEditorForm, {
	type PostFormActionState,
} from "@/components/Admin/PostEditorForm";
import type { SelectedAsset } from "@/components/Admin/AssetLibrary/AssetLibraryModal";
import { ToastProvider } from "@/components/Molecules/Toast/ToastProvider";
import type { HtmlValidationMessage } from "@/lib/html-validation";
import type { PostFormValues } from "@/lib/post-form";

interface EditorIslandProps {
	postId?: string;
	submitLabel: string;
	initialValues?: Partial<PostFormValues>;
	initialCoverAsset?: SelectedAsset | null;
	isPublished?: boolean;
	initialHtmlErrors?: HtmlValidationMessage[];
}

export default function EditorIsland({
	postId,
	submitLabel,
	initialValues,
	initialCoverAsset,
	isPublished,
	initialHtmlErrors,
}: EditorIslandProps) {
	const formAction = useCallback(
		async (
			_prevState: PostFormActionState,
			formData: FormData,
		): Promise<PostFormActionState> => {
			if (postId) {
				formData.set("postId", postId);
			}
			const { data, error } = postId
				? await actions.updatePost(formData)
				: await actions.createPost(formData);
			if (error) return { message: error.message };
			if (data?.updatedAt) {
				document.dispatchEvent(
					new CustomEvent("post-saved", {
						detail: { updatedAt: data.updatedAt },
					}),
				);
			}
			return data;
		},
		[postId],
	);

	return (
		<ToastProvider>
			<PostEditorForm
				formAction={formAction}
				submitLabel={submitLabel}
				mode={postId ? "edit" : "create"}
				draftKey={`post-draft:${postId ?? "new"}`}
				isPublished={isPublished}
				initialValues={initialValues}
				initialCoverAsset={initialCoverAsset}
				initialHtmlErrors={initialHtmlErrors}
			/>
		</ToastProvider>
	);
}
