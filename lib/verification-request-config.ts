import "server-only";

import { getAddress, isAddress, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { avalancheFuji } from "viem/chains";
import { RECLAIM_APP_ID, RECLAIM_APP_SECRET, SAMARTH_PROVIDER_ID, SAMARTH_PROVIDER_VERSION } from "./reclaim";

// The dedicated key can be rotated independently. The existing Reclaim app
// secret is a compatibility fallback until deployments configure one.
export function verificationRequestConfig() {
  const privateKey = (process.env.VERIFICATION_REQUEST_PRIVATE_KEY || RECLAIM_APP_SECRET) as Hex;
  const credentialContract = process.env.STUDENT_CREDENTIAL_REGISTRY_ADDRESS;
  if (!credentialContract || !isAddress(credentialContract)) throw new Error("Credential contract address is not configured");
  const signerAddress = privateKeyToAccount(privateKey).address;
  const keyId = process.env.VERIFICATION_REQUEST_KEY_ID || signerAddress;
  let oldSigners: Record<string, string> = {};
  if (process.env.VERIFICATION_REQUEST_TRUSTED_SIGNERS) {
    const parsed: unknown = JSON.parse(process.env.VERIFICATION_REQUEST_TRUSTED_SIGNERS);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid trusted signer configuration");
    oldSigners = parsed as Record<string, string>;
    if (Object.values(oldSigners).some((value) => typeof value !== "string" || !isAddress(value))) {
      throw new Error("Invalid trusted signer address");
    }
  }
  return {
    privateKey,
    keyId,
    trustedSigners: { ...oldSigners, [keyId]: signerAddress },
    providerId: SAMARTH_PROVIDER_ID,
    providerVersion: SAMARTH_PROVIDER_VERSION,
    applicationId: RECLAIM_APP_ID,
    chainId: avalancheFuji.id,
    credentialContract: getAddress(credentialContract),
  };
}
