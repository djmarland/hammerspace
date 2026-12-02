import type { APIRoute } from "astro";
import { prisma } from "@/lib/db";
import { isValidLoginToken } from "@/lib/login-token";
import { issueSession } from "../../../lib/session";

const REDIRECT_TO = "/admin?setupPasskey=1";

const ERRORS = {
	missing: { message: "Token and user ID are required", status: 400 },
	invalid: { message: "Invalid login token", status: 401 },
	failed: { message: "Failed to process token login", status: 500 },
} as const;

type ErrorCode = keyof typeof ERRORS;

export const POST: APIRoute = async ({ request, cookies }) => {
	const isJson = (request.headers.get("content-type") ?? "").includes(
		"application/json",
	);

	const fail = (code: ErrorCode) =>
		isJson
			? Response.json(
					{ error: ERRORS[code].message },
					{ status: ERRORS[code].status },
				)
			: new Response(null, {
					status: 303,
					headers: { Location: `/admin/login?error=${code}` },
				});

	try {
		let token: string | undefined;
		let userId: string | undefined;
		if (isJson) {
			const body: { token?: string; userId?: string } = await request.json();
			token = body.token?.trim();
			userId = body.userId?.trim();
		} else {
			const form = await request.formData();
			const rawToken = form.get("token");
			const rawUserId = form.get("userId");
			token = typeof rawToken === "string" ? rawToken.trim() : undefined;
			userId = typeof rawUserId === "string" ? rawUserId.trim() : undefined;
		}

		if (!token || !userId) {
			return fail("missing");
		}

		const user = await prisma.user.findUnique({
			where: { id: userId },
			select: { id: true, loginTokenHash: true },
		});

		if (!user || !isValidLoginToken(token, user.loginTokenHash)) {
			return fail("invalid");
		}

		issueSession(cookies, user.id, true);
		return isJson
			? Response.json({ ok: true, redirectTo: REDIRECT_TO })
			: new Response(null, {
					status: 303,
					headers: { Location: REDIRECT_TO },
				});
	} catch (error) {
		console.error("Error during token login:", error);
		return fail("failed");
	}
};
