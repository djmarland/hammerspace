import type { AstroCookies } from "astro";
import {
	ADMIN_AUTH_COOKIE,
	ADMIN_SESSION_MAX_AGE_SECONDS,
	adminSessionCookieOptions,
	createAdminSessionToken,
	getAdminSessionUserFromToken,
	hasValidAdminSessionToken,
} from "@/lib/admin-session";

export function issueSession(
	cookies: AstroCookies,
	userId: string,
	bootstrap: boolean,
) {
	cookies.set(
		ADMIN_AUTH_COOKIE,
		createAdminSessionToken(userId, bootstrap),
		adminSessionCookieOptions(ADMIN_SESSION_MAX_AGE_SECONDS),
	);
}

export function clearSession(cookies: AstroCookies) {
	cookies.set(ADMIN_AUTH_COOKIE, "", adminSessionCookieOptions(0));
}

export function hasValidSession(cookies: AstroCookies): boolean {
	return hasValidAdminSessionToken(cookies.get(ADMIN_AUTH_COOKIE)?.value);
}

export function getSessionUser(cookies: AstroCookies) {
	return getAdminSessionUserFromToken(cookies.get(ADMIN_AUTH_COOKIE)?.value);
}
