CREATE TYPE "CatalogVersionStatus" AS ENUM ('DRAFT', 'PUBLISHED');
CREATE TYPE "HistoryVisibility" AS ENUM ('CUSTOMER', 'STAFF');

ALTER TABLE "Customer"
ADD COLUMN "eventSequence" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "CustomerFile"
ADD COLUMN "profileCiphertext" TEXT,
ADD COLUMN "profileIv" TEXT,
ADD COLUMN "profileAuthTag" TEXT,
ADD COLUMN "profileVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "assignedTo" UUID,
ADD COLUMN "previousFileId" UUID,
ADD COLUMN "isCurrent" BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN "suspendedFromStatus" "CustomerFileStatus",
ADD COLUMN "rejectionReasonCode" TEXT,
ADD COLUMN "rejectionDetail" TEXT,
ADD COLUMN "submittedAt" TIMESTAMP(3);

CREATE TABLE "CatalogVersion" (
    "id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "CatalogVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "formFields" JSONB NOT NULL,
    "documentRequirements" JSONB NOT NULL,
    "rejectionReasons" JSONB NOT NULL,
    "createdBy" UUID NOT NULL,
    "publishedBy" UUID,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CatalogVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FileEvent" (
    "id" UUID NOT NULL,
    "customerFileId" UUID NOT NULL,
    "actorId" UUID,
    "eventType" TEXT NOT NULL,
    "visibility" "HistoryVisibility" NOT NULL DEFAULT 'CUSTOMER',
    "message" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FileEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FileComment" (
    "id" UUID NOT NULL,
    "customerFileId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FileComment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ComplementRequest" (
    "id" UUID NOT NULL,
    "customerFileId" UUID NOT NULL,
    "requestedBy" UUID NOT NULL,
    "requestedItems" JSONB NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fulfilledAt" TIMESTAMP(3),
    CONSTRAINT "ComplementRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerDocument" (
    "id" UUID NOT NULL,
    "customerFileId" UUID NOT NULL,
    "requirementCode" TEXT NOT NULL,
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CustomerDocument_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DocumentVersion" (
    "id" UUID NOT NULL,
    "customerDocumentId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "uploadedBy" UUID NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DocumentVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StepUpUse" (
    "jti" UUID NOT NULL,
    "identityId" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StepUpUse_pkey" PRIMARY KEY ("jti")
);

CREATE TABLE "DomainOutboxEvent" (
    "eventId" UUID NOT NULL,
    "eventName" TEXT NOT NULL,
    "aggregateId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "correlationId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "deadAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DomainOutboxEvent_pkey" PRIMARY KEY ("eventId")
);

CREATE TABLE "NotificationDelivery" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "eventName" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leaseUntil" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "deadAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationDelivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CatalogVersion_version_key" ON "CatalogVersion"("version");
CREATE INDEX "CustomerFile_status_assignedTo_createdAt_idx" ON "CustomerFile"("status", "assignedTo", "createdAt");
CREATE UNIQUE INDEX "CustomerFile_one_current_per_customer_key" ON "CustomerFile"("customerId") WHERE "isCurrent" = TRUE;
CREATE INDEX "FileEvent_customerFileId_createdAt_idx" ON "FileEvent"("customerFileId", "createdAt");
CREATE INDEX "FileComment_customerFileId_createdAt_idx" ON "FileComment"("customerFileId", "createdAt");
CREATE INDEX "ComplementRequest_customerFileId_createdAt_idx" ON "ComplementRequest"("customerFileId", "createdAt");
CREATE INDEX "CustomerDocument_customerFileId_requirementCode_deletedAt_idx" ON "CustomerDocument"("customerFileId", "requirementCode", "deletedAt");
CREATE UNIQUE INDEX "DocumentVersion_storageKey_key" ON "DocumentVersion"("storageKey");
CREATE UNIQUE INDEX "DocumentVersion_customerDocumentId_version_key" ON "DocumentVersion"("customerDocumentId", "version");
CREATE INDEX "DocumentVersion_customerDocumentId_uploadedAt_idx" ON "DocumentVersion"("customerDocumentId", "uploadedAt");
CREATE UNIQUE INDEX "DomainOutboxEvent_aggregateId_sequence_key" ON "DomainOutboxEvent"("aggregateId", "sequence");
CREATE INDEX "DomainOutboxEvent_publishedAt_deadAt_nextAttemptAt_idx" ON "DomainOutboxEvent"("publishedAt", "deadAt", "nextAttemptAt");
CREATE UNIQUE INDEX "NotificationDelivery_eventId_key" ON "NotificationDelivery"("eventId");
CREATE INDEX "NotificationDelivery_sentAt_deadAt_nextAttemptAt_idx" ON "NotificationDelivery"("sentAt", "deadAt", "nextAttemptAt");

ALTER TABLE "CustomerFile"
ADD CONSTRAINT "CustomerFile_catalogVersionId_fkey"
FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "CustomerFile_previousFileId_fkey"
FOREIGN KEY ("previousFileId") REFERENCES "CustomerFile"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "FileEvent"
ADD CONSTRAINT "FileEvent_customerFileId_fkey"
FOREIGN KEY ("customerFileId") REFERENCES "CustomerFile"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FileComment"
ADD CONSTRAINT "FileComment_customerFileId_fkey"
FOREIGN KEY ("customerFileId") REFERENCES "CustomerFile"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ComplementRequest"
ADD CONSTRAINT "ComplementRequest_customerFileId_fkey"
FOREIGN KEY ("customerFileId") REFERENCES "CustomerFile"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CustomerDocument"
ADD CONSTRAINT "CustomerDocument_customerFileId_fkey"
FOREIGN KEY ("customerFileId") REFERENCES "CustomerFile"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DocumentVersion"
ADD CONSTRAINT "DocumentVersion_customerDocumentId_fkey"
FOREIGN KEY ("customerDocumentId") REFERENCES "CustomerDocument"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DomainOutboxEvent"
ADD CONSTRAINT "DomainOutboxEvent_aggregateId_fkey"
FOREIGN KEY ("aggregateId") REFERENCES "Customer"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "NotificationDelivery"
ADD CONSTRAINT "NotificationDelivery_customerId_fkey"
FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
ON DELETE RESTRICT ON UPDATE CASCADE,
ADD CONSTRAINT "NotificationDelivery_eventId_fkey"
FOREIGN KEY ("eventId") REFERENCES "DomainOutboxEvent"("eventId")
ON DELETE RESTRICT ON UPDATE CASCADE;
