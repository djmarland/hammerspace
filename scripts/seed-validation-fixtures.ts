import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@/generated/client.ts";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({
	url: process.env.DATABASE_PATH!,
});

const prisma = new PrismaClient({ adapter });

const SLUG = "html-validation-kitchen-sink";
const COVER_FILENAME = "html-validation-kitchen-sink-cover.jpg";
const COVER_DARK_FILENAME = "html-validation-kitchen-sink-cover-dark.jpg";

async function main() {
	const content = readFileSync(
		path.join(process.cwd(), "tests/fixtures/kitchen-sink.md"),
		"utf8",
	);

	const cover = await prisma.asset.upsert({
		where: { filename: COVER_FILENAME },
		update: {},
		create: {
			title: "Kitchen sink cover",
			alt: "A placeholder cover image",
			filename: COVER_FILENAME,
			mimeType: "image/jpeg",
			size: 1024,
		},
	});

	const coverDark = await prisma.asset.upsert({
		where: { filename: COVER_DARK_FILENAME },
		update: {},
		create: {
			title: "Kitchen sink dark cover",
			alt: "A placeholder dark mode cover image",
			filename: COVER_DARK_FILENAME,
			mimeType: "image/jpeg",
			size: 1024,
		},
	});

	const post = {
		title: "HTML validation kitchen sink",
		summary: "Every Markdown feature the renderer supports.",
		content,
		publishedAt: new Date("2026-01-01T12:00:00Z"),
		coverAssetId: cover.id,
		coverDarkAssetId: coverDark.id,
	};

	await prisma.post.upsert({
		where: { slug: SLUG },
		update: post,
		create: { ...post, slug: SLUG },
	});

	console.log(`Seeded /posts/${SLUG}`);
}

main()
	.then(async () => {
		await prisma.$disconnect();
	})
	.catch(async (e) => {
		console.error(e);
		await prisma.$disconnect();
		process.exit(1);
	});
