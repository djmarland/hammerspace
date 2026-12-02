import { defineMiddleware } from "astro:middleware";
import { expectedOrigin, isOriginAllowed } from "@/lib/request-origin";
import { hasValidSession } from "./lib/session";
import { requestCookies } from "./shims/request-cookies";

function noStore(response: Response) {
	try {
		response.headers.set("Cache-Control", "private, no-store");
		return response;
	} catch {
		const copy = new Response(response.body, response);
		copy.headers.set("Cache-Control", "private, no-store");
		return copy;
	}
}

export const onRequest = defineMiddleware(async (context, next) => {
	const { request, url, cookies } = context;

	if (
		!isOriginAllowed(
			request.method,
			request.headers.get("origin"),
			expectedOrigin(url, process.env.PUBLIC_APP_URL),
		)
	) {
		return new Response("Forbidden", { status: 403 });
	}

	const isAdmin =
		url.pathname === "/admin" || url.pathname.startsWith("/admin/");
	if (isAdmin && url.pathname !== "/admin/login" && !hasValidSession(cookies)) {
		return noStore(context.redirect("/admin/login"));
	}

	const response = await requestCookies.run(cookies, next);
	return isAdmin ? noStore(response) : response;
});
