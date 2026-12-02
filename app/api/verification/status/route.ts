import { auth } from "@/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const TERMINAL_FAILURE_STATUSES = new Set(["PROOF_GENERATION_FAILED", "PROOF_SUBMISSION_FAILED", "SESSION_CANCELLED"]);

// Poll only the signed-in student's latest, database-stored Reclaim session.
// The optional browser sessionId is a consistency check, never a lookup key.
export async function GET(req: NextRequest) {
  const session = await auth();
  const walletAddress = session?.user?.walletPublicKey;
  if (!walletAddress) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { getLatestVerification, markFailed } = await import("@/lib/verification-db");
  const { processReclaimProof, resolveExpectedSessionId, ProofBindingError } = await import("@/lib/reclaim-proof-binding");
  let verification = await getLatestVerification(walletAddress);
  const suppliedSessionId = req.nextUrl.searchParams.get("sessionId");
  let expectedSessionId: string | null = null;
  try {
    if (verification?.reclaimSessionId || suppliedSessionId !== null) {
      expectedSessionId = resolveExpectedSessionId(verification?.reclaimSessionId ?? null, suppliedSessionId);
    }
  } catch {
    return NextResponse.json({ error: "Verification session does not match" }, { status: 400 });
  }

  if (verification?.status === "pending" && expectedSessionId) {
    try {
      const { reclaimVerificationDependencies } = await import("@/lib/reclaim-verification");
      const outcome = await processReclaimProof(
        { recordId: verification.id, walletAddress },
        reclaimVerificationDependencies
      );
      if (outcome.status === "pending" && outcome.sessionStatus && TERMINAL_FAILURE_STATUSES.has(outcome.sessionStatus)) {
        await markFailed(verification.id, expectedSessionId);
      }
      verification = await getLatestVerification(walletAddress);
    } catch (error) {
      // Bad proof data cannot cause a verified or failed state transition.
      // Reclaim/DB outages leave the record pending for a later safe retry.
      if (!(error instanceof ProofBindingError)) console.error("[Verification] Status check unavailable");
    }
  }

  return NextResponse.json({ verification });
}
