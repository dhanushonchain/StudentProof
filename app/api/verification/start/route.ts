import { auth } from "@/auth";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await auth();
  const walletAddress = session?.user?.walletPublicKey;

  if (!walletAddress) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }


  const { createVerificationRecord, setReclaimSessionId } = await import("@/lib/verification-db");
  const { RECLAIM_APP_ID, RECLAIM_APP_SECRET, SAMARTH_PROVIDER_ID, SAMARTH_PROVIDER_VERSION } = await import("@/lib/reclaim");
  const { ReclaimProofRequest } = await import("@reclaimprotocol/js-sdk");
  const { verificationRequestConfig } = await import("@/lib/verification-request-config");
  const { signVerificationRequest } = await import("@/lib/signed-verification-request");

  const record = await createVerificationRecord(walletAddress);

  // Reclaim calls below can fail (bad provider config, Reclaim outage,
  // network error). The pending record already exists, so a later retry
  // simply starts a fresh session — but the student must get actionable
  // JSON, never a 500 HTML page or internal details.
  try {
    const reclaimProofRequest = await ReclaimProofRequest.init(RECLAIM_APP_ID, RECLAIM_APP_SECRET, SAMARTH_PROVIDER_ID, {
      providerVersion: SAMARTH_PROVIDER_VERSION,
    });

    const publicUrl = process.env.PUBLIC_URL;
    if (publicUrl) {
      reclaimProofRequest.setAppCallbackUrl(`${publicUrl}/api/verification/callback`, true);
    } else {
      console.warn(
        "[Verification] PUBLIC_URL not set — no webhook configured; relying on active status polling via fetchStatusUrl instead"
      );
    }

    // Reclaim creates its session during init. Sign that exact session ID,
    // then place the signed request in the claim context before generating
    // the URL; setJsonContext also adds Reclaim's TEE nonce context.
    const sessionId = reclaimProofRequest.getSessionId();
    const selectedProvider = reclaimProofRequest.getProviderVersion();
    if (selectedProvider.providerId !== SAMARTH_PROVIDER_ID || selectedProvider.providerVersion !== SAMARTH_PROVIDER_VERSION) {
      throw new Error("Reclaim selected an unexpected provider version");
    }
    const config = verificationRequestConfig();
    const signedRequest = await signVerificationRequest({
      recipient: walletAddress,
      verificationRecordId: record.id,
      reclaimSessionId: sessionId,
      providerId: SAMARTH_PROVIDER_ID,
      providerVersion: SAMARTH_PROVIDER_VERSION,
      applicationId: RECLAIM_APP_ID,
      chainId: config.chainId,
      credentialContract: config.credentialContract,
    }, config.privateKey, config.keyId);
    reclaimProofRequest.setJsonContext({ verificationRecordId: record.id, studentProofRequest: signedRequest });

    const requestUrl = await reclaimProofRequest.getRequestUrl();

    await setReclaimSessionId(record.id, sessionId);

    return NextResponse.json({ requestUrl, verificationId: record.id, sessionId });
  } catch {
    console.error("[Verification] Failed to start Reclaim session");
    return NextResponse.json(
      { error: "Verification could not start right now. Wait a moment and try again." },
      { status: 502 }
    );
  }
}
