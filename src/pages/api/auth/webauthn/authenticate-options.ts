import { generateAuthenticationOptions } from "@simplewebauthn/server";
import type { APIRoute } from "astro";
import { prisma } from "@/lib/db";
import { credentialIdToBase64url, storeSignInChallenge } from "@/lib/webauthn";

export const POST: APIRoute = async () => {
	try {
		const credentials = await prisma.webAuthnCredential.findMany({
			select: { credentialId: true },
		});

		if (credentials.length === 0) {
			return Response.json(
				{ error: "No passkeys registered" },
				{ status: 400 },
			);
		}

		const options = await generateAuthenticationOptions({
			rpID: process.env.PUBLIC_RP_ID || "localhost",
			userVerification: "preferred",
			allowCredentials: credentials.map((cred) => ({
				id: credentialIdToBase64url(cred.credentialId),
			})),
		});

		await storeSignInChallenge(options.challenge);

		return Response.json(options);
	} catch (error) {
		console.error("Error generating authentication options:", error);
		return Response.json(
			{ error: "Failed to generate authentication options" },
			{ status: 500 },
		);
	}
};
