CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "PreferredLocale" AS ENUM ('fr', 'en');
CREATE TYPE "CustomerFileStatus" AS ENUM (
    'BROUILLON',
    'SOUMIS',
    'A_VERIFIER',
    'INCOMPLET',
    'VALIDE',
    'REJETE',
    'SUSPENDU',
    'CLOTURE'
);

CREATE TABLE "Customer" (
    "id" UUID NOT NULL,
    "identityId" UUID NOT NULL,
    "contactCiphertext" TEXT NOT NULL,
    "contactIv" TEXT NOT NULL,
    "contactAuthTag" TEXT NOT NULL,
    "emailSearchHash" TEXT NOT NULL,
    "preferredLocale" "PreferredLocale" NOT NULL,
    "lastIdentitySequence" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerFile" (
    "id" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "status" "CustomerFileStatus" NOT NULL DEFAULT 'BROUILLON',
    "catalogVersionId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerFile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InboxEvent" (
    "eventId" UUID NOT NULL,
    "eventType" TEXT NOT NULL,
    "producer" TEXT NOT NULL,
    "aggregateId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "correlationId" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    CONSTRAINT "InboxEvent_pkey" PRIMARY KEY ("eventId")
);

CREATE UNIQUE INDEX "Customer_identityId_key" ON "Customer"("identityId");
CREATE INDEX "Customer_emailSearchHash_idx" ON "Customer"("emailSearchHash");
CREATE INDEX "CustomerFile_customerId_status_idx" ON "CustomerFile"("customerId", "status");
CREATE INDEX "InboxEvent_aggregateId_sequence_idx" ON "InboxEvent"("aggregateId", "sequence");
CREATE INDEX "InboxEvent_processedAt_receivedAt_idx" ON "InboxEvent"("processedAt", "receivedAt");

ALTER TABLE "CustomerFile"
ADD CONSTRAINT "CustomerFile_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
