import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { APIRoute } from "astro";
import { prisma } from "@/lib/db";
import {
	clearSignInChallenge,
	credentialIdFromBase64url,
	credentialIdFromLegacyBase64urlString,
	getAndValidateChallenge,
	parseTransports,
} from "@/lib/webauthn";
import { issueSession } from "../../../../lib/session";

export const POST: APIRoute = async ({ request, cookies }) => {
	try {
		const body: AuthenticationResponseJSON = await request.json();

		if (!body.rawId || !body.id) {
			return Response.json(
				{ error: "Credential ID is required" },
				{ status: 400 },
			);
		}

		const findCredential = (credentialId: Uint8Array<ArrayBuffer>) =>
			prisma.webAuthnCredential.findFirst({
				where: { credentialId },
				include: { user: { select: { id: true } } },
			});

		const credential =
			(await findCredential(credentialIdFromBase64url(body.rawId))) ??
			(await findCredential(credentialIdFromLegacyBase64urlString(body.rawId)));

		if (!credential) {
			return Response.json({ error: "Credential not found" }, { status: 404 });
		}

		const storedChallenge = await getAndValidateChallenge(credential.user.id);
		if (!storedChallenge) {
			return Response.json(
				{ error: "Invalid or expired challenge" },
				{ status: 400 },
			);
		}

		const verification = await verifyAuthenticationResponse({
			response: body,
			expectedChallenge: storedChallenge,
			expectedOrigin: process.env.PUBLIC_APP_URL || "http://localhost:3000",
			expectedRPID: process.env.PUBLIC_RP_ID || "localhost",
			credential: {
				id: Buffer.from(credential.credentialId).toString("base64url"),
				publicKey: credential.credentialPublicKey,
				counter: credential.counter,
				transports: credential.transports
					? parseTransports(credential.transports)
					: undefined,
			},
		});

		if (!verification.verified) {
			return Response.json({ error: "Verification failed" }, { status: 400 });
		}

		await prisma.webAuthnCredential.update({
			where: { id: credential.id },
			data: { counter: verification.authenticationInfo.newCounter },
		});

		await clearSignInChallenge(storedChallenge);

		issueSession(cookies, credential.user.id, false);
		return Response.json({ verified: true, userId: credential.user.id });
	} catch (error) {
		console.error("Error verifying authentication:", error);
		return Response.json(
			{ error: "Failed to verify authentication" },
			{ status: 500 },
		);
	}
};
