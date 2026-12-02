import { defineMiddleware } from "astro:middleware";
import { expectedOrigin, isOriginAllowed } from "@/lib/request-origin";
import { hasValidSession } from "./lib/session";
import { requestCookies } from "./shims/request-cookies";

export const onRequest = defineMiddleware((context, next) => {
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
		return context.redirect("/admin/login");
	}

	return requestCookies.run(cookies, next);
});
