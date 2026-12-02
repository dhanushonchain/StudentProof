# Future onchain proof consumption (design only)

This is a proposal, not an implemented or deployed feature. The current registry and its ABI remain unchanged. The current PostgreSQL proof-consumption ledger remains mandatory for issuance.

## Proposed atomic boundary

Deploy a reviewed replacement credential registry (or a new issuance contract that exclusively controls minting in a replacement registry). Its authorized-minter-only `consumeAndMint(bytes32 commitment, address recipient, string providerId, uint256 expiresAt)` should check `consumed[commitment] == false`, mark it consumed, mint the soulbound credential to `recipient`, and emit `ProofConsumed(commitment, recipient, tokenId)`. A revert must undo both the consumption and mint. Other mint entry points must not bypass this guard.

The backend should compute a domain-separated commitment from the validated Reclaim claim identifier, signed request ID and nonce, intended recipient, provider ID and version, chain ID, and replacement contract address. No email, Google subject, enrollment number, academic attributes, or raw proof goes onchain. Even a hash can enable correlation if the same input is reused, so the commitment construction and privacy impact need review before deployment. The signed request nonce alone is not replay protection; the contract's persistent mapping is.

## Trust and recovery

The backend must still verify the Reclaim witness signatures, pinned provider recipe, TEE attestation, signed request, recipient binding, and freshness before an authorized minter sends a transaction. This design does not establish that the Google account holder owns the university record, nor that enrollment is currently active. A stolen minter key can still issue false credentials until rotated or disabled.

For ambiguous RPC outcomes, first query the commitment state and transaction receipt/event before any retry. A confirmed event with the intended recipient and token is the issuance record; an unconfirmed timeout is not success. Handle chain reorganizations using a chosen confirmation policy before declaring finality. If PostgreSQL is down after a confirmed mint, reconstruct operational records from the event. On rollback, stop new issuance on the replacement contract and continue to validate already issued credentials; never silently fall back to the unguarded old mint path.

## Migration prerequisites

Audit the new contract and minter permissions; test duplicate and concurrent commitments, alternate minters, recipient substitution, failed mint rollback, event reconciliation, and cross-chain/domain separation in Foundry. Plan how the REST API and OAuth SDK will recognize both old and new credential registries during the overlap. Keep the database ledger until the replacement is deployed, tested, and explicitly approved. No contract or deployment changes were made in this phase.
