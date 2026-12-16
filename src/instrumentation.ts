export async function register() {
	if (process.env.NEXT_RUNTIME === "nodejs") {
		const { startSyndicationTimer } = await import("@/lib/syndication");
		startSyndicationTimer();
	}
}
