-- CreateTable
CREATE TABLE "webhook_events" (
    "id" TEXT NOT NULL,
    "source" TEXT,
    "event_type" TEXT,
    "data" JSONB NOT NULL,
    "headers" JSONB,
    "status" TEXT NOT NULL DEFAULT 'received',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "webhook_events_source_created_at_idx" ON "webhook_events"("source", "created_at");

-- RenameIndex
ALTER INDEX "CapabilityLimit_methodCapabilityId_currencyCode_validFrom_valid" RENAME TO "CapabilityLimit_methodCapabilityId_currencyCode_validFrom_v_idx";
