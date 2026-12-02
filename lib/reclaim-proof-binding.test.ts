import assert from "node:assert/strict";
import { test } from "node:test";
import { getIdentifierFromClaimInfo } from "@reclaimprotocol/js-sdk";
import { privateKeyToAccount } from "viem/accounts";
import { processReclaimProof, resolveExpectedSessionId, verifyCryptographicProof, type ProofBindingDependencies, type ProofRecord, type ReclaimProof } from "./reclaim-proof-binding";
import { signVerificationRequest, verifySignedVerificationRequest } from "./signed-verification-request";

const KEY = `0x${"11".repeat(32)}` as const;
const SIGNER = privateKeyToAccount(KEY).address;
const WALLET_A = "0x0000000000000000000000000000000000000001";
const WALLET_B = "0x0000000000000000000000000000000000000002";
const CONTRACT = "0x0000000000000000000000000000000000000003";
const PROVIDER = "b56fb3c1-4bef-4150-81c0-0d2309f05e7c";
const NOW = Math.floor(Date.now() / 1000);
const base = { providerId: PROVIDER, providerVersion: "1.0.0", applicationId: "app-test", chainId: 43113, credentialContract: CONTRACT, trustedSigners: { current: SIGNER }, nowSeconds: NOW };

async function fixture(recordId = "record-a", sessionId = "session-a", recipient = WALLET_A, overrides: Record<string, unknown> = {}) {
  const signed = await signVerificationRequest({ recipient, verificationRecordId: recordId, reclaimSessionId: sessionId, providerId: PROVIDER, providerVersion: "1.0.0", applicationId: "app-test", chainId: 43113, credentialContract: CONTRACT }, KEY, "current", NOW - 30);
  const context = { verificationRecordId: recordId, reclaimSessionId: sessionId, studentProofRequest: signed, attestationNonceData: { sessionId }, ...overrides };
  const claimData = { provider: "http", parameters: "{}", context: JSON.stringify(context), owner: WALLET_A, timestampS: NOW - 10, epoch: 1, identifier: "unused" };
  const proof: ReclaimProof = { identifier: getIdentifierFromClaimInfo(claimData), claimData, signatures: ["mock-attestor-signature"], teeAttestation: { mock: true } };
  return { proof, signed, context };
}

async function setup() {
  const a = await fixture();
  const b = await fixture("record-b", "session-b", WALLET_B);
  const records = new Map<string, ProofRecord>([
    ["record-a", { id: "record-a", userId: "user-a", walletAddress: WALLET_A, status: "pending", provider: "reclaim", reclaimSessionId: "session-a", proofReference: null }],
    ["record-b", { id: "record-b", userId: "user-b", walletAddress: WALLET_B, status: "pending", provider: "reclaim", reclaimSessionId: "session-b", proofReference: null }],
  ]);
  const proofs = new Map([["session-a", [a.proof]], ["session-b", [b.proof]]]);
  const used = new Set<string>();
  const issued: string[] = [];
  const deps: ProofBindingDependencies = {
    requestExpectations: { ...base },
    async loadRecord(id) { return records.get(id) ?? null; },
    async loadSession(id) { return { proofs: proofs.get(id) ?? [], statusV2: "PROOF_SUBMITTED" }; },
    async verify(p, providerId) { return { isVerified: providerId === PROVIDER && p.signatures?.[0] === "mock-attestor-signature", isTeeAttestationVerified: !!p.teeAttestation, context: JSON.parse(p.claimData.context) }; },
    async consume(input) {
      const r = records.get(input.recordId);
      if (!r || r.userId !== input.userId || r.reclaimSessionId !== input.sessionId || r.status === "failed") return "rejected";
      if (r.status === "verified") return r.proofReference === input.proofId ? "already" : "rejected";
      if (used.has(input.proofId)) return "rejected";
      used.add(input.proofId); r.status = "verified"; r.proofReference = input.proofId; return "accepted";
    },
    async issue(id) { issued.push(id); },
  };
  return { a, b, records, proofs, used, issued, deps };
}

function rehash(proof: ReclaimProof, context: unknown, timestampS = proof.claimData.timestampS): ReclaimProof {
  const claimData = { ...proof.claimData, context: JSON.stringify(context), timestampS };
  return { ...proof, claimData, identifier: getIdentifierFromClaimInfo(claimData) };
}

test("correct signed request and proof authorize one issuance; duplicate callback is idempotent", async () => {
  const s = await setup();
  assert.equal((await processReclaimProof({ recordId: "record-a", walletAddress: WALLET_A }, s.deps)).status, "accepted");
  assert.equal((await processReclaimProof({ recordId: "record-a", callbackProof: s.a.proof }, s.deps)).status, "already");
  assert.deepEqual(s.issued, ["record-a"]);
});

test("independent cryptographic verification needs no database; issuance still needs consumption", async () => {
  const s = await setup();
  const verified = await s.deps.verify(s.a.proof, PROVIDER);
  const result = await verifyCryptographicProof(s.a.proof, verified, { ...base });
  assert.equal(result.recipient.toLowerCase(), WALLET_A.toLowerCase());
  s.deps.consume = async () => { throw new Error("database unavailable"); };
  await assert.rejects(processReclaimProof({ recordId: "record-a" }, s.deps), /database unavailable/);
  assert.deepEqual(s.issued, []);
});

test("wrong recipient, cross-account substitution and browser session substitution fail", async () => {
  const s = await setup();
  await assert.rejects(processReclaimProof({ recordId: "record-a", walletAddress: WALLET_B }, s.deps));
  s.proofs.set("session-a", [s.b.proof]);
  await assert.rejects(processReclaimProof({ recordId: "record-a" }, s.deps));
  assert.throws(() => resolveExpectedSessionId("session-a", "session-b"));
  assert.deepEqual(s.issued, []);
});

test("tampered wallet, nonce, request ID, provider, chain, contract, expiry and session fail signature or target checks", async () => {
  const s = await setup();
  const request = s.a.signed.request;
  const variants: Partial<typeof request>[] = [
    { recipient: WALLET_B }, { nonce: `0x${"22".repeat(32)}` }, { requestId: `0x${"22".repeat(16)}` },
    { providerId: "other" }, { chainId: 1 }, { credentialContract: WALLET_B },
    { expiresAt: NOW + 1000 }, { reclaimSessionId: "session-b" },
    { verificationRecordId: "record-b" }, { applicationId: "other" }, { providerVersion: "2.0.0" },
  ];
  for (const variant of variants) {
    const signed = { ...s.a.signed, request: { ...request, ...variant } };
    await assert.rejects(verifySignedVerificationRequest(signed, { ...base, recordId: "record-a", sessionId: "session-a", recipient: WALLET_A, proofTimestampS: NOW - 10 }), JSON.stringify(variant));
  }
  assert.deepEqual(s.issued, []);
});

test("expired request, stale proof and future proof fail closed", async () => {
  const s = await setup();
  await assert.rejects(verifySignedVerificationRequest(s.a.signed, { ...base, recordId: "record-a", sessionId: "session-a", recipient: WALLET_A, proofTimestampS: NOW - 10, nowSeconds: NOW + 1000 }));
  await assert.rejects(verifySignedVerificationRequest(s.a.signed, { ...base, recordId: "record-a", sessionId: "session-a", recipient: WALLET_A, proofTimestampS: NOW - 700 }));
  await assert.rejects(verifySignedVerificationRequest(s.a.signed, { ...base, recordId: "record-a", sessionId: "session-a", recipient: WALLET_A, proofTimestampS: NOW + 130 }));
});

test("unknown signing key fails; an explicitly trusted retired key remains verifiable", async () => {
  const s = await setup();
  const retired = await signVerificationRequest({ recipient: WALLET_A, verificationRecordId: "record-a", reclaimSessionId: "session-a", providerId: PROVIDER, providerVersion: "1.0.0", applicationId: "app-test", chainId: 43113, credentialContract: CONTRACT }, KEY, "retired", NOW - 30);
  await assert.rejects(verifySignedVerificationRequest(retired, { ...base, recordId: "record-a", sessionId: "session-a", recipient: WALLET_A, proofTimestampS: NOW - 10 }));
  assert.equal((await verifySignedVerificationRequest(retired, { ...base, trustedSigners: { retired: SIGNER }, recordId: "record-a", sessionId: "session-a", recipient: WALLET_A, proofTimestampS: NOW - 10 })).recipient.toLowerCase(), WALLET_A.toLowerCase());
  assert.ok(s.a.signed.signature);
});

test("missing or invalid TEE, invalid witness signature and wrong provider fail", async () => {
  const s = await setup();
  for (const outcome of [{ isVerified: true, isTeeAttestationVerified: false, context: s.a.context }, { isVerified: false, isTeeAttestationVerified: true, context: s.a.context }]) {
    await assert.rejects(verifyCryptographicProof(s.a.proof, outcome, { ...base }));
  }
  s.deps.verify = async () => ({ isVerified: true, isTeeAttestationVerified: false, context: s.a.context });
  await assert.rejects(processReclaimProof({ recordId: "record-a" }, s.deps));
  s.deps.requestExpectations.providerId = "wrong";
  await assert.rejects(processReclaimProof({ recordId: "record-a" }, s.deps));
});

test("forged callback context and modified signed request cannot issue", async () => {
  const s = await setup();
  const forged = rehash(s.a.proof, { ...s.a.context, studentProofRequest: { ...s.a.signed, request: { ...s.a.signed.request, recipient: WALLET_B } } });
  await assert.rejects(processReclaimProof({ recordId: "record-a", callbackProof: forged }, s.deps));
  const alteredContext = rehash(s.a.proof, { ...s.a.context, reclaimSessionId: "session-b" });
  await assert.rejects(processReclaimProof({ recordId: "record-a", callbackProof: alteredContext }, s.deps));
  assert.deepEqual(s.issued, []);
});

test("missing signed context, mismatched TEE session, and modified claim identifier fail", async () => {
  const s = await setup();
  const common = { ...base };
  await assert.rejects(verifyCryptographicProof(s.a.proof, { isVerified: true, isTeeAttestationVerified: true, context: { verificationRecordId: "record-a", reclaimSessionId: "session-a" } }, common));
  await assert.rejects(verifyCryptographicProof(s.a.proof, { isVerified: true, isTeeAttestationVerified: true, context: { ...s.a.context, attestationNonceData: { sessionId: "session-b" } } }, common));
  await assert.rejects(verifyCryptographicProof({ ...s.a.proof, identifier: `0x${"00".repeat(32)}` }, { isVerified: true, isTeeAttestationVerified: true, context: s.a.context }, common));
});

test("replay on another record and failed or superseded record cannot issue", async () => {
  const s = await setup();
  await processReclaimProof({ recordId: "record-a" }, s.deps);
  s.records.get("record-b")!.reclaimSessionId = "session-a";
  await assert.rejects(processReclaimProof({ recordId: "record-b", callbackProof: s.a.proof }, s.deps));
  s.records.get("record-b")!.status = "failed";
  await assert.rejects(processReclaimProof({ recordId: "record-b", callbackProof: s.b.proof }, s.deps));
  assert.deepEqual(s.issued, ["record-a"]);
});

test("concurrent callback and polling authorize once; mint failure leaves verified record", async () => {
  const s = await setup();
  const results = await Promise.all([processReclaimProof({ recordId: "record-a" }, s.deps), processReclaimProof({ recordId: "record-a", callbackProof: s.a.proof }, s.deps)]);
  assert.deepEqual(results.map(x => x.status).sort(), ["accepted", "already"]);
  assert.deepEqual(s.issued, ["record-a"]);
  const t = await setup();
  t.deps.issue = async () => { throw new Error("mint failed"); };
  await assert.rejects(processReclaimProof({ recordId: "record-a" }, t.deps), /mint failed/);
  assert.equal(t.records.get("record-a")?.status, "verified");
});
