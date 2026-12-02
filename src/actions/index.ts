import {
	ActionError,
	defineAction,
	type ActionAPIContext,
} from "astro:actions";
import { z } from "astro/zod";
import { getSessionUser } from "@/lib/session";
import {
	createAssetFromUpload,
	deleteAssetById,
	updateAssetMeta,
} from "@/lib/asset-form-actions";
import { listAssets } from "@/lib/assets";
import {
	createPostFromValues,
	deletePostAction,
	publishPostAction,
	slugBelongsToDifferentPost,
	unpublishPostAction,
	updatePostFromValues,
} from "@/lib/post-form-actions";
import { publishSchema } from "@/lib/post-form";
import { getPostById } from "@/lib/posts";
import {
	validatePostContent,
	type HtmlValidationMessage,
} from "@/lib/html-validation";
import type { PostFormActionState } from "@/components/Admin/PostEditorForm";
import {
	errorMessage,
	fieldErrorsFrom,
	parsePostFormData,
} from "@/lib/post-form-shared";

const LOGGED_OUT = "You must be logged in as an admin.";

async function requireAdmin({ cookies }: ActionAPIContext) {
	if (!(await getSessionUser(cookies))) {
		throw new ActionError({ code: "UNAUTHORIZED", message: LOGGED_OUT });
	}
}

function getString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === "string" ? value : "";
}

export type PostEditorResult = NonNullable<PostFormActionState>;

export type PublishResult =
	| { ok: true; slug: string }
	| {
			ok: false;
			errors?: Record<string, string[]>;
			message?: string;
			htmlErrors?: HtmlValidationMessage[];
	  };

export type SimpleResult = { ok: true } | { ok: false; message: string };

export const server = {
	createPost: defineAction({
		accept: "form",
		handler: async (formData, { cookies }): Promise<PostEditorResult> => {
			if (!(await getSessionUser(cookies))) {
				return { message: LOGGED_OUT };
			}

			const parsed = parsePostFormData(formData);
			if (!parsed.success) {
				return { errors: fieldErrorsFrom(parsed.error) };
			}

			const htmlErrors = await validatePostContent(parsed.data.content);

			let postId: string;
			try {
				postId = await createPostFromValues(parsed.data);
			} catch (error) {
				return { message: errorMessage(error, "Failed to create post.") };
			}

			return {
				redirectTo: htmlErrors.length
					? `/admin/posts/${postId}/edit`
					: "/admin/posts",
			};
		},
	}),

	updatePost: defineAction({
		accept: "form",
		handler: async (formData, { cookies }): Promise<PostEditorResult> => {
			if (!(await getSessionUser(cookies))) {
				return { message: LOGGED_OUT };
			}

			const postId = getString(formData, "postId");
			const parsed = parsePostFormData(formData);
			if (!parsed.success) {
				return { errors: fieldErrorsFrom(parsed.error) };
			}

			if (await slugBelongsToDifferentPost(parsed.data.slug, postId)) {
				return { errors: { slug: ["This slug is already in use."] } };
			}

			const htmlErrors = await validatePostContent(parsed.data.content);
			if (htmlErrors.length) {
				const post = await getPostById(postId);
				if (post?.publishedAt) {
					return {
						htmlErrors,
						message:
							"This post is published, so it can't be saved until its HTML is valid.",
					};
				}
			}

			try {
				const updatedAt = await updatePostFromValues(postId, parsed.data);
				return { saved: true, htmlErrors, updatedAt: updatedAt.toISOString() };
			} catch (error) {
				return { message: errorMessage(error, "Failed to update post.") };
			}
		},
	}),

	publishPost: defineAction({
		accept: "form",
		handler: async (formData, { cookies }): Promise<PublishResult> => {
			if (!(await getSessionUser(cookies))) {
				return { ok: false, message: LOGGED_OUT };
			}

			const postId = getString(formData, "postId");
			const parsed = publishSchema.safeParse({
				slug: getString(formData, "slug"),
				publishedAt: getString(formData, "publishedAt"),
			});
			if (!parsed.success) {
				return { ok: false, errors: fieldErrorsFrom(parsed.error) };
			}

			const post = await getPostById(postId);
			if (!post) {
				return { ok: false, message: "That post no longer exists." };
			}

			if (
				post.publishedAt &&
				(await slugBelongsToDifferentPost(parsed.data.slug, postId))
			) {
				return {
					ok: false,
					errors: { slug: ["This slug is already in use."] },
				};
			}

			const htmlErrors = await validatePostContent(post.content);
			if (htmlErrors.length) {
				return {
					ok: false,
					htmlErrors,
					message: "This post can't be published until its HTML is valid.",
				};
			}

			try {
				const { slug } = await publishPostAction(postId, parsed.data);
				return { ok: true, slug };
			} catch (error) {
				return {
					ok: false,
					message: errorMessage(error, "Failed to publish post."),
				};
			}
		},
	}),

	unpublishPost: defineAction({
		accept: "form",
		handler: async (formData, context): Promise<SimpleResult> => {
			await requireAdmin(context);
			try {
				await unpublishPostAction(getString(formData, "postId"));
				return { ok: true };
			} catch (error) {
				return {
					ok: false,
					message: errorMessage(error, "Failed to unpublish post."),
				};
			}
		},
	}),

	deletePost: defineAction({
		accept: "form",
		handler: async (formData, context): Promise<SimpleResult> => {
			await requireAdmin(context);
			try {
				await deletePostAction(getString(formData, "postId"));
				return { ok: true };
			} catch (error) {
				return {
					ok: false,
					message: errorMessage(error, "Failed to delete post."),
				};
			}
		},
	}),

	createAsset: defineAction({
		accept: "form",
		handler: async (formData, context) => {
			await requireAdmin(context);
			return createAssetFromUpload(formData);
		},
	}),

	updateAsset: defineAction({
		input: z.object({ id: z.string(), title: z.string(), alt: z.string() }),
		handler: async ({ id, title, alt }, context) => {
			await requireAdmin(context);
			return updateAssetMeta(id, { title, alt });
		},
	}),

	deleteAsset: defineAction({
		input: z.object({ id: z.string() }),
		handler: async ({ id }, context) => {
			await requireAdmin(context);
			await deleteAssetById(id);
		},
	}),

	listAssets: defineAction({
		handler: async (_input, context) => {
			await requireAdmin(context);
			return listAssets();
		},
	}),
};
