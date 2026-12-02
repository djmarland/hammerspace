import type { APIRoute } from "astro";
import { getDailyHue, getSecondsUntilNextHue } from "@/lib/dynamic-hue.server";
import { faviconSvg } from "@/lib/favicon";

export const GET: APIRoute = () =>
	new Response(faviconSvg(getDailyHue()), {
		headers: {
			"Content-Type": "image/svg+xml; charset=utf-8",
			"Cache-Control": `public, max-age=${getSecondsUntilNextHue()}`,
		},
	});
