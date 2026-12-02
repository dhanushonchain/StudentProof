import { getIdentifierFromClaimInfo } from "@reclaimprotocol/js-sdk";
import { verifySignedVerificationRequest, type RequestExpectations } from "./signed-verification-request";

export type ProofRecord = {
  id: string;
  userId: string;
  walletAddress: string;
  status: string;
  provider: string;
  reclaimSessionId: string | null;
  proofReference: string | null;
};

export type ReclaimProof = {
  identifier: string;
  signatures?: string[];
  claimData: {
    provider: string;
    parameters: string;
    context: string;
    timestampS: number;
  };
  [key: string]: unknown;
};

export type ProofBindingDependencies = {
  requestExpectations: Omit<RequestExpectations, "sessionId" | "recordId" | "recipient" | "proofTimestampS">;
  loadRecord(recordId: string): Promise<ProofRecord | null>;
  loadSession(sessionId: string): Promise<{ proofs: unknown[]; statusV2?: string }>;
  verify(proof: ReclaimProof, providerId: string): Promise<{ isVerified: boolean; isTeeAttestationVerified: boolean; context?: unknown }>;
  consume(input: { recordId: string; userId: string; sessionId: string; proofId: string }): Promise<"accepted" | "already" | "rejected">;
  issue(recordId: string): Promise<void>;
};

export class ProofBindingError extends Error {}

export function resolveExpectedSessionId(stored: string | null, supplied: string | null): string {
  if (!stored || (supplied !== null && supplied !== stored)) {
    throw new ProofBindingError("Verification session does not match");
  }
  return stored;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function asProof(value: unknown): ReclaimProof {
  if (!isObject(value) || typeof value.identifier !== "string" || !isObject(value.claimData)) {
    throw new ProofBindingError("Malformed Reclaim proof");
  }
  const claimData = value.claimData;
  if (typeof claimData.provider !== "string" || typeof claimData.parameters !== "string" || typeof claimData.context !== "string" || !Number.isSafeInteger(claimData.timestampS)) {
    throw new ProofBindingError("Malformed Reclaim claim");
  }
  return value as ReclaimProof;
}

function proofId(proof: ReclaimProof): string {
  try {
    // The installed SDK signs this derived claim identifier, rather than
    // trusting either caller-supplied `identifier` field in isolation.
    const identifier = getIdentifierFromClaimInfo(proof.claimData);
    if (!/^0x[0-9a-f]{64}$/.test(identifier) || proof.identifier.toLowerCase() !== identifier) {
      throw new ProofBindingError("Reclaim proof identifier does not match its claim");
    }
    return identifier;
  } catch {
    throw new ProofBindingError("Malformed Reclaim proof identifier");
  }
}

function bindingContext(value: unknown, recordId: string, sessionId: string): void {
  if (!isObject(value) || value.verificationRecordId !== recordId || value.reclaimSessionId !== sessionId) {
    throw new ProofBindingError("Proof is not bound to this verification session");
  }
  if (value.attestationNonceData !== undefined) {
    if (!isObject(value.attestationNonceData) || value.attestationNonceData.sessionId !== sessionId) {
      throw new ProofBindingError("Attestation session does not match");
    }
  }
}

// This check has no database dependency. The caller must still consume the
// proof in the database ledger before issuance; TEE attestation is not replay
// protection. Only the SDK-verified signed claim context is accepted here.
export async function verifyCryptographicProof(
  proof: ReclaimProof,
  verified: { isVerified: boolean; isTeeAttestationVerified: boolean; context?: unknown },
  expected: Omit<RequestExpectations, "sessionId" | "recordId" | "recipient" | "proofTimestampS">,
): Promise<{ proofId: string; recipient: string; recordId: string; sessionId: string }> {
  const identifier = proofId(proof);
  if (proof.claimData.provider !== "http" || !verified.isVerified || verified.isTeeAttestationVerified !== true) {
    throw new ProofBindingError("Reclaim proof or TEE attestation failed");
  }
  if (!isObject(verified.context) || !isObject(verified.context.studentProofRequest) ||
    !isObject(verified.context.studentProofRequest.request)) {
    throw new ProofBindingError("Missing authenticated request context");
  }
  const context = verified.context;
  const envelope = context.studentProofRequest as Record<string, unknown>;
  const candidate = envelope.request as Record<string, unknown>;
  if (typeof candidate.verificationRecordId !== "string" || typeof candidate.reclaimSessionId !== "string") {
    throw new ProofBindingError("Malformed request binding");
  }
  bindingContext(context, candidate.verificationRecordId, candidate.reclaimSessionId);
  let signed;
  try {
    signed = await verifySignedVerificationRequest(context.studentProofRequest, {
      ...expected,
      recordId: candidate.verificationRecordId,
      sessionId: candidate.reclaimSessionId,
      proofTimestampS: proof.claimData.timestampS,
    });
  } catch {
    throw new ProofBindingError("Invalid signed verification request");
  }
  return { proofId: identifier, recipient: signed.recipient, recordId: signed.verificationRecordId, sessionId: signed.reclaimSessionId };
}

export async function processReclaimProof(
  input: { recordId: string; walletAddress?: string; callbackProof?: unknown },
  deps: ProofBindingDependencies
): Promise<{ status: "accepted" | "already" | "pending"; sessionStatus?: string }> {
  const record = await deps.loadRecord(input.recordId);
  if (!record || record.provider !== "reclaim" || (record.status !== "pending" && record.status !== "verified")) {
    throw new ProofBindingError("Verification record is not eligible");
  }
  if (input.walletAddress !== undefined && record.walletAddress !== input.walletAddress) {
    throw new ProofBindingError("Verification record does not belong to this student");
  }
  const sessionId = resolveExpectedSessionId(record.reclaimSessionId, null);
  // The custom webhook receives the signed proof directly. Reclaim need not
  // publish it in fetchStatusUrl first. Polling obtains the same proof there.
  const session = input.callbackProof === undefined ? await deps.loadSession(sessionId) : null;
  if (session && session.proofs.length === 0) return { status: "pending", sessionStatus: session.statusV2 };
  if (session && session.proofs.length !== 1) throw new ProofBindingError("Unexpected number of Reclaim proofs");
  const proof = asProof(input.callbackProof ?? session?.proofs[0]);
  const verified = await deps.verify(proof, deps.requestExpectations.providerId);
  const bound = await verifyCryptographicProof(proof, verified, deps.requestExpectations);
  if (bound.recordId !== record.id || bound.sessionId !== sessionId || bound.recipient.toLowerCase() !== record.walletAddress.toLowerCase()) {
    throw new ProofBindingError("Signed request does not belong to this verification record");
  }
  // Polling is authenticated; callbacks have no logged-in user. In both cases
  // the signed recipient is the sole candidate, and must equal record owner.
  if (input.walletAddress !== undefined && bound.recipient.toLowerCase() !== input.walletAddress.toLowerCase()) {
    throw new ProofBindingError("Signed recipient does not match authenticated student");
  }

  const transition = await deps.consume({ recordId: record.id, userId: record.userId, sessionId, proofId: bound.proofId });
  if (transition === "rejected") throw new ProofBindingError("Proof has already been used or record is no longer pending");
  if (transition === "accepted") await deps.issue(record.id);
  return { status: transition };
}
