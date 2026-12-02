import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { APIRoute } from "astro";
import { prisma } from "@/lib/db";
import {
	clearChallenge,
	credentialIdFromBase64url,
	getAndValidateChallenge,
	serializeTransports,
} from "@/lib/webauthn";
import { getSessionUser } from "../../../../lib/session";

export const POST: APIRoute = async ({ request, cookies }) => {
	try {
		const sessionUser = await getSessionUser(cookies);

		if (!sessionUser) {
			return Response.json({ error: "Unauthorized" }, { status: 401 });
		}

		const user = await prisma.user.findUnique({
			where: { id: sessionUser.userId },
			include: { credentials: true },
		});

		if (!user) {
			return Response.json({ error: "User not found" }, { status: 404 });
		}

		const body: RegistrationResponseJSON = await request.json();

		const storedChallenge = await getAndValidateChallenge(user.id);
		if (!storedChallenge) {
			return Response.json(
				{ error: "Invalid or expired challenge" },
				{ status: 400 },
			);
		}

		const verification = await verifyRegistrationResponse({
			response: body,
			expectedChallenge: storedChallenge,
			expectedOrigin: process.env.PUBLIC_APP_URL || "http://localhost:3000",
			expectedRPID: process.env.PUBLIC_RP_ID || "localhost",
		});

		if (!verification.verified || !verification.registrationInfo) {
			return Response.json({ error: "Verification failed" }, { status: 400 });
		}

		const { credential } = verification.registrationInfo;

		await prisma.webAuthnCredential.create({
			data: {
				userId: user.id,
				credentialId: credentialIdFromBase64url(body.rawId),
				credentialPublicKey: Buffer.from(credential.publicKey),
				counter: credential.counter,
				transports: serializeTransports(body.response.transports || []),
			},
		});

		if (sessionUser.bootstrap && user.loginTokenHash) {
			await prisma.user.update({
				where: { id: user.id },
				data: { loginTokenHash: null },
			});
		}

		await clearChallenge(user.id);

		return Response.json({ verified: true });
	} catch (error) {
		console.error("Error verifying registration:", error);
		return Response.json(
			{ error: "Failed to verify registration" },
			{ status: 500 },
		);
	}
};
