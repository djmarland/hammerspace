import type { ZodError } from "zod";
import { postSchema } from "@/lib/post-form";

/**
 * Shared helpers for the two Server Action adapters (`new/actions.ts` and
 * `[id]/edit/actions.ts`) that bridge `PostEditorForm`'s `useActionState`
 * contract (a `(prevState, formData) => Promise<PostFormActionState>`
 * function operating on a raw `FormData`) onto `createPostAction` /
 * `updatePostAction` in `@/lib/actions/post-actions.ts`, which expect an
 * already-validated `PostFormValues` object instead.
 */

function getString(formData: FormData, key: string): string {
	const value = formData.get(key);
	return typeof value === "string" ? value : "";
}

export function parsePostFormData(formData: FormData) {
	return postSchema.safeParse({
		title: getString(formData, "title"),
		slug: getString(formData, "slug"),
		summary: getString(formData, "summary"),
		content: getString(formData, "content"),
		coverAssetId: getString(formData, "coverAssetId"),
	});
}

export function fieldErrorsFrom<T>(
	error: ZodError<T>,
): Record<string, string[]> {
	const result: Record<string, string[]> = {};
	for (const issue of error.issues) {
		const key = String(issue.path[0] ?? "");
		(result[key] ??= []).push(issue.message);
	}
	return result;
}

export function errorMessage(error: unknown, fallback: string): string {
	return error instanceof Error ? error.message : fallback;
}
