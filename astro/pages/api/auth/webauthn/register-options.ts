import { generateRegistrationOptions } from "@simplewebauthn/server";
import type { APIRoute } from "astro";
import { prisma } from "@/lib/db";
import { storeChallenge } from "@/lib/webauthn";
import { getSessionUser } from "../../../../lib/session";

export const POST: APIRoute = async ({ cookies }) => {
	try {
		const sessionUser = await getSessionUser(cookies);

		if (!sessionUser) {
			return Response.json({ error: "Unauthorized" }, { status: 401 });
		}

		const user = await prisma.user.findUnique({
			where: { id: sessionUser.userId },
		});

		if (!user) {
			return Response.json({ error: "User not found" }, { status: 404 });
		}

		const registrationOptions = await generateRegistrationOptions({
			rpID: process.env.PUBLIC_RP_ID || "localhost",
			rpName: "Hammerspace",
			userID: Buffer.from(user.id),
			userName: user.id,
			userDisplayName: user.name || "Admin",
			attestationType: "none",
			authenticatorSelection: {
				authenticatorAttachment: "platform",
				residentKey: "preferred",
			},
		});

		await storeChallenge(user.id, registrationOptions.challenge);

		return Response.json(registrationOptions);
	} catch (error) {
		console.error("Error generating registration options:", error);
		return Response.json(
			{ error: "Failed to generate registration options" },
			{ status: 500 },
		);
	}
};
