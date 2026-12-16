-- AlterTable
ALTER TABLE "Post" ADD COLUMN "blueskyUrl" TEXT;
ALTER TABLE "Post" ADD COLUMN "mastodonUrl" TEXT;
ALTER TABLE "Post" ADD COLUMN "syndicatedAt" DATETIME;

-- Posts that were already live before syndication existed are marked as
-- handled, so the first sweep doesn't announce the back catalogue.
UPDATE "Post" SET "syndicatedAt" = "publishedAt"
WHERE "publishedAt" IS NOT NULL AND julianday("publishedAt") <= julianday('now');
