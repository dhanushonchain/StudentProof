import { randomBytes } from "node:crypto";
import { getAddress, isAddress, recoverMessageAddress, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const DOMAIN = "StudentProof/ReclaimVerificationRequest/v1";
const PURPOSE = "issue-student-credential";
const MAX_LIFETIME_SECONDS = 15 * 60;
export const MAX_PROOF_AGE_SECONDS = 10 * 60;

export type VerificationRequest = {
  version: 1;
  purpose: typeof PURPOSE;
  requestId: string;
  nonce: string;
  recipient: string;
  verificationRecordId: string;
  reclaimSessionId: string;
  providerId: string;
  providerVersion: string;
  applicationId: string;
  chainId: number;
  credentialContract: string;
  issuedAt: number;
  expiresAt: number;
};

export type SignedVerificationRequest = {
  keyId: string;
  request: VerificationRequest;
  signature: Hex;
};

export class SignedRequestError extends Error {}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

// Array encoding fixes field order even if Reclaim canonicalizes JSON context.
function message(r: VerificationRequest): string {
  return `${DOMAIN}\n${JSON.stringify([
    r.version, r.purpose, r.requestId, r.nonce, r.recipient, r.verificationRecordId,
    r.reclaimSessionId, r.providerId, r.providerVersion, r.applicationId,
    r.chainId, r.credentialContract, r.issuedAt, r.expiresAt,
  ])}`;
}

export async function signVerificationRequest(
  input: Omit<VerificationRequest, "version" | "purpose" | "requestId" | "nonce" | "issuedAt" | "expiresAt">,
  privateKey: Hex,
  keyId: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<SignedVerificationRequest> {
  if (!isAddress(input.recipient) || !isAddress(input.credentialContract)) throw new SignedRequestError("Invalid request address");
  const request: VerificationRequest = {
    version: 1,
    purpose: PURPOSE,
    requestId: `0x${randomBytes(16).toString("hex")}`,
    nonce: `0x${randomBytes(32).toString("hex")}`,
    recipient: getAddress(input.recipient),
    verificationRecordId: input.verificationRecordId,
    reclaimSessionId: input.reclaimSessionId,
    providerId: input.providerId,
    providerVersion: input.providerVersion,
    applicationId: input.applicationId,
    chainId: input.chainId,
    credentialContract: getAddress(input.credentialContract),
    issuedAt: nowSeconds,
    expiresAt: nowSeconds + MAX_LIFETIME_SECONDS,
  };
  return { keyId, request, signature: await privateKeyToAccount(privateKey).signMessage({ message: message(request) }) };
}

export type RequestExpectations = {
  providerId: string;
  providerVersion: string;
  applicationId: string;
  chainId: number;
  credentialContract: string;
  sessionId: string;
  recordId: string;
  recipient?: string;
  proofTimestampS: number;
  trustedSigners: Record<string, string>;
  nowSeconds?: number;
};

export async function verifySignedVerificationRequest(value: unknown, expected: RequestExpectations): Promise<VerificationRequest> {
  if (!object(value) || !object(value.request) || typeof value.keyId !== "string" || typeof value.signature !== "string") {
    throw new SignedRequestError("Missing signed verification request");
  }
  const r = value.request;
  if (r.version !== 1 || r.purpose !== PURPOSE ||
    typeof r.requestId !== "string" || !/^0x[0-9a-f]{32}$/.test(r.requestId) ||
    typeof r.nonce !== "string" || !/^0x[0-9a-f]{64}$/.test(r.nonce) ||
    typeof r.recipient !== "string" || !isAddress(r.recipient) ||
    typeof r.credentialContract !== "string" || !isAddress(r.credentialContract) ||
    typeof r.verificationRecordId !== "string" || typeof r.reclaimSessionId !== "string" ||
    typeof r.providerId !== "string" || typeof r.providerVersion !== "string" ||
    typeof r.applicationId !== "string" || typeof r.chainId !== "number" ||
    typeof r.issuedAt !== "number" || typeof r.expiresAt !== "number" ||
    !Number.isSafeInteger(r.issuedAt) || !Number.isSafeInteger(r.expiresAt) ||
    !Number.isSafeInteger(expected.proofTimestampS)) {
    throw new SignedRequestError("Malformed signed verification request");
  }
  const request = r as VerificationRequest;
  const now = expected.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (request.providerId !== expected.providerId || request.providerVersion !== expected.providerVersion ||
    request.applicationId !== expected.applicationId || request.chainId !== expected.chainId ||
    getAddress(request.credentialContract) !== getAddress(expected.credentialContract) ||
    request.reclaimSessionId !== expected.sessionId || request.verificationRecordId !== expected.recordId ||
    (expected.recipient && getAddress(request.recipient) !== getAddress(expected.recipient))) {
    throw new SignedRequestError("Signed request does not match verification target");
  }
  if (request.issuedAt > now + 120 || request.expiresAt <= now || request.expiresAt <= request.issuedAt ||
    request.expiresAt - request.issuedAt > MAX_LIFETIME_SECONDS ||
    expected.proofTimestampS < request.issuedAt - 120 || expected.proofTimestampS > request.expiresAt ||
    expected.proofTimestampS > now + 120 || now - expected.proofTimestampS > MAX_PROOF_AGE_SECONDS) {
    throw new SignedRequestError("Verification request or proof has expired");
  }
  const signer = expected.trustedSigners[value.keyId];
  if (!signer || !isAddress(signer) || !/^0x[0-9a-fA-F]{130}$/.test(value.signature)) {
    throw new SignedRequestError("Untrusted verification request signer");
  }
  let recovered: string;
  try {
    recovered = await recoverMessageAddress({ message: message(request), signature: value.signature as Hex });
  } catch {
    throw new SignedRequestError("Invalid verification request signature");
  }
  if (getAddress(recovered) !== getAddress(signer)) throw new SignedRequestError("Invalid verification request signature");
  return request;
}
