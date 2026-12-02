import "server-only";

import { fetchStatusUrl, verifyProof } from "@reclaimprotocol/js-sdk";
import { SAMARTH_PROVIDER_ID, SAMARTH_PROVIDER_VERSION } from "./reclaim";
import { RECLAIM_APP_SECRET } from "./reclaim";
import { verificationRequestConfig } from "./verification-request-config";
import { consumeVerifiedProof, getProofRecord, issueAcceptedVerification } from "./verification-db";
import type { ProofBindingDependencies, ReclaimProof } from "./reclaim-proof-binding";

// Shared wiring for authenticated polling and Reclaim callbacks. The app
// secret stays server-side; the SDK verifies witness signatures, provider
// recipe and the Reclaim TEE app/session attestation.
const config = verificationRequestConfig();
export const reclaimVerificationDependencies: ProofBindingDependencies = {
  requestExpectations: {
    providerId: SAMARTH_PROVIDER_ID,
    providerVersion: SAMARTH_PROVIDER_VERSION,
    applicationId: config.applicationId,
    chainId: config.chainId,
    credentialContract: config.credentialContract,
    trustedSigners: config.trustedSigners,
  },
  loadRecord: getProofRecord,
  async loadSession(sessionId) {
    const result = await fetchStatusUrl(sessionId);
    return {
      proofs: Array.isArray(result.session?.proofs) ? result.session.proofs : [],
      statusV2: result.session?.statusV2,
    };
  },
  async verify(proof: ReclaimProof, providerId: string) {
    const result = await verifyProof(proof as unknown as Parameters<typeof verifyProof>[0], {
      providerId,
      providerVersion: SAMARTH_PROVIDER_VERSION,
      teeAttestation: { appSecret: RECLAIM_APP_SECRET },
    });
    return {
      isVerified: result.isVerified,
      isTeeAttestationVerified: result.isTeeAttestationVerified === true,
      context: result.data[0]?.context,
    };
  },
  consume: consumeVerifiedProof,
  issue: issueAcceptedVerification,
};
