import type { APIRoute } from "astro";
import { getDailyHue, getSecondsUntilNextHue } from "@/lib/dynamic-hue.server";

export const GET: APIRoute = () =>
	new Response(`:root { --piko-palette-dynamic-hue: ${getDailyHue()}; }\n`, {
		headers: {
			"Content-Type": "text/css; charset=utf-8",
			"Cache-Control": `public, max-age=${getSecondsUntilNextHue()}`,
		},
	});
