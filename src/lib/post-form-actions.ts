import { prisma } from "@/lib/db";
import {
	formatSlugDateSuffix,
	nowDate,
	parseDateTimeLocalAsDate,
} from "@/lib/temporal";
import type { PostFormValues, PublishFormValues } from "@/lib/post-form";

export async function slugBelongsToDifferentPost(
	slug: string,
	postId?: string,
) {
	const postWithSlug = await prisma.post.findUnique({
		where: { slug },
		select: { id: true },
	});
	if (!postWithSlug) {
		return false;
	}
	if (postId && postWithSlug.id === postId) {
		return false;
	}
	return true;
}

function buildPostWriteData(values: PostFormValues) {
	return {
		title: values.title,
		slug: values.slug,
		summary: values.summary,
		content: values.content,
		coverAssetId: values.coverAssetId || null,
	};
}

export async function createPostFromValues(values: PostFormValues) {
	const created = await prisma.post.create({
		data: {
			...buildPostWriteData(values),
			publishedAt: null,
		},
		select: {
			id: true,
			slug: true,
		},
	});

	return created.id;
}

export async function updatePostFromValues(
	postId: string,
	values: PostFormValues,
) {
	const existingPost = await prisma.post.findUnique({
		where: { id: postId },
		select: { id: true },
	});
	if (!existingPost) {
		throw new Error("That post no longer exists.");
	}

	const updated = await prisma.post.update({
		where: { id: postId },
		data: buildPostWriteData(values),
		select: { updatedAt: true },
	});

	return updated.updatedAt;
}

async function buildUniquePublishSlug(
	baseSlug: string,
	publishedAt: Date,
	postId: string,
) {
	const suffix = formatSlugDateSuffix(publishedAt);
	let candidate = `${baseSlug}${suffix}`;
	let attempt = 2;
	while (await slugBelongsToDifferentPost(candidate, postId)) {
		candidate = `${baseSlug}${suffix}-${attempt}`;
		attempt += 1;
	}
	return candidate;
}

/**
 * Publishes a post at the given date/time using the (optionally edited)
 * slug. If the post is currently a Draft (no publishedAt), this is treated
 * as its first publication and a "-mm-yyyy" suffix (from the chosen publish
 * date) is appended to the slug. Rescheduling an already-published post uses
 * the supplied slug as-is (the caller is expected to have already checked
 * it doesn't collide with another post).
 */
export async function publishPostAction(
	postId: string,
	values: PublishFormValues,
) {
	const existingPost = await prisma.post.findUnique({
		where: { id: postId },
		select: {
			id: true,
			slug: true,
			publishedAt: true,
		},
	});
	if (!existingPost) {
		throw new Error("That post no longer exists.");
	}

	const publishDate = parseDateTimeLocalAsDate(values.publishedAt) ?? nowDate();
	const slug = existingPost.publishedAt
		? values.slug
		: await buildUniquePublishSlug(values.slug, publishDate, postId);

	await prisma.post.update({
		where: { id: postId },
		data: { publishedAt: publishDate, slug },
	});

	return { slug };
}

export async function unpublishPostAction(postId: string) {
	const existingPost = await prisma.post.findUnique({
		where: { id: postId },
		select: {
			id: true,
			slug: true,
		},
	});
	if (!existingPost) {
		throw new Error("That post no longer exists.");
	}

	await prisma.post.update({
		where: { id: postId },
		data: { publishedAt: null },
	});
}

export async function deletePostAction(id: string) {
	const existingPost = await prisma.post.findUnique({
		where: { id },
		select: {
			slug: true,
		},
	});
	if (!existingPost) {
		throw new Error("Post not found.");
	}

	await prisma.post.delete({ where: { id } });
}
