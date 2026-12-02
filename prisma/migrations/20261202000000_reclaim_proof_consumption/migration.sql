-- An empty ledger is compatible with historical verification records, even
-- where their nullable proofReference or reclaimSessionId values repeat.
-- Existing verified rows remain historical and cannot transition again.
CREATE TABLE "ReclaimProofConsumption" (
    "proofIdentifier" TEXT NOT NULL,
    "reclaimSessionId" TEXT NOT NULL,
    "verificationRecordId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReclaimProofConsumption_pkey" PRIMARY KEY ("proofIdentifier")
);

CREATE UNIQUE INDEX "ReclaimProofConsumption_reclaimSessionId_key" ON "ReclaimProofConsumption"("reclaimSessionId");
CREATE UNIQUE INDEX "ReclaimProofConsumption_verificationRecordId_key" ON "ReclaimProofConsumption"("verificationRecordId");
ALTER TABLE "ReclaimProofConsumption" ADD CONSTRAINT "ReclaimProofConsumption_verificationRecordId_fkey"
  FOREIGN KEY ("verificationRecordId") REFERENCES "VerificationRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
