import { Prisma } from "@/generated/client";
import { getAdminSessionUser } from "@/lib/admin-auth";
import {
	ADMIN_POSTS_PER_PAGE,
	buildDiscoverablePostWhere,
	clampPage,
	countWords,
	estimateReadingTimeMinutes,
	formatPostStatus,
	parsePageNumber,
	PUBLIC_POSTS_PER_PAGE,
	resolveFirstPublicAt,
	SYNDICATION_POSTS_PER_PAGE,
} from "@/lib/blog";
import { prisma } from "@/lib/db";
import { buildPublicUrl } from "@/lib/storage";
import { nowDate } from "@/lib/temporal";

interface AdminPostFilters {
	page?: number | string | string[];
	query?: string;
}

interface PublicPostFilters {
	page?: number | string | string[];
	pageSize?: number;
}

export interface PublicPostSummary {
	id: string;
	title: string;
	slug: string;
	summary: string;
	content: string;
	status: "DRAFT" | "PUBLISHED";
	statusLabel: string;
	publishedAt: Date | null;
	coverAsset: {
		url: string;
		darkUrl: string | null;
		alt: string;
		mimeType: string;
		size: number;
	} | null;
	wordCount: number;
	readingTimeMinutes: number;
}

export interface PublicPostDetail extends PublicPostSummary {
	createdAt: Date;
	updatedAt: Date;
	mastodonUrl: string | null;
	blueskyUrl: string | null;
}

export interface PaginatedPosts<T> {
	posts: T[];
	page: number;
	totalPages: number;
	totalCount: number;
	pageSize: number;
}

export interface AdminPostSummary {
	id: string;
	title: string;
	slug: string;
	status: "DRAFT" | "PUBLISHED";
	statusLabel: string;
	publishedAt: Date | null;
	updatedAt: Date;
}

export interface AdminPostsResult extends PaginatedPosts<AdminPostSummary> {
	filters: {
		query: string;
	};
}

async function requireAdminSession() {
	const session = await getAdminSessionUser();
	if (!session) {
		throw new Error("Unauthorized");
	}
	return session;
}

const publicPostSelect = {
	id: true,
	title: true,
	slug: true,
	summary: true,
	content: true,
	publishedAt: true,
	coverAsset: {
		select: { filename: true, alt: true, mimeType: true, size: true },
	},
	coverDarkAsset: { select: { filename: true } },
	createdAt: true,
	updatedAt: true,
	mastodonUrl: true,
	blueskyUrl: true,
} satisfies Prisma.PostSelect;

type PublicPostRecord = Prisma.PostGetPayload<{
	select: typeof publicPostSelect;
}>;

const adminPostSelect = {
	id: true,
	title: true,
	slug: true,
	publishedAt: true,
	updatedAt: true,
} satisfies Prisma.PostSelect;

type AdminPostRecord = Prisma.PostGetPayload<{
	select: typeof adminPostSelect;
}>;

function orderPostsByRecency(): Prisma.PostOrderByWithRelationInput[] {
	return [{ publishedAt: "desc" }, { createdAt: "desc" }];
}

function getPostStatus(publishedAt: Date | null): "DRAFT" | "PUBLISHED" {
	return publishedAt ? "PUBLISHED" : "DRAFT";
}

function mapPublicPost(record: PublicPostRecord): PublicPostSummary {
	const status = getPostStatus(record.publishedAt);
	return {
		id: record.id,
		title: record.title,
		slug: record.slug,
		summary: record.summary,
		content: record.content,
		status,
		statusLabel: formatPostStatus(status),
		publishedAt: resolveFirstPublicAt(record),
		coverAsset: record.coverAsset
			? {
					url: buildPublicUrl(record.coverAsset.filename),
					darkUrl: record.coverDarkAsset
						? buildPublicUrl(record.coverDarkAsset.filename)
						: null,
					alt: record.coverAsset.alt,
					mimeType: record.coverAsset.mimeType,
					size: record.coverAsset.size,
				}
			: null,
		wordCount: countWords(record.content),
		readingTimeMinutes: estimateReadingTimeMinutes(record.content),
	};
}

function mapAdminPost(record: AdminPostRecord): AdminPostSummary {
	const status = getPostStatus(record.publishedAt);
	return {
		id: record.id,
		title: record.title,
		slug: record.slug,
		status,
		statusLabel: formatPostStatus(status),
		publishedAt: record.publishedAt,
		updatedAt: record.updatedAt,
	};
}

function buildAdminWhereSql(filters: AdminPostsResult["filters"]): Prisma.Sql {
	if (!filters.query) {
		return Prisma.empty;
	}
	const pattern = `%${filters.query.replace(/[\\%_]/g, "\\$&")}%`;
	return Prisma.sql`WHERE title LIKE ${pattern} ESCAPE '\\'
		OR slug LIKE ${pattern} ESCAPE '\\'
		OR content LIKE ${pattern} ESCAPE '\\'`;
}

async function getPaginatedPublicPosts(
	where: Prisma.PostWhereInput,
	filters: PublicPostFilters = {},
) {
	const pageSize = filters.pageSize || PUBLIC_POSTS_PER_PAGE;
	const requestedPage = parsePageNumber(filters.page);
	const totalCount = await prisma.post.count({ where });
	const { page, totalPages } = clampPage(requestedPage, totalCount, pageSize);
	const posts = await prisma.post.findMany({
		where,
		orderBy: orderPostsByRecency(),
		skip: (page - 1) * pageSize,
		take: pageSize,
		select: publicPostSelect,
	});

	return {
		posts: posts.map(mapPublicPost),
		page,
		totalPages,
		totalCount,
		pageSize,
	} satisfies PaginatedPosts<PublicPostSummary>;
}

export async function getLatestPublicPosts(limit = 5) {
	const now = nowDate();
	const posts = await prisma.post.findMany({
		where: buildDiscoverablePostWhere(now),
		orderBy: orderPostsByRecency(),
		take: limit,
		select: publicPostSelect,
	});
	return posts.map(mapPublicPost);
}

export async function getPublicArchive(filters: PublicPostFilters = {}) {
	return getPaginatedPublicPosts(
		buildDiscoverablePostWhere(nowDate()),
		filters,
	);
}

export async function getPostBySlug(slug: string) {
	const post = await prisma.post.findFirst({
		where: {
			slug,
		},
		select: publicPostSelect,
	});

	if (!post) {
		return null;
	}

	return {
		...mapPublicPost(post),
		createdAt: post.createdAt,
		updatedAt: post.updatedAt,
		mastodonUrl: post.mastodonUrl,
		blueskyUrl: post.blueskyUrl,
	} satisfies PublicPostDetail;
}

export async function getNextPost(
	post: Pick<PublicPostDetail, "publishedAt">,
): Promise<PublicPostSummary | null> {
	if (post.publishedAt === null) {
		return null;
	}

	const now = nowDate();
	const nextPost = await prisma.post.findFirst({
		where: {
			publishedAt: {
				not: null,
				gt: post.publishedAt,
				lte: now,
			},
		},
		orderBy: {
			publishedAt: "asc",
		},
		select: publicPostSelect,
	});

	if (!nextPost) {
		return null;
	}

	return mapPublicPost(nextPost);
}

export async function getPreviousPost(
	post: Pick<PublicPostDetail, "publishedAt">,
): Promise<PublicPostSummary | null> {
	if (post.publishedAt === null) {
		return null;
	}

	const now = nowDate();
	const previousPost = await prisma.post.findFirst({
		where: {
			publishedAt: {
				not: null,
				lt: post.publishedAt,
				lte: now,
			},
		},
		orderBy: {
			publishedAt: "desc",
		},
		select: publicPostSelect,
	});

	if (!previousPost) {
		return null;
	}

	return mapPublicPost(previousPost);
}

export async function getPublicSyndicationPosts(
	filters: PublicPostFilters = {},
) {
	return getPaginatedPublicPosts(buildDiscoverablePostWhere(nowDate()), {
		...filters,
		pageSize: SYNDICATION_POSTS_PER_PAGE,
	});
}

export async function getAllPostsForAdmin(filters: AdminPostFilters = {}) {
	await requireAdminSession();

	const normalizedFilters = {
		query: (filters.query || "").trim(),
	};
	const page = parsePageNumber(filters.page);
	const where = buildAdminWhereSql(normalizedFilters);
	const [{ count }] = await prisma.$queryRaw<[{ count: number }]>`
		SELECT COUNT(*) AS count FROM "Post" ${where}
	`;
	const totalCount = Number(count);
	const { page: currentPage, totalPages } = clampPage(
		page,
		totalCount,
		ADMIN_POSTS_PER_PAGE,
	);
	// Prisma's orderBy can't express COALESCE, so fetch the page's ids with raw
	// SQL. Dates are stored as fixed-format ISO text, so they sort lexically.
	const pageRows = await prisma.$queryRaw<{ id: string }[]>`
		SELECT id FROM "Post" ${where}
		ORDER BY COALESCE(publishedAt, createdAt) DESC, id DESC
		LIMIT ${ADMIN_POSTS_PER_PAGE}
		OFFSET ${(currentPage - 1) * ADMIN_POSTS_PER_PAGE}
	`;
	const pageIds = pageRows.map((row) => row.id);
	const pageRecords = await prisma.post.findMany({
		where: { id: { in: pageIds } },
		select: adminPostSelect,
	});
	const recordsById = new Map(pageRecords.map((post) => [post.id, post]));
	const posts = pageIds.flatMap((id) => recordsById.get(id) ?? []);

	return {
		posts: posts.map(mapAdminPost),
		page: currentPage,
		totalPages,
		totalCount,
		pageSize: ADMIN_POSTS_PER_PAGE,
		filters: normalizedFilters,
	} satisfies AdminPostsResult;
}

export async function getAdminDashboardPosts(recentLimit = 4) {
	await requireAdminSession();
	const now = nowDate();

	const [inProgress, recentlyPublished] = await Promise.all([
		prisma.post.findMany({
			where: { OR: [{ publishedAt: null }, { publishedAt: { gt: now } }] },
			orderBy: [{ updatedAt: "desc" }],
			select: adminPostSelect,
		}),
		prisma.post.findMany({
			where: buildDiscoverablePostWhere(now),
			orderBy: orderPostsByRecency(),
			take: recentLimit,
			select: adminPostSelect,
		}),
	]);

	return {
		inProgress: inProgress.map(mapAdminPost),
		recentlyPublished: recentlyPublished.map(mapAdminPost),
	};
}

const selectedAssetSelect = {
	id: true,
	filename: true,
	alt: true,
	title: true,
} satisfies Prisma.AssetSelect;

function toSelectedAsset(
	asset: Prisma.AssetGetPayload<{ select: typeof selectedAssetSelect }>,
) {
	return {
		id: asset.id,
		url: buildPublicUrl(asset.filename),
		alt: asset.alt,
		title: asset.title,
	};
}

export async function getPostById(postId: string) {
	await requireAdminSession();
	const post = await prisma.post.findUnique({
		where: { id: postId },
		select: {
			id: true,
			title: true,
			slug: true,
			summary: true,
			content: true,
			publishedAt: true,
			createdAt: true,
			updatedAt: true,
			coverAssetId: true,
			coverAsset: { select: selectedAssetSelect },
			coverDarkAssetId: true,
			coverDarkAsset: { select: selectedAssetSelect },
			syndicatedAt: true,
			mastodonUrl: true,
			blueskyUrl: true,
		},
	});
	if (!post) return post;

	const { coverAsset, coverDarkAsset, ...rest } = post;
	return {
		...rest,
		coverAsset: coverAsset && toSelectedAsset(coverAsset),
		coverDarkAsset: coverDarkAsset && toSelectedAsset(coverDarkAsset),
	};
}
