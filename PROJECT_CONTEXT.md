# StudentProof project context

Source-based technical review, prepared 2026-11-20. **Evidence convention:** `path:line` points to this repository. “Implemented” means code exists; it does not imply a production deployment or a successful real-user journey. README claims and historical test reports are attributed as such. No secrets or environment values were inspected or copied.

## 1. EXECUTIVE OVERVIEW

StudentProof lets a person sign in with a personal Google account, prove access to a university portal through Reclaim Protocol, and receive a reusable, non-transferable student credential on Avalanche Fuji. A business can then query a wallet's current credential status with an API key, or use a hosted, consent-based “Sign in with StudentProof” code flow to receive a signed boolean student-status assertion. Proof validation and blockchain issuance are separate states. See `README.md:27-60`, `app/api/verification/callback/route.ts:32-42`, `app/api/verify/route.ts:7-11`, and `app/api/sdk/token/route.ts:123-176`.

The problem is dependence on institution-issued email addresses or repeated student-ID uploads. Intended stakeholders are students, student-benefit providers, hackathons, scholarships, educational services, and developers. The differentiation in code is portal-backed verification, an on-chain reusable validity check, and an SDK that discloses a boolean and a per-client pseudonym rather than an email or wallet. The wallet-address API necessarily receives a wallet address. `README.md:29-35`; `app/docs/page.tsx:150-168`; `lib/sdk-crypto.ts:88-93`.

Current scope is one configured Reclaim provider for Mumbai University's SAMARTH portal, one-year credentials on Fuji **testnet**, and two relying-party integration modes. The worldwide student-verification layer is vision copy, not an implemented university network. The repository itself says live Google login, a proof against the current provider, a real Fuji mint through the flow, and external production integration remain unverified. `lib/reclaim.ts:16-39`; `lib/programme-expiry.ts:1-7`; `README.md:351-356`; `app/docs/page.tsx:312-319`.

## 2. COMPLETE REPOSITORY MAP

This is a Next.js application with a nested, separately packaged `@studentproof/sdk` and a Foundry contract project; it has two npm lockfiles, not a declared npm-workspaces configuration. `package.json:1-12`; `packages/studentproof-oauth/package.json:1-30`; `contracts/foundry.toml:1-4`.

| Area | Purpose and key dependencies |
|---|---|
| `app/page.tsx`, `components/hero`, `components/nav-bar`, `app/globals.css`, `app/layout.tsx` | Landing page, navigation, styling and root metadata; Next/React and UI libraries. `app/page.tsx:1-13`; `app/layout.tsx:1-25`. |
| `app/login`, `app/api/auth/*`, `auth.config.ts`, `auth.ts`, `middleware.ts`, `types/auth.d.ts` | Student and business Google sign-in, JWT/session decoration, Auth.js endpoints, dashboard middleware. `auth.config.ts:6-25`; `auth.ts:7-111`; `middleware.ts:4-11`. |
| `app/dashboard`, `lib/verification-ui.ts` | Student activity, Reclaim launch/status polling, issuance retry, wallet and credential cards. `app/dashboard/page.tsx:7-51`; `app/dashboard/dashboard-client.tsx:75-244`; `lib/verification-ui.ts:25-107`. |
| `app/sdk`, `app/sdk/connect`, `app/sdk/authorize`, `app/docs` | Developer dashboard, integration documentation, hosted connection and consent screens, general docs. `app/sdk/page.tsx:13-90`; `app/sdk/connect/page.tsx:19-125`; `app/sdk/authorize/page.tsx:85-125`; `app/docs/page.tsx:150-168`. |
| `app/api/verification/*`, `lib/reclaim.ts`, `lib/verification-db.ts`, `lib/issuance-*`, `lib/programme-expiry.ts` | Reclaim session creation, proof verification, persistence, mint orchestration and expiry; Reclaim SDK, Prisma, viem. `app/api/verification/start/route.ts:12-49`; `lib/verification-db.ts:86-164`; `lib/issuance-orchestrator.ts:222-374`. |
| `app/api/verify`, `app/api/developer/*`, `lib/business-db.ts`, `lib/developer-keys*`, `lib/verify-ratelimit*` | Business account/key and OAuth client administration, credential-read API, Redis/Valkey limiter. `app/api/verify/route.ts:22-96`; `app/api/developer/keys/route.ts:5-58`; `lib/verify-ratelimit.ts:70-169`. |
| `app/api/sdk/*`, `lib/sdk-*` | Code authorization/redemption, client policy/store, Ed25519 assertion/JWKS, PKCE validation. `app/api/sdk/authorize/route.ts:6-174`; `app/api/sdk/token/route.ts:5-177`; `lib/sdk-crypto.ts:40-143`. |
| `lib/wallet.ts`, `lib/auth-wallet.ts`, `lib/credential-contract.ts` | Deterministic EVM wallet derivation and Fuji reads/mints/reconciliation. `lib/wallet.ts:5-25`; `lib/credential-contract.ts:13-18,75-165`. |
| `lib/prisma.ts`, `prisma/schema.prisma`, `prisma/migrations/*` | PostgreSQL adapter, nine current models, thirteen SQL migrations. `lib/prisma.ts:1-27`; `prisma/schema.prisma:10-199`. |
| `lib/activity-db.ts`, `lib/resend.ts`, `lib/welcome-email.ts`, `lib/business-email.ts` | Activity records and transactional email; Prisma and Resend. `lib/activity-db.ts:15-70`; `lib/business-email.ts:1-26`. |
| `packages/studentproof-oauth/src/index.ts`, `src/server.ts`, `src/index.test.ts` | Published-package source: URL/state/PKCE helpers, code exchange, JWKS verification and Node tests. `packages/studentproof-oauth/package.json:1-30`; `packages/studentproof-oauth/src/index.ts:23-85,153-223`; `packages/studentproof-oauth/src/server.ts:38-113`. |
| `contracts/src`, `contracts/script`, `contracts/test`, `contracts/broadcast` | Solidity registries, Foundry scripts/tests and checked-in Fuji broadcast records. `contracts/src/StudentCredentialRegistry.sol:12-32`; `contracts/script/Deploy.s.sol:8-30`; `contracts/broadcast/RedeployCredential.s.sol/43113/run-latest.json:1-8`. |
| `scripts/generate-sdk-assertion-key.mjs`, `scripts/provision-sdk-demo-client.mjs` | Keypair generator and loopback-only demo-client provisioner. **The former prints private material by design; do not run it into logs.** `scripts/generate-sdk-assertion-key.mjs:1-20,65-87`; `scripts/provision-sdk-demo-client.mjs:13-26`. |
| `public/*`, `components/ui/*`, `components/profile-menu/*` | Static artwork, architecture diagram, NFT image and UI components. `contracts/src/StudentCredentialRegistry.sol:43-45`; `app/dashboard/dashboard-client.tsx:718-750`. |
| `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `tsconfig.json`, `prisma.config.ts`, `components.json` | Next, styling, lint, TypeScript, Prisma CLI and component configuration. `next.config.ts:1-7`; `prisma.config.ts:1-17`; `package.json:4-11`. |

Entry points and commands: `npm run dev`, `npm run build` (`prisma generate && next build`), `npm start`, `npm run lint`, `npm run postinstall`; nested SDK `npm run build`, `npm run typecheck`, `npm test`; Foundry `forge build`/`forge test`. `package.json:4-11`; `packages/studentproof-oauth/package.json:23-27`; `README.md:312-327`. `contracts/README.md` is Foundry boilerplate, not a StudentProof deployment guide. `contracts/README.md:1-15`.

## 3. FULL SYSTEM ARCHITECTURE

```mermaid
flowchart LR
  S[Student browser] --> N[Next.js pages and route handlers]
  D[Developer browser] --> N
  A[Relying application server] -->|API key, wallet| V[GET /api/verify]
  A -->|OAuth code and client secret| T[POST /api/sdk/token]
  N -->|Auth.js OAuth| G[Google]
  N -->|proof request / poll| R[Reclaim Protocol]
  R -->|optional callback proof| N
  N --> P[(PostgreSQL / Prisma)]
  N --> K[(Valkey rate limiter)]
  N -->|mint / read| F[Avalanche Fuji registries]
  V --> K
  V --> F
  T --> P
  T --> K
  T --> F
  T -->|signed boolean assertion| A
  A -->|public JWKS read| J[GET /api/sdk/jwks]
```

The browser's Google session is trusted only to identify an account. Reclaim verifies a provider-bound portal proof; backend authorization and `verifyProof` decide whether a `VerificationRecord` becomes verified. The backend minter, not the browser, asserts that result onchain. PostgreSQL tracks account and issuance lifecycle; the chain is authoritative for third-party credential validity. OAuth code exchange re-reads chain state before issuing a five-minute assertion. `auth.ts:10-83`; `app/api/verification/callback/route.ts:14-40`; `lib/verification-db.ts:135-164`; `app/api/sdk/token/route.ts:123-176`; `app/api/verify/route.ts:71-86`.

Trust boundaries: student/browser ↔ Next.js (session cookie and request validation); Next.js ↔ Google (identity), ↔ Reclaim (proof), ↔ PostgreSQL (private records), ↔ Fuji RPC (public state and signed mint), ↔ Valkey (limiting); relying app ↔ StudentProof (API key or confidential OAuth client), and ↔ JWKS (public signature verification). `auth.config.ts:7-24`; `app/api/sdk/authorize/route.ts:38-101`; `lib/prisma.ts:9-20`; `lib/verify-ratelimit.ts:135-169`.

## 4. COMPLETE USER JOURNEYS

1. **New student / Google login.** Landing/login buttons invoke Auth.js's student `google` provider (`app/api/auth/LoginButton.tsx`, `auth.config.ts:8-13`); `app/api/auth/[...nextauth]/route.ts:1-3` handles OAuth. `auth.ts:10-83` reads Google's `sub`, derives a wallet with `lib/auth-wallet.ts:10-15`/`lib/wallet.ts:12-25`, creates or loads `User` by `googleSub`, and logs `ActivityEvent` rows (`lib/activity-db.ts:15-41`). `middleware.ts:9-11` protects `/dashboard`; the page also checks the session and redirects business accounts (`app/dashboard/page.tsx:7-19`). An existing Google `sub` reuses the wallet; a different `sub` does not. There is no implemented wallet migration or account-linking flow.
2. **University proof.** Dashboard calls `POST /api/verification/start` (`app/dashboard/dashboard-client.tsx:158-203`). The route creates a pending `VerificationRecord`, initializes a Reclaim request for `SAMARTH_PROVIDER_ID`, sets JSON context to the record ID, stores the Reclaim session ID, and returns `{requestUrl, verificationId, sessionId}` (`app/api/verification/start/route.ts:12-49`; `lib/verification-db.ts:86-114`). Reclaim's hosted flow is external. The dashboard polls `GET /api/verification/status?sessionId=...`, with a persisted-ID fallback (`app/dashboard/dashboard-client.tsx:75-150`; `app/api/verification/status/route.ts:23-68`). An optional Reclaim webhook hits `POST /api/verification/callback` when `PUBLIC_URL` is configured (`app/api/verification/start/route.ts:25-35`).
3. **Proof result and mint.** Poll or webhook calls `verifyProof(...,{providerId: SAMARTH_PROVIDER_ID})`; invalid proofs set `VerificationRecord.status=failed`. Valid proofs store the proof identifier and verified timestamp, log activity, compute expiry one calendar year out, and enter `attemptIssuance` (`app/api/verification/status/route.ts:51-60`; `app/api/verification/callback/route.ts:32-42`; `lib/verification-db.ts:135-164`; `lib/programme-expiry.ts:1-7`). Issuance atomically claims the record, checks an existing DB credential, reconciles receipts/events, mints through `mintCredential`, saves `Credential`, updates issuance state and logs activity (`lib/issuance-orchestrator.ts:222-374`; `lib/verification-db.ts:325-385`; `lib/credential-contract.ts:75-145`). A verified proof is not an issued credential.
4. **Expiry, re-verification, retry.** Contract `hasValidCredential` requires a non-revoked token with `expiresAt > block.timestamp` (`contracts/src/StudentCredentialRegistry.sol:100-124`). The dashboard derives expired status from DB time and offers verification again (`lib/verification-db.ts:196-222`; `app/dashboard/dashboard-client.tsx:427-438`). If mint fails, `POST /api/verification/retry` accepts `{}` or `{verificationId}` for the authenticated wallet, checks ownership, and retries without a new proof; five-attempt cap, lease and backoff apply (`app/api/verification/retry/route.ts:5-59`; `lib/issuance-policy.ts:29-84`; `lib/issuance-orchestrator.ts:385-397`). A historical sweep helper exists but is not scheduled (`lib/verification-db.ts:422-428`).
5. **Repeat student visit.** Auth.js identifies the same Google account and wallet; `/dashboard` loads latest verification, recent activity and credential rows (`auth.ts:65-83`; `app/dashboard/page.tsx:21-50`). The backend's onchain read, not Google or the dashboard's cached record, answers relying-party validity (`app/api/verify/route.ts:71-86`; `app/api/sdk/token/route.ts:123-137`). The dashboard receives all credentials but currently renders one active card (`app/dashboard/page.tsx:31-35`; `lib/verification-ui.ts:85-86`).
6. **Developer onboarding.** Business Google provider creates a separate `Business` row and one legacy key on first sign-in (`auth.config.ts:14-23`; `auth.ts:22-50`; `lib/business-db.ts:21-70`). `/sdk` offers key management and OAuth-app registration (`app/sdk/page.tsx:13-90`). `GET/POST /api/developer/keys`, `POST /api/developer/keys/[keyId]/revoke`, and OAuth-client CRUD/rotation/revocation routes use `businessId` from the session and scope records to that business (`app/api/developer/keys/route.ts:5-58`; `app/api/developer/oauth-clients/route.ts:11-84`; `lib/sdk-store.ts:63-213`). Raw keys/secrets are shown once; only hashes persist.
7. **OAuth/PKCE reuse.** The relying app generates `state` and PKCE S256 verifier/challenge with `@studentproof/sdk`, stores state/verifier on its own server, and redirects to `/sdk/connect` (`packages/studentproof-oauth/src/index.ts:39-85`; `packages/studentproof-oauth/README.md:39-73`). Connect validates client and exact redirect URI, then Google login or the dashboard leads to `/sdk/authorize` consent (`app/sdk/connect/page.tsx:19-125`; `app/sdk/authorize/page.tsx:45-125`). `POST /api/sdk/authorize` revalidates session/client/redirect/Origin/rate limit/chain state, redirects denial as `access_denied`, or issues a single-use `SdkAuthCode` and a 303 redirect with `code` and `state` (`app/api/sdk/authorize/route.ts:38-174`; `lib/sdk-store.ts:237-268`). `POST /api/sdk/token` checks client secret, code binding, expiry, PKCE, live chain validity, then atomically consumes the code and returns `{assertion, expires_in:300}` (`app/api/sdk/token/route.ts:57-176`; `lib/sdk-store.ts:270-288`). Relying app verifies JWKS signature, issuer, audience, time and boolean (`packages/studentproof-oauth/src/server.ts:53-113`). The assertion includes a stable *per-client* pseudonym; no email or wallet (`lib/sdk-crypto.ts:88-93,131-143`).
8. **Wallet-address API reuse.** Developer sends `GET /api/verify?wallet=...` with `x-api-key`; the route authenticates the key, applies the Valkey limiter, validates nonzero EVM address, calls `hasValidCredential`, returns `{valid:boolean}`, and asynchronously records usage (`app/api/verify/route.ts:22-96`; `lib/business-db.ts:81-124`). Outage is 502/503, not `{valid:false}`.
9. **Rejection and revocation.** Student consent denial returns `access_denied` to a registered URI; invalid client/URI errors remain on StudentProof (`app/api/sdk/authorize/route.ts:82-127`; `app/sdk/connect/page.tsx:41-59`). Contract owner can soft-revoke a token, but no student/admin route or enrollment-change integration calls that function (`contracts/src/StudentCredentialRegistry.sol:100-109`; `app/api` route inventory). SDK-client and managed business-key revocation are implemented separately (`app/api/developer/oauth-clients/[clientId]/revoke/route.ts:5-35`; `app/api/developer/keys/[keyId]/revoke/route.ts:8-20`). Revoking an SDK client blocks future authorization/exchange; already issued five-minute assertions are not dynamically rechecked by the verifier (`lib/sdk-store.ts:22-34,50-56`; `packages/studentproof-oauth/src/server.ts:103-113`).

## 5. RECLAIM PROTOCOL IMPLEMENTATION

The sole configured provider ID is `b56fb3c1-4bef-4150-81c0-0d2309f05e7c`, described as SAMARTH “samarth-main.” Comments describe intended proof of an OPRF-raw-hashed Enrollment Number, Programme Code and Admission Year-Cycle from an authenticated Programme Details page. The **current provider's returned field set is explicitly unverified**; earlier provider observations differed. `lib/reclaim.ts:16-46`. `extractProgrammeInfo` probes `claimData.parameters.paramValues`, but is not called by issuance; programme and admission values are not checked or stored (`lib/reclaim.ts:47-59`; `lib/verification-db.ts:126-134`). The application verifies the Reclaim proof and expected provider ID, not current enrollment, PRN, college affiliation, degree length, or academic-year eligibility through its own rules (`app/api/verification/callback/route.ts:32-40`; `app/api/verification/status/route.ts:51-55`).

Callback accepts JSON proof (or first element of an array), extracts `verificationRecordId` from signed proof context, and invokes Reclaim SDK `verifyProof`; polling fetches session proofs and performs the same provider-bound check. Invalid proof becomes `failed`; pending remains pending on nonterminal status or polling errors. `app/api/verification/callback/route.ts:6-42`; `app/api/verification/status/route.ts:33-68`. The callback route does **not visibly require a user session or explicitly compare a stored `reclaimSessionId` / app ID to the received proof**; security therefore depends on Reclaim proof authenticity/context binding and the unknown semantics of the SDK. This is a review point, not a demonstrated exploit. `app/api/verification/callback/route.ts:6-40`; `lib/verification-db.ts:341-346`.

Provider comments say a real zkTLS proof was run against a production login for the provider configuration, but the README explicitly says no live proof against the *current* provider has been verified end to end in this application. Provider-shape selfchecks use synthetic examples and dummy config. There is no university registry, provider selector, or multi-university orchestration in app code. `lib/reclaim.ts:16-39`; `lib/reclaim.selfcheck.ts:1-28`; `README.md:349-356`; `app/api/verification/start/route.ts:12-23`.

## 6. BLOCKCHAIN AND WALLET ARCHITECTURE

`viem` uses Avalanche Fuji, chain ID 43113, with a default public testnet RPC (overridable by `AVALANCHE_RPC_URL`). A configured credential-registry address and funded `MINTER_PRIVATE_KEY` are required to mint; read-only checks require the address. `lib/credential-contract.ts:13-18,75-95,149-165`. Checked-in Foundry broadcast records and README identify `VerificationProviderRegistry` at `0x5b123aef5cffa5a61443e43F080dd7C0A8C68fbF`, current `StudentCredentialRegistry` at `0x9869F9C3d2fC19c51ca73f8aC57d36f4861D20Ca`, and superseded credential registry at `0xdfB22e778F5e1030eC44D8AddF409e05cbffBE19`. These are **repository deployment records**, not an independently rechecked chain state. `README.md:294-302`; `contracts/broadcast/Deploy.s.sol/43113/run-latest.json:1-49`; `contracts/broadcast/RedeployCredential.s.sol/43113/run-latest.json:1-8`.

| Contract | Functions, events and authority |
|---|---|
| `VerificationProviderRegistry` | Owner-only `addProvider`/`removeProvider`; public `isTrustedProvider`/`providerName`; `ProviderAdded`/`ProviderRemoved`. Deploy script registers string `reclaim`, not the Reclaim UUID. `contracts/src/VerificationProviderRegistry.sol:9-37`; `contracts/script/Deploy.s.sol:19-28`. |
| `StudentCredentialRegistry` | Owner rotates minter (`setAuthorizedMinter`) and revokes (`revokeCredential`); only authorized minter calls `mintCredential` with trusted provider string; `hasValidCredential`, `credentialData`, `getCredentialsByOwner`, `tokenURI` are reads. Events: `CredentialMinted`, `CredentialRevoked`, `MinterUpdated`; custom errors cover unauthorized minter, untrusted provider, transfers and nonexistent token. `contracts/src/StudentCredentialRegistry.sol:32-59,72-161`. |

`mintCredential` stores provider ID, block-time issuance, caller-supplied expiry, and revoked flag against an ERC-721 token owned by the student's derived address. `_update` rejects transfers and approvals revert; tokens remain after expiry/revocation. `hasValidCredential` checks *any* active token for a wallet. `contracts/src/StudentCredentialRegistry.sol:78-124,164-188`. The backend computes expiry exactly one UTC calendar year after its current issuance time, while contract `issuedAt` uses block time; small time differences are possible. `lib/programme-expiry.ts:1-7`; `contracts/src/StudentCredentialRegistry.sol:90-96`.

Wallet private keys are deterministically derived as SHA-256 of `googleSub` plus the server's `AVALANCHE_WALLET_SECRET`; the private key is reconstructed on the server, not stored in PostgreSQL. The code uses the derived *address* as mint recipient; the minter key signs the transaction. No student-side export, custody delegation, account-change recovery, or transfer path is implemented. A changed Google `sub` or wallet secret changes the derived wallet. This is server-controlled custody despite the onchain token being held at the derived address. `lib/wallet.ts:5-25`; `auth.ts:65-83`; `lib/credential-contract.ts:75-126`.

Duplicate protection is per verification record: atomic issuance claim, unique `Credential.verificationRecordId`, receipt and event reconciliation. It is not per human, per enrollment number or even per wallet; the contract deliberately allows multiple tokens. A second Google account can derive another wallet and independently verify, subject to the external provider's own behavior. No unique constraint exists on `proofReference`. `lib/issuance-orchestrator.ts:1-10,222-374`; `prisma/schema.prisma:10-15,32-40,142-149`; `contracts/src/StudentCredentialRegistry.sol:25-31`.

```mermaid
sequenceDiagram
  actor Student
  participant Web as Dashboard / API
  participant Google
  participant DB as PostgreSQL
  participant Reclaim
  participant Fuji as Fuji registry
  Student->>Web: Google sign-in
  Web->>Google: OAuth
  Google-->>Web: Google sub
  Web->>DB: User + wallet address + activity
  Student->>Web: POST /api/verification/start
  Web->>DB: pending VerificationRecord
  Web->>Reclaim: request(provider UUID, record context)
  Reclaim-->>Student: portal proof session
  Student->>Reclaim: authenticated portal interaction
  Reclaim-->>Web: signed proof via callback or status poll
  Web->>Web: verifyProof(expected provider UUID)
  Web->>DB: verified + issuance pending
  Web->>DB: atomic issuance claim / reconcile
  Web->>Fuji: mintCredential(wallet, "reclaim", expiry)
  Fuji-->>Web: receipt + CredentialMinted event
  Web->>DB: Credential row + issued status
```

This describes implemented control flow, **not a proven live end-to-end run**. `app/api/verification/start/route.ts:16-42`; `app/api/verification/status/route.ts:33-60`; `lib/verification-db.ts:135-164`; `lib/issuance-orchestrator.ts:265-347`; `README.md:356`.

## 7. DATABASE AND DATA MODEL

Prisma uses PostgreSQL through `@prisma/adapter-pg`, with the generated client under `lib/generated/prisma`. Application `DATABASE_URL` is read at runtime; Prisma CLI loads `.env.local`. `lib/prisma.ts:1-27`; `prisma.config.ts:1-17`. The schema declares the following nine models (`prisma/schema.prisma:10-199`):

| Model | Important fields, relations and constraints |
|---|---|
| `User` | `id`, unique `googleSub`, `email`, unique `walletAddress`, creation time; one-to-many activity, verification, credentials, SDK codes. `prisma/schema.prisma:10-21`. |
| `ActivityEvent` | User FK, type, optional JSON metadata, timestamp. Login, logout, wallet creation, proof and issuance events are recorded. `prisma/schema.prisma:23-30`; `lib/activity-db.ts:15-70`. |
| `VerificationRecord` | User FK, provider, proof status/reference, Reclaim session ID, timestamps, separate issuance status/attempts/error category/tx hash; optional issued credential. No unique proof-reference or enrollment field. `prisma/schema.prisma:32-62`. |
| `Business` | Unique Google subject, name/email, unique hash of legacy API key, creation time; managed keys, usage and SDK clients. `prisma/schema.prisma:64-85`. |
| `BusinessApiKey` | Business FK with cascade, unique key hash, prefix/label, revocation and last-use times; raw secret not persisted. `prisma/schema.prisma:87-108`. |
| `ApiUsageEvent` | Business FK, optional managed-key FK, timestamp; successful verification calls, not wallet or result. `prisma/schema.prisma:110-124`; `lib/business-db.ts:112-124`. |
| `Credential` | User FK, contract/token IDs, status, issuance/expiry times, unique nullable verification-record FK. Expired state is computed on read, not written back. `prisma/schema.prisma:126-150`; `lib/verification-db.ts:196-222`. |
| `SdkClient` | Public unique client ID, secret hash, name/site, optional business owner FK, exact redirect URI array, revocation/creation times, child codes. Old comment claiming manual-only registration is stale. `prisma/schema.prisma:152-175`; `app/api/developer/oauth-clients/route.ts:25-84`. |
| `SdkAuthCode` | Unique code hash, client and user FKs, redirect URI, PKCE challenge, expiry, use and creation times. `prisma/schema.prisma:177-199`. |

Prisma `@unique` and FKs produce database indexes/constraints; the current schema declares no other `@@index` or per-person enrollment uniqueness. `prisma/schema.prisma:10-199`; `prisma/migrations/20260724155658_init/migration.sql:49-61`; `prisma/migrations/20261011000000_add_sdk_clients/migration.sql:14-38`. Offchain data includes identifiable Google subject/email, wallet, proof identifier/session ID, activity, usage, and SDK auth records. Raw Reclaim proof values and student programme data are not persisted in the shown write paths. Onchain data includes publicly linkable wallet/token/provider/timestamps/revocation, but no name, PRN or email. `lib/verification-db.ts:341-370`; `lib/reclaim.ts:41-46`; `contracts/src/StudentCredentialRegistry.sol:32-53,90-96`. No retention deletion job or data-erasure flow appears in source; soft-revoked tokens remain public (`contracts/src/StudentCredentialRegistry.sol:100-109`).

Thirteen dated migration directories are committed. They add Reclaim sessions and expiry, briefly add then remove programme/university metadata, add business/API usage, issuance lifecycle, SDK clients/codes, timestamp fixes, managed keys and client ownership/revocation. The README reports scratch-database migration success, but this review did not query the current deployment's migration table. `prisma/migrations/20260804192007_drop_credential_programme_metadata/migration.sql:1-10`; `prisma/migrations/20261013000000_add_sdk_client_ownership_and_lifecycle/migration.sql:1-7`; `README.md:282-292,355`.

## 8. API AND SDK

All application route handlers found under `app/api` are listed here. Shapes are representative of implemented success paths; validation/errors are in the cited handler.

| Endpoint | Auth, main request and response |
|---|---|
| `GET/POST /api/auth/[...nextauth]` | Auth.js Google callbacks/session handling. `app/api/auth/[...nextauth]/route.ts:1-3`. |
| `POST /api/activity/logout` | Student session; `{ok:true}` after ActivityEvent write. `app/api/activity/logout/route.ts:4-15`. |
| `POST /api/verification/start` | Student session; empty body; `{requestUrl,verificationId,sessionId}` or 401/502. `app/api/verification/start/route.ts:4-49`. |
| `GET /api/verification/status` | Student session; optional `sessionId` query; `{verification}`; polls Reclaim if pending. `app/api/verification/status/route.ts:13-68`. |
| `POST /api/verification/callback` | Reclaim proof JSON, no user session; `{verified:true}` or 400. `app/api/verification/callback/route.ts:6-42`. |
| `POST /api/verification/retry` | Student session; `{}` or `{verificationId}`; issuance outcome/status/attempts/retry/message/token/tx; 400/401/404/500. `app/api/verification/retry/route.ts:5-59`. |
| `OPTIONS/GET /api/verify` | CORS preflight; API-key GET with `wallet` query; `{valid:boolean}` or 400/401/429/502/503. `app/api/verify/route.ts:12-96`. |
| `GET/POST /api/developer/keys` | Business session; list `{keys,usage}`; create with optional JSON `label`, returns `{key,secret,warning}` once. `app/api/developer/keys/route.ts:17-58`. |
| `POST /api/developer/keys/[keyId]/revoke` | Business session, owned key; `{key}` or 401/404. `app/api/developer/keys/[keyId]/revoke/route.ts:8-20`. |
| `GET/POST /api/developer/oauth-clients` | Business session; list `{clients}` or create from `name`, `websiteUrl`, `redirectUris`, returning client and one-time secret. `app/api/developer/oauth-clients/route.ts:11-84`. |
| `PATCH /api/developer/oauth-clients/[clientId]` | Business session; update `redirectUris`/`websiteUrl`; `{client}`. `app/api/developer/oauth-clients/[clientId]/route.ts:5-76`. |
| `POST /api/developer/oauth-clients/[clientId]/rotate` | Business session; `{client,clientSecret,warning}`; prior secret invalidated. `app/api/developer/oauth-clients/[clientId]/rotate/route.ts:5-55`. |
| `POST /api/developer/oauth-clients/[clientId]/revoke` | Business session; `{client}`; idempotent. `app/api/developer/oauth-clients/[clientId]/revoke/route.ts:5-37`. |
| `POST /api/sdk/authorize` | Student session + consent form with `client_id`, exact `redirect_uri`, `state`, `mode`, PKCE challenge and `decision`; 303 with code/state or denial; local/JSON failures. `app/api/sdk/authorize/route.ts:16-174`. |
| `POST /api/sdk/token` | Confidential app; form or JSON `grant_type`, `code`, `redirect_uri`, `client_id`, `client_secret`, `code_verifier`; `{assertion,expires_in:300}` or fixed OAuth-style errors. `app/api/sdk/token/route.ts:22-177`. |
| `GET /api/sdk/jwks` | Public `{keys:[...]}`; five-minute cache, 500 on bad signing config. `app/api/sdk/jwks/route.ts:3-25`. |

The wallet API uses a 60-request/minute per-business sliding window in Valkey; SDK authorize/token use the same limiter namespaced per client. Limiter unavailable is fail-closed; local-only explicit bypass exists. `README.md:175-177`; `app/api/sdk/authorize/route.ts:97-113`; `app/api/sdk/token/route.ts:73-90`; `lib/verify-ratelimit-policy.ts:19-27`. Managed API keys are hashed, revocable, and usage-attributed; legacy first-sign-in keys remain supported and cannot be individually revoked. `lib/business-db.ts:81-124`; `README.md:358-362`.

The nested SDK exports browser-safe `buildAuthorizeUrl`, `generateState`, `createPkcePair`, `exchangeAuthorizationCode`, constants and typed errors from its main entry; the server export `verifyStudentAssertion` fetches JWKS and returns `{valid,sub}`. It ships no React component. `packages/studentproof-oauth/src/index.ts:23-85,88-165,171-223`; `packages/studentproof-oauth/src/server.ts:38-113`; `packages/studentproof-oauth/README.md:39-94`. Code TTL is 10 minutes, code hashes are single-use with atomic DB redemption; PKCE S256, exact URI, client secret and fresh chain check are required. `lib/sdk-codes.ts:12-50`; `lib/sdk-store.ts:270-288`; `app/api/sdk/token/route.ts:93-145`. Assertion wire format is `v2.kid.payload.signature`, Ed25519 signed over a domain-separated string; payload is `{v,iss,sub,aud,vb,iat,exp}`. The JWKS exposes current and optional previous public key for rotation; verification checks signature, issuer, audience, type and time with 60-second skew. `lib/sdk-crypto.ts:95-143,159-211`; `lib/sdk-keys.ts:6-21,49-77`; `packages/studentproof-oauth/src/server.ts:67-113`.

Important nuance: `/api/sdk/authorize` only issues a code for a currently valid credential, but `/api/sdk/token` can sign `vb:false` if that credential expired or was revoked between consent and exchange. The relying application must require `valid:true`; an outage is a separate error. `app/api/sdk/authorize/route.ts:130-174`; `app/api/sdk/token/route.ts:123-176`; `packages/studentproof-oauth/README.md:96-108`.

## 9. FRONTEND AND PRODUCT EXPERIENCE

| Route | Experience |
|---|---|
| `/` | Marketing landing page with hero and access navigation. `app/page.tsx:1-13`; `components/hero/Hero.tsx:218-269`. |
| `/login` | Login modal-style page/component with Google student button and links to `/terms` and `/privacy` (routes absent). `app/login/page.tsx:10-86`; `README.md:363`. |
| `/dashboard` | Student-only server load of session/activity/verification/credentials, with client tabs for verification, wallet and activity; Reclaim start, poll, manual check and retry. `app/dashboard/page.tsx:7-51`; `app/dashboard/dashboard-client.tsx:75-244,403-449,692-908`. |
| `/sdk` | Developer/API access, business Google login, key panel, OAuth-app panel, endpoint docs and integration prompt. `app/sdk/page.tsx:13-90`; `app/sdk/DeveloperKeysPanel.tsx:48-90`; `app/sdk/DeveloperOAuthPanel.tsx:29-70`. |
| `/sdk/connect` | Hosted entry from relying app: existing-account Google action or dashboard verification link. `app/sdk/connect/page.tsx:19-125`. |
| `/sdk/authorize` | Student session and chain gate, then consent form or local error card. `app/sdk/authorize/page.tsx:45-135`; `app/sdk/authorize/consent-form.tsx:14-51`. |
| `/docs` | Marketing/product docs and architecture/FAQ; some statements are stale (see §14). `app/docs/page.tsx:150-168,253-285,365-371`. |

There is no administrator UI or student-facing contract revocation UI in `app/`. The contract owner can administer providers/minter/revocation through chain tooling, not a product admin surface. `contracts/src/VerificationProviderRegistry.sol:18-35`; `contracts/src/StudentCredentialRegistry.sol:72-109`; route inventory above. UX limitations: the connect-page “Go to verification” link points straight to `/dashboard` and does not visibly preserve OAuth flow parameters (`app/sdk/connect/page.tsx:102-118`); dashboard displays the first active credential despite loading all (`app/dashboard/page.tsx:31-35`; `lib/verification-ui.ts:85-86`); no automated re-verification reminder is visible. The dashboard has hardcoded fallback name/email strings when session data is absent, a privacy/product-quality defect (`app/dashboard/page.tsx:21-27`).

## 10. DEPLOYMENT AND OPERATIONS

The README describes Next.js on Vercel, Neon PostgreSQL, Fuji RPC, Valkey, Google OAuth, Reclaim and Resend. This repository has a minimal `next.config.ts`; it does not contain infrastructure-as-code or a Vercel deployment manifest. Actual current hosting/configuration cannot be confirmed from source alone. `README.md:62-72,222-230`; `next.config.ts:1-7`; `lib/verify-ratelimit.ts:153-160`.

**Environment variable names only:** `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET`, `DATABASE_URL`, `RECLAIM_APP_ID`, `RECLAIM_APP_SECRET`, `STUDENT_CREDENTIAL_REGISTRY_ADDRESS`, `MINTER_PRIVATE_KEY`, `AVALANCHE_WALLET_SECRET`, `RESEND_API_KEY`, `AVALANCHE_RPC_URL`, `PUBLIC_URL`, `NODE_ENV`, `VERCEL_ENV`, `VALKEY_URL`, `VERIFY_RATELIMIT_BYPASS`, `SDK_ASSERTION_ED25519_PRIVATE_KEY`, `SDK_ASSERTION_ED25519_KID`, `SDK_ASSERTION_ED25519_PREV_PUBLIC_JWK`, `SDK_PAIRWISE_SECRET`, `SDK_ASSERTION_ISSUER`, `STUDENTPROOF_STUB_CREDENTIALS`. Foundry scripts additionally read `PRIVATE_KEY`, `MINTER_ADDRESS`, and `VERIFICATION_PROVIDER_REGISTRY_ADDRESS`. `README.md:252-280`; `contracts/script/Deploy.s.sol:12-17`; `contracts/script/RedeployCredential.s.sol:11-17`.

Build/test/migration commands are in §2 and `README.md:282-327`. `prisma migrate deploy` applies committed migrations; `prisma migrate status` checks a target database. `prisma.config.ts` loads `.env.local` for CLI. The README reports a UTC database-session requirement for timestamp correctness and notes migrations alone do not transfer old data. `README.md:282-292`. Operational logs use `console.*`; some paths redact RPC/Valkey errors, while Reclaim start/status, callback proof failure and retry error paths can log raw error objects. No monitoring/alerting configuration is present in the inspected source. `lib/verify-request.ts:23-40`; `app/api/verification/start/route.ts:43-47`; `app/api/verification/status/route.ts:62-65`; `app/api/verification/callback/route.ts:34-37`; `app/api/verification/retry/route.ts:54-60`. Minter balance, Fuji RPC health, database, Valkey, Reclaim, Google, Resend and secret availability are external operational dependencies. `README.md:222-230`; `lib/credential-contract.ts:75-126`.

## 11. TESTS AND EVIDENCE

This documentation pass was read-only; **no builds, migrations, tests, live sign-ins, chain calls, or external API calls were executed**. Therefore the following results are *README-reported*, not freshly reproduced: typecheck clean; production build pass; Foundry 31/31; SDK package 9/9; mocked issuance/UI/provider/policy checks pass; 34/34 isolated OAuth HTTP assertions with throwaway PG/Redis, stubbed chain and synthetic sessions. `README.md:330-349`.

Source test coverage inspected: Foundry provider owner/trust and credential minter/mint/expiry/revocation/transfer/enumeration tests (`contracts/test/VerificationProviderRegistry.t.sol:18-50`; `contracts/test/StudentCredentialRegistry.t.sol:32-272`); local assertion/selfcheck scripts for issuance policy and integration, Reclaim shape, expiry, UI states, key policy, API validation/limiter, OAuth registration and SDK crypto (`lib/*.selfcheck.ts` headers and assertions); nested SDK tests for URL/PKCE, HTTP error mapping, Ed25519/JWKS signatures and rotation (`packages/studentproof-oauth/src/index.test.ts:45-216`). The SDK tests mock fetch and do not call a live provider. `packages/studentproof-oauth/src/index.test.ts:1-18`; `README.md:349`.

The repository does not establish counts of real students or external customers. A standalone demo relying-party URL is documented, but the README says its end-to-end flow used synthetic sessions and stubbed chain reads. The current-provider Reclaim proof, real Fuji mint through the app, Google button login and external production integration remain unverified by the repository's own status statement. `README.md:119-124,345-356`; `lib/reclaim.ts:34-39`. Broadcast JSON records support historical Fuji deployment claims, but were not independently checked against the live chain in this review. `contracts/broadcast/Deploy.s.sol/43113/run-latest.json:1-49`; `contracts/broadcast/RedeployCredential.s.sol/43113/run-latest.json:1-8`.

## 12. SECURITY AND PRIVACY

**Controls present.** Google `sub`, not email, identifies a student; business and student providers/tables are separate (`auth.ts:14-83`; `prisma/schema.prisma:10-20,64-84`). Reclaim SDK checks proof against a configured provider before issuance (`app/api/verification/callback/route.ts:32-40`). Minter-only mint, owner-only revocation and soulbound transfers are enforced onchain (`contracts/src/StudentCredentialRegistry.sol:61-124,164-188`). API keys/client secrets/code values are stored as hashes; code redemption is atomic; OAuth redirects require exact allowlisting, PKCE and client secrets; signed assertions have issuer/audience/time verification and pairwise subjects (`lib/business-db.ts:81-110`; `lib/sdk-store.ts:237-288`; `lib/sdk-validation.ts:12-35,151-172`; `lib/sdk-crypto.ts:88-93,159-211`). The verify/token/authorize endpoints fail closed on chain/limiter outages (`app/api/verify/route.ts:42-95`; `app/api/sdk/token/route.ts:73-90,123-137`).

**Prioritized weaknesses and open security reviews, with evidence:**

1. **High — centralized wallet secret and minter custody.** One server secret derives every student's private key; its compromise compromises derived wallets. The minter key can mint for arbitrary addresses because the contract does not see Reclaim proofs. No KMS/HSM or rotation/recovery flow is implemented in the inspected repo. `lib/wallet.ts:5-25`; `contracts/src/StudentCredentialRegistry.sol:18-23`; `README.md:371-373`.
2. **High — stale enrollment within one-year validity.** No early-dropout/graduation detection or automated revocation flow exists; contract validity depends only on expiry/revocation. `lib/programme-expiry.ts:1-7`; `contracts/src/StudentCredentialRegistry.sol:100-124`; `app/api` route inventory.
3. **High for one-per-person benefits — duplicate identities.** Google-sub uniqueness stops duplicate *accounts for one sub*, not one person using multiple Google accounts. Reclaim field values are not linked/uniquely enforced; multiple credentials per wallet are allowed. `prisma/schema.prisma:10-15,32-40`; `lib/reclaim.ts:41-46`; `contracts/src/StudentCredentialRegistry.sol:25-31`.
4. **Medium review point — callback/session correlation.** Callback checks proof/provider and reads the record ID from proof context, but does not explicitly authenticate the callback or check record ownership, status, stored session ID or app ID. Validate the Reclaim SDK's proof-context/app-binding semantics and replay behavior before a production claim. This is a source-observed trust-boundary gap, not proof of exploitability. `app/api/verification/callback/route.ts:6-42`; `lib/verification-db.ts:341-346`.
5. **Medium — incomplete rate/abuse controls.** The retry endpoint has no limiter per README; start/callback and management routes do not show the shared Valkey limiter. Reclaim session creation and proof verification may therefore impose unbounded external cost unless platform-level controls exist outside this repo. `README.md:360-362`; `app/api/verification/start/route.ts:4-49`; `app/api/verification/retry/route.ts:13-59`.
6. **Medium — metadata and retention.** Chain wallet/token/provider/timing are public and linkable; API clients supply wallet addresses; PostgreSQL retains Google identifiers, email and proof references, with no visible deletion policy or job. A signed SDK assertion reveals only boolean and pairwise subject to a relying app, but should not be described as hiding all blockchain metadata. `contracts/src/StudentCredentialRegistry.sol:32-53`; `app/api/verify/route.ts:60-86`; `prisma/schema.prisma:10-61`; `lib/sdk-crypto.ts:131-143`.
7. **Medium — operational error/log hygiene and doc accuracy.** Some handlers log raw exception objects and the dashboard has hardcoded fallback identity text. Public documentation incorrectly claims credentials never automatically expire. Review logs and correct claims before production use. `app/api/verification/start/route.ts:43-47`; `app/api/verification/retry/route.ts:54-60`; `app/dashboard/page.tsx:21-27`; `app/docs/page.tsx:365-371`; `lib/programme-expiry.ts:1-7`.

Auth.js/session cookie mechanics and Reclaim cryptographic internals are external library behavior, not independently audited here. The source shows an Origin check on OAuth consent when the header is present; when absent it relies on the session cookie. `app/api/sdk/authorize/route.ts:38-53`; `README.md:116-117`. A verified `vb:true` assertion is a five-minute snapshot; revocation after issuance does not invalidate that already issued signature until it expires. `lib/sdk-crypto.ts:40-42,131-143`; `packages/studentproof-oauth/src/server.ts:103-113`.

## 13. FEATURE STATUS MATRIX

Categories: **Implemented and tested** = code plus repository test evidence (often mocked); **Implemented but not end-to-end verified** = code exists, live journey unproven; **Partially implemented** = key pieces absent; **Planned or documented only** = claim without matching implementation; **Not implemented** = no code path found; **Unknown** = source cannot establish external state.

| Feature | Status | Evidence / qualification |
|---|---|---|
| Student/business Google sign-in and account separation | Implemented but not end-to-end verified | `auth.config.ts:6-25`; `auth.ts:10-83`; live Google click untested per `README.md:356`. |
| Deterministic student wallet | Implemented and tested | `lib/wallet.ts:5-25`; downstream isolated flows in `README.md:345-349`; no real custody audit. |
| Current SAMARTH Reclaim request/callback/poll | Implemented but not end-to-end verified | `app/api/verification/start/route.ts:12-49`; `README.md:356`. |
| Current-provider field validation/PRN/college check | Not implemented | `lib/reclaim.ts:34-46`; `app/api/verification/callback/route.ts:32-40`. |
| Proof status versus issuance status | Implemented and tested | `prisma/schema.prisma:32-61`; `lib/issuance-integration.selfcheck.ts`; `README.md:338-340`. |
| Issuance retries/reconciliation | Implemented and tested | Mocked integration checks; real Fuji mint unverified. `lib/issuance-orchestrator.ts:222-374`; `README.md:339,356`. |
| One-year expiry and onchain validity | Implemented and tested | `lib/programme-expiry.ts:1-7`; `contracts/test/StudentCredentialRegistry.t.sol:121-149`; no live journey. |
| Soulbound transfers, owner revocation, provider registry | Implemented and tested | Foundry tests; `contracts/src/StudentCredentialRegistry.sol:100-124,164-188`. |
| Fuji contracts deployed | Implemented but not end-to-end verified | Broadcast artifacts/README addresses; live chain not rechecked. `README.md:294-302`. |
| Student dashboard/re-verification UI | Implemented and tested | UI derivation selfcheck; live browser journey not evidenced. `lib/verification-ui.ts:71-107`; `README.md:340,356`. |
| API-key wallet verification + Valkey limiting | Implemented and tested | `app/api/verify/route.ts:22-96`; policy checks `README.md:342`; live customer use unknown. |
| Developer key CRUD and OAuth-client registration/rotation/revocation | Implemented and tested | Routes and local registration checks. `app/api/developer/oauth-clients/route.ts:11-84`; `README.md:345`. |
| Hosted OAuth/PKCE + Ed25519/JWKS SDK | Implemented and tested | Isolated/stubbed tests and 9 SDK tests; live external production integration unverified. `README.md:343-356`. |
| SDK npm publication | Unknown | Package README claims published; registry not queried. `packages/studentproof-oauth/README.md:8-12`. |
| Automatic enrollment-change detection/revocation | Not implemented | Only contract owner revocation; `contracts/src/StudentCredentialRegistry.sol:100-109`. |
| Wallet transfer/recovery after Google-account change | Not implemented | Deterministic derivation and transfer block. `lib/wallet.ts:5-25`; `contracts/src/StudentCredentialRegistry.sol:164-188`. |
| Multi-university verification | Not implemented | Hardcoded SAMARTH provider. `lib/reclaim.ts:16-27`; `app/api/verification/start/route.ts:12-23`. |
| Admin dashboard, billing and automatic renewal | Not implemented | No corresponding route/model in `app/` or `prisma/schema.prisma:10-199`; Free Beta wording at `app/sdk/sdk-content.tsx:132-161`. |
| Worldwide student network / broader identity protocol | Planned or documented only | `app/docs/page.tsx:312-319`; current one-provider implementation above. |
| Real student traction / external production SDK adoption | Unknown | No metrics or customer evidence in repo; `README.md:356`. |

## 14. CURRENT LIMITATIONS AND OPEN DECISIONS

**Documented gaps:** exact current Reclaim field shape unknown; real provider proof/Fuji mint/external integration not live-tested; onchain exactly-once minting not guaranteed; retry endpoint has no limiter; legacy business key cannot be individually revoked; no webhook without `PUBLIC_URL`; no `/terms` or `/privacy`; full-repo lint includes vendored files; historical recovery sweep has no worker. `README.md:351-365`; `lib/verification-db.ts:422-428`.

**Contradictions/stale text:** `/docs` says credentials do not expire and are valid until revocation, while code computes a one-year expiry (`app/docs/page.tsx:282-285,365-371`; `lib/programme-expiry.ts:1-7`). README says “no installable SDK” and “manual client registration,” while a nested SDK package and self-serve registration API/UI now exist (`README.md:86-105`; `packages/studentproof-oauth/package.json:1-30`; `app/api/developer/oauth-clients/route.ts:25-84`). Solidity's `mintCredential` comment says expiry derives from programme/admission data, but current app computes it independently (`contracts/src/StudentCredentialRegistry.sol:78-82`; `lib/programme-expiry.ts:1-7`). `/docs` implies universal university eligibility, while app hardcodes one provider (`app/docs/page.tsx:365-371`; `lib/reclaim.ts:16-27`). Dashboard fallback identity values are not neutral placeholders (`app/dashboard/page.tsx:21-27`).

**Open decisions, not inferable from code:** first paying customer segment; pricing after free beta (per-call vs subscription); permanent student pricing; university expansion order and universal-provider approach; whether duplicate human identities are acceptable for specific benefits; how to detect early enrollment termination; wallet recovery/custody model; production/mainnet launch criteria; grant amount/roadmap; whether to expand beyond student credentials. The source states future pricing but no model (`lib/business-email.ts:6-16`), and a worldwide student-verification vision but no committed rollout (`app/docs/page.tsx:312-319`).

## 15. TECHNICAL GLOSSARY

| Term | Plain-English meaning in this project |
|---|---|
| Google `sub` | Stable Google account identifier used as the student/business account key, rather than email. `auth.ts:10-14`; `prisma/schema.prisma:10-15`. |
| Derived/embedded wallet | EVM address reconstructed from Google `sub` plus one server secret; StudentProof's server controls derivation. `lib/wallet.ts:5-25`. |
| Reclaim provider | External proof recipe for the SAMARTH portal, identified by a UUID; distinct from the contract's generic trusted string `reclaim`. `lib/reclaim.ts:16-27`; `contracts/script/Deploy.s.sol:27`. |
| zkTLS proof | Reclaim-produced evidence tied to a web session; this app uses SDK `verifyProof`, without storing raw proof fields. `app/api/verification/callback/route.ts:14-40`; `lib/reclaim.ts:41-46`. |
| VerificationRecord | Offchain state for one Reclaim attempt and its separate issuance lifecycle. `prisma/schema.prisma:32-62`. |
| Proof reference | Reclaim proof identifier saved on a verified record; not a unique enrollment ID. `app/api/verification/callback/route.ts:40`; `prisma/schema.prisma:38`. |
| Issuance claim / reconciliation | Atomic database claim, then receipt/event checks to avoid repeated mints after uncertain outcomes. `lib/issuance-orchestrator.ts:265-334`. |
| Soulbound credential | ERC-721 token whose transfers and approvals are disabled; it can expire or be revoked. `contracts/src/StudentCredentialRegistry.sol:100-124,164-188`. |
| Fuji | Avalanche C-Chain test network used by this code (chain ID 43113). `lib/credential-contract.ts:13-18`; `README.md:294-302`. |
| Minter / owner | Separate roles: authorized minter creates credentials; contract owner can rotate minter and revoke tokens. `contracts/src/StudentCredentialRegistry.sol:61-109`. |
| Relying application | Third-party app that asks StudentProof for student status via wallet API or hosted SDK code flow. `README.md:86-124`. |
| API key | Business secret in `x-api-key` to query a supplied wallet's boolean onchain status. `app/api/verify/route.ts:22-86`. |
| OAuth client / code | Registered third-party app and ten-minute, single-use authorization code redeemed server-to-server. `prisma/schema.prisma:156-199`; `lib/sdk-codes.ts:12-50`. |
| PKCE S256 | Verifier/challenge pair that binds the browser's authorization start to the server's code exchange. `lib/sdk-crypto.ts:75-85`. |
| JWKS / `kid` | Public signing keys and key identifier used to verify StudentProof's Ed25519 assertion; private signing key remains server-side. `app/api/sdk/jwks/route.ts:3-25`; `lib/sdk-keys.ts:6-21`. |
| Pairwise subject | Opaque student ID computed separately for each SDK client so different clients cannot directly join their records. `lib/sdk-crypto.ts:88-93`. |
| `vb` | Boolean verified status inside the signed, five-minute SDK assertion. `lib/sdk-crypto.ts:131-143`. |
| Fail closed | Treat chain/limiter/JWKS errors as unavailable, not proof that a student is valid. `app/api/verify/route.ts:88-95`; `packages/studentproof-oauth/README.md:96-108`. |

## Inspection inventory and boundaries

**Inspected:** root README and package/config files; file inventory for `app/`, `components/`, `lib/`, `prisma/`, `contracts/`, `packages/studentproof-oauth/`, `scripts/`, and `public/`; all route-handler source files in `app/api`; authentication/middleware/wallet/database/issuance/Reclaim/contract/SDK/rate-limit modules; Prisma schema and all thirteen migration SQL files at operation level; both Solidity contracts, both deployment scripts, both test suites; current Fuji broadcast records for contract names/addresses/chain; SDK package metadata, README, implementation and test-case inventory; major frontend pages and dashboard/developer/connect/consent interactions; test/selfcheck inventory and README evidence. No tracked application file was changed.

**Not independently examined or verified:** actual `.env.local` or other secret files; live PostgreSQL rows/migration status; live Google/Reclaim/Resend/Valkey/Vercel/Fuji services or npm registry; chain bytecode/transactions/owner/minter balances; deployed website behavior; external demo repository; full byte-level contents of binary assets/video/images, generated SDK `dist`, vendored `contracts/lib`, or npm dependency trees/lockfile internals; every visual style rule and every assertion inside every selfcheck. None of those omitted areas is used as proof of production readiness, traction, or security. This pass did not execute tests or builds.
