# StudentProof: database-independent verification security review

Status: **Broader database-independent replay architecture remains blocked** by the unresolved same-human identity link and the absence of onchain atomic proof consumption. A later, narrower phase implemented server-signed proof-to-request and recipient binding with required Reclaim TEE verification; see `lib/signed-verification-request.ts`, `lib/reclaim-proof-binding.ts`, and `ONCHAIN_PROOF_CONSUMPTION_DESIGN.md`. The PostgreSQL proof-consumption ledger remains the replay authority. No contract or deployment change has been made.

## What the current code guarantees

The current local flow is Google sign-in (`auth.ts`), a server-signed request for an authenticated Reclaim session (`app/api/verification/start/route.ts`), the University of Mumbai SAMARTH provider (`lib/reclaim.ts`), SDK witness, recipe and TEE verification plus signed-request validation and database proof consumption (`lib/reclaim-proof-binding.ts`, `lib/reclaim-verification.ts`, `lib/verification-db.ts`), and a mint by an authorized backend key (`lib/credential-contract.ts`, `contracts/src/StudentCredentialRegistry.sol`). The deployed-style contract has no proof-consumption mapping; it trusts the minter to decide whether the proof is eligible. PostgreSQL remains the replay ledger. No V2 contract has been deployed or retained.

```mermaid
flowchart LR
  Google[Google session] --> Start[Reclaim session]
  Start --> Samarth[SAMARTH portal]
  Samarth --> Proof[Attestor-signed proof]
  Proof --> DB[PostgreSQL record + proof ledger]
  DB --> Minter[Authorized minter]
  Minter --> Registry[Fuji credential registry]
```

## Cryptographic evidence and the blocker

The installed `@reclaimprotocol/js-sdk` computes a claim identifier from `provider`, `parameters`, and canonicalized `context`; witness signing uses that identifier (`node_modules/@reclaimprotocol/js-sdk/dist/index.js`, lines 902-928). `verifyProof` verifies witness signatures and the pinned provider recipe (same file, lines 2415-2447); its `data[0].context` is parsed from that signed claim (lines 629-640). `setJsonContext` includes the Reclaim session ID (lines 3070-3087). [Reclaim's official SDK guide](https://github.com/reclaimprotocol/reclaim-js-sdk#proof-verification) also distinguishes signature validation from replay prevention. Therefore a correctly verified proof cryptographically authenticates the context bytes. A StudentProof signed request embedded in that context can bind a proof to a request and wallet; unverified callback JSON cannot.

However, the published SAMARTH provider version `1.0.0` exposes `enrolmentnumber` (OPRF-hashed), `programmecode`, and `admissionyearcycle` from a programme page. It does **not** expose a university identity field that can be securely compared with the Google subject or derived wallet. Reclaim Builder's read-only `get_provider` and `get_provider_version` responses were inspected on 2026-12-02. A valid proof shows access to an academic record; it does not establish that the Google account holder is the person named by that record, nor explicit current enrollment.

**Security inference, not a live exploit demonstration:** an enrolled person A could complete a Reclaim request issued for Google account B (for example, B shares the request URL). The Reclaim attestor would sign the request context as supplied. A StudentProof server signature on B's request proves that the request was issued to B; it does not prove that the SAMARTH account belongs to B. An onchain commitment prevents a second mint, but the **first** mint to B could still be based on A's academic record. This violates the requested student-binding success criterion. No cryptographic rearrangement of nonce, request ID, session ID, wallet commitment, or contract address repairs that missing identity link.

## Conditional target architecture

Proceed only after the university proof can attest a stable identity attribute that can be compared to a trusted attribute of the authenticated student, or an equivalent independently reviewed binding is available.

```mermaid
flowchart LR
  Google[Authenticated Google account] --> Request[StudentProof signed request]
  Request --> Reclaim[Reclaim signed context + university identity attribute]
  Reclaim --> Match[Verify same-student identity match]
  Match --> Mint[Authorized minter]
  Mint --> V2[New registry: atomic proof commitment consumption + mint]
  V2 --> Cache[Optional PostgreSQL dashboard cache]
```

The signed request should include a random nonce, request ID, expiry, purpose, format version, provider/version, chain ID, target contract, Reclaim session ID and a commitment to the authenticated account and recipient. Use a separate asymmetric server key with domain separation. Verify the Reclaim proof, signed context, request signature, expiry, domain, recipient, and the **same-student identity match** before minting. Keep proof bytes, Google IDs, email and academic fields offchain.

The existing immutable registry cannot be upgraded. A new credential registry must atomically mark a domain-separated proof commitment and request digest consumed and mint a soulbound credential in one transaction. A failed mint must revert both state writes. The contract must enforce an authorized minter, trusted provider, one-year validity and revocation. Two concurrent transactions for one commitment must yield one successful mint. A random nonce by itself is insufficient replay protection. The old registry remains readable for historical NFTs; the new registry becomes authoritative for new issuance only after deployment and a reviewed cutover. The backend must reconcile confirmed onchain events and tolerate an unavailable database. A timeout without a confirmed receipt must remain pending.

## Alternatives considered

| Approach | Result |
| --- | --- |
| Keep the database proof ledger | Preserves current flow but does not meet database-independent replay protection. |
| Separate replay contract plus existing registry | Two transactions cannot make consumption and mint atomic, because the existing registry has no hook into the replay contract. |
| New registry with embedded replay state | Appropriate **after** identity binding is solved; requires deployment and dual-registry reads for old NFTs. |

## Threat model and residual trust

| Threat | Required control or remaining risk |
| --- | --- |
| Stolen signed request or shared request URL | A signature binds the request to B's wallet but does not stop A using their university account to satisfy it. This is the blocking gap. |
| Stolen Reclaim proof or repeated callback | The verified context and signed request prevent retargeting; onchain consumption must prevent repeat minting. |
| Compromised session cookie | Attacker can request verification for that Google account until the session expires or is revoked. |
| Compromised request-signing key | Forged StudentProof requests become possible; Reclaim proof and minter controls still matter. Rotation invalidates outstanding requests unless key IDs and overlap are designed. |
| Compromised authorized minter | Can mint credentials without validating any proof. The proposed contract trusts the minter; this is not fully decentralized proof verification. |
| Cross-chain or cross-contract replay | Signed request must pin chain and contract, while commitment derivation must include those domains. Existing old registry cannot enforce this. |
| Multiple Google accounts | No same-human deduplication exists; one person may receive multiple wallets and credentials. |
| False current-enrollment claim | SAMARTH programme data does not explicitly assert present enrollment. An eligibility policy needs a stronger field or periodic refresh/revocation. |
| Permanent onchain commitments | Even a hash is permanent and linkable to mint events and recipient wallets; avoid raw student data and evaluate metadata exposure. |

## Safe next step and implementation plan

1. Confirm what identity attribute SAMARTH can prove reliably and whether it can be matched to the Google account without breaking the "any Google account" product requirement. A university-issued email shared with Google may work for some students but does not support arbitrary personal Google accounts; a trusted institutional account-link process is another option. Names alone are insufficient as unique identity keys.
2. Independently test the new provider with controlled student accounts, including a cross-account attempt where A uses B's request. Confirm the provider's current-enrollment semantics separately.
3. The narrower signed-request and proof validator tests are now implemented locally. A same-human identity match still requires a trustworthy university attribute or equivalent independently reviewed binding; do not infer that match from the signed recipient wallet.
4. Build a new registry and Foundry tests for atomic consumption, replay, authorized minter, failures, soulbound transfers, expiry and revocation.
5. Wire callback and polling through the same validator, then migrate reads so API/OAuth accept valid old or new credentials. Keep existing database safeguards until the new path is deployed and independently tested.
6. Run staging tests for PostgreSQL outage, ambiguous RPC response, duplicate callback, delayed finality and rollback. Deploy and cut over only with separate approval. During rollback, disable new issuance rather than silently resume the old database-dependent mint route.

## Validation performed during this investigation

An isolated V2 contract prototype and a signed-request prototype were built locally and tested, then removed after the account-binding gap was identified. They are **not** retained as production code. The prototype's local checks showed 40 Foundry tests passing and 21 TypeScript prototype tests passing; these results do not validate the unsolved identity binding.

After removal, `npx tsc --noEmit`, targeted ESLint, `npx prisma validate`, `npm run build`, and `git diff --check` passed. `npx --yes tsx --test lib/reclaim-proof-binding.test.ts` passed 18/18, `forge test --summary` passed 31/31 existing contract tests, and `npm test` in `packages/studentproof-oauth` passed 9/9. The build emitted Next.js's middleware deprecation warning. No real student credentials, chain writes, deployment or production migration were used.
