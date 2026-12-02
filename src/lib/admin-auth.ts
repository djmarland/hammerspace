import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
	ADMIN_AUTH_COOKIE,
	ADMIN_SESSION_MAX_AGE_SECONDS,
	adminSessionCookieOptions,
	createAdminSessionToken,
	getAdminSessionUserFromToken,
	hasValidAdminSessionToken,
	type AdminSessionUser,
} from "@/lib/admin-session";

export {
	ADMIN_AUTH_COOKIE,
	ADMIN_SESSION_MAX_AGE_SECONDS,
	createAdminSessionToken,
	hasValidAdminSessionToken,
	type AdminSessionUser,
};

export function issueAdminSession(
	response: NextResponse,
	userId: string,
	bootstrap: boolean,
): NextResponse {
	response.cookies.set(
		ADMIN_AUTH_COOKIE,
		createAdminSessionToken(userId, bootstrap),
		adminSessionCookieOptions(ADMIN_SESSION_MAX_AGE_SECONDS),
	);
	return response;
}

export function clearAdminSession(response: NextResponse): NextResponse {
	response.cookies.set(ADMIN_AUTH_COOKIE, "", adminSessionCookieOptions(0));
	return response;
}

export async function getAdminSessionUser(): Promise<AdminSessionUser | null> {
	const cookieStore = await cookies();
	return getAdminSessionUserFromToken(
		cookieStore.get(ADMIN_AUTH_COOKIE)?.value,
	);
}
