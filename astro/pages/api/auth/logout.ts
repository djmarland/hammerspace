import type { APIRoute } from "astro";
import { clearSession } from "../../../lib/session";

export const POST: APIRoute = ({ cookies }) => {
	clearSession(cookies);
	return new Response(null, { status: 303, headers: { Location: "/" } });
};
