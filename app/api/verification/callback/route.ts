import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// The callback body is untrusted. Its context only locates a candidate row.
// The shared validator verifies witness signatures, TEE attestation, the
// signed request and recipient before the database replay transition.
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Malformed proof payload" }, { status: 400 });
  }
  const proof = Array.isArray(body) && body.length === 1 ? body[0] : body;
  if (!proof || typeof proof !== "object" || !("claimData" in proof)) {
    return NextResponse.json({ error: "Malformed proof payload" }, { status: 400 });
  }


  let recordId: unknown;
  try {
    const claimData = (proof as { claimData?: { context?: unknown } }).claimData;
    if (typeof claimData?.context !== "string") throw new Error("Missing context");
    recordId = JSON.parse(claimData.context)?.verificationRecordId;
  } catch {
    return NextResponse.json({ error: "Malformed proof context" }, { status: 400 });
  }
  if (typeof recordId !== "string" || recordId.length === 0 || recordId.length > 100) {
    return NextResponse.json({ error: "Missing verification record" }, { status: 400 });
  }

  const { processReclaimProof, ProofBindingError } = await import("@/lib/reclaim-proof-binding");
  try {
    const { reclaimVerificationDependencies } = await import("@/lib/reclaim-verification");
    await processReclaimProof(
      { recordId, callbackProof: proof },
      reclaimVerificationDependencies
    );
    return NextResponse.json({ verified: true });
  } catch (error) {
    if (error instanceof ProofBindingError) {
      return NextResponse.json({ verified: false, error: "Proof does not match this verification" }, { status: 400 });
    }
    console.error("[Verification] Callback processing unavailable");
    return NextResponse.json({ verified: false, error: "Verification temporarily unavailable" }, { status: 503 });
  }
}
