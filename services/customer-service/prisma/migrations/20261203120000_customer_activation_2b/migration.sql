CREATE TYPE "CustomerActivationStatus" AS ENUM ('EN_COURS', 'ACTIVE', 'REFUSEE', 'SUSPENDUE');

CREATE TABLE "CustomerProviderLink" (
    "id" UUID NOT NULL,
    "customerId" UUID NOT NULL,
    "partnerCode" TEXT NOT NULL,
    "createdBy" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerProviderLink_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerActivationRequest" (
    "id" UUID NOT NULL,
    "providerLinkId" UUID NOT NULL,
    "methodCode" TEXT NOT NULL,
    "status" "CustomerActivationStatus" NOT NULL DEFAULT 'EN_COURS',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdBy" UUID NOT NULL,
    "updatedBy" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerActivationRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerActivationHistory" (
    "id" UUID NOT NULL,
    "activationRequestId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "fromStatus" "CustomerActivationStatus",
    "toStatus" "CustomerActivationStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerActivationHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PartnerCatalogProjectionState" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "catalogVersion" INTEGER NOT NULL DEFAULT 0,
    "lastEventSequence" INTEGER NOT NULL DEFAULT 0,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartnerCatalogProjectionState_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PartnerCatalogProjectedMethod" (
    "partnerCode" TEXT NOT NULL,
    "partnerNameFr" TEXT NOT NULL,
    "partnerNameEn" TEXT NOT NULL,
    "partnerStatus" TEXT NOT NULL,
    "methodCode" TEXT NOT NULL,
    "methodNameFr" TEXT NOT NULL,
    "methodNameEn" TEXT NOT NULL,
    "methodStatus" TEXT NOT NULL,
    "countryCodes" TEXT[] NOT NULL,
    "currencyCodes" TEXT[] NOT NULL,
    "environments" TEXT[] NOT NULL,
    "imageId" UUID,
    "imageUrl" TEXT,
    "catalogVersion" INTEGER NOT NULL,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartnerCatalogProjectedMethod_pkey" PRIMARY KEY ("partnerCode", "methodCode")
);

CREATE UNIQUE INDEX "CustomerProviderLink_customerId_partnerCode_key"
    ON "CustomerProviderLink"("customerId", "partnerCode");
CREATE INDEX "CustomerProviderLink_partnerCode_createdAt_idx"
    ON "CustomerProviderLink"("partnerCode", "createdAt");
CREATE UNIQUE INDEX "CustomerActivationRequest_providerLinkId_methodCode_key"
    ON "CustomerActivationRequest"("providerLinkId", "methodCode");
CREATE INDEX "CustomerActivationRequest_status_updatedAt_idx"
    ON "CustomerActivationRequest"("status", "updatedAt");
CREATE INDEX "CustomerActivationHistory_activationRequestId_createdAt_idx"
    ON "CustomerActivationHistory"("activationRequestId", "createdAt");
CREATE INDEX "PartnerCatalogProjectedMethod_methodStatus_partnerStatus_idx"
    ON "PartnerCatalogProjectedMethod"("methodStatus", "partnerStatus");

ALTER TABLE "CustomerProviderLink"
    ADD CONSTRAINT "CustomerProviderLink_customerId_fkey"
    FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CustomerActivationRequest"
    ADD CONSTRAINT "CustomerActivationRequest_providerLinkId_fkey"
    FOREIGN KEY ("providerLinkId") REFERENCES "CustomerProviderLink"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CustomerActivationHistory"
    ADD CONSTRAINT "CustomerActivationHistory_activationRequestId_fkey"
    FOREIGN KEY ("activationRequestId") REFERENCES "CustomerActivationRequest"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION prevent_customer_activation_history_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Customer activation history is append-only.';
END;
$$;

CREATE TRIGGER "CustomerActivationHistory_append_only"
BEFORE UPDATE OR DELETE ON "CustomerActivationHistory"
FOR EACH ROW EXECUTE FUNCTION prevent_customer_activation_history_mutation();
