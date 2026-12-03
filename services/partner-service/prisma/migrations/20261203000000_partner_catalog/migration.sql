CREATE TYPE "CatalogVersionStatus" AS ENUM ('DRAFT', 'PUBLISHED');
CREATE TYPE "PartnerType" AS ENUM ('PROVIDER');
CREATE TYPE "PartnerStatus" AS ENUM ('BROUILLON', 'ACTIF', 'SUSPENDU', 'ARCHIVE');
CREATE TYPE "PaymentMethodType" AS ENUM ('MOBILE_MONEY', 'CARD', 'QR_CODE');
CREATE TYPE "PaymentMethodStatus" AS ENUM ('BROUILLON', 'EN_QUALIFICATION', 'ACTIVE', 'SUSPENDUE', 'DESACTIVEE');
CREATE TYPE "PartnerMediaMimeType" AS ENUM ('JPEG', 'PNG', 'WEBP');
CREATE TYPE "CapabilityCode" AS ENUM ('COLLECTION', 'REFUND', 'CANCELLATION', 'STATUS_CHECK', 'PAYOUT', 'TRANSFER');
CREATE TYPE "PublicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXPIRED', 'SUPERSEDED');

CREATE TABLE "CatalogVersion" (
    "id" UUID NOT NULL,
    "version" INTEGER,
    "status" "CatalogVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "sourceVersion" INTEGER,
    "createdBy" UUID NOT NULL,
    "publishedBy" UUID,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CatalogVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CatalogState" (
    "id" TEXT NOT NULL,
    "currentVersion" INTEGER NOT NULL DEFAULT 0,
    "activeVersionId" UUID,
    "eventSequence" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CatalogState_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CatalogState_singleton_check" CHECK ("id" = 'main')
);

CREATE TABLE "CatalogCountry" (
    "id" UUID NOT NULL,
    "catalogVersionId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "isOpen" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "CatalogCountry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CatalogCurrency" (
    "id" UUID NOT NULL,
    "catalogVersionId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "isOpen" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "CatalogCurrency_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Partner" (
    "id" UUID NOT NULL,
    "catalogVersionId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "type" "PartnerType" NOT NULL,
    "nameFr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "status" "PartnerStatus" NOT NULL,
    "contactsCiphertext" TEXT,
    "contactsIv" TEXT,
    "contactsAuthTag" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "Partner_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PartnerContractReference" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "validFrom" DATE NOT NULL,
    "validTo" DATE,
    "externalLocation" TEXT,
    CONSTRAINT "PartnerContractReference_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PartnerMedia" (
    "id" UUID NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "mimeType" "PartnerMediaMimeType" NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdBy" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PartnerMedia_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PartnerMedia_sizeBytes_check" CHECK ("sizeBytes" > 0 AND "sizeBytes" <= 512000)
);

CREATE TABLE "PaymentMethod" (
    "id" UUID NOT NULL,
    "partnerId" UUID NOT NULL,
    "catalogVersionId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "type" "PaymentMethodType" NOT NULL,
    "nameFr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "status" "PaymentMethodStatus" NOT NULL,
    "countryCodes" TEXT[] NOT NULL,
    "currencyCodes" TEXT[] NOT NULL,
    "channels" TEXT[] NOT NULL,
    "customerProfiles" TEXT[] NOT NULL,
    "environments" TEXT[] NOT NULL,
    "imageId" UUID,
    "restrictions" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "PaymentMethod_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MethodCapability" (
    "id" UUID NOT NULL,
    "paymentMethodId" UUID NOT NULL,
    "code" "CapabilityCode" NOT NULL,
    "supported" BOOLEAN NOT NULL DEFAULT false,
    "supportsPartial" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "MethodCapability_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CapabilityLimit" (
    "id" UUID NOT NULL,
    "methodCapabilityId" UUID NOT NULL,
    "currencyCode" TEXT NOT NULL,
    "minimumAmountMinor" BIGINT NOT NULL,
    "maximumAmountMinor" BIGINT NOT NULL,
    "validFrom" DATE NOT NULL,
    "validTo" DATE,
    CONSTRAINT "CapabilityLimit_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CapabilityLimit_amounts_check" CHECK ("minimumAmountMinor" >= 0 AND "maximumAmountMinor" >= "minimumAmountMinor"),
    CONSTRAINT "CapabilityLimit_dates_check" CHECK ("validTo" IS NULL OR "validTo" >= "validFrom")
);

CREATE TABLE "CatalogHistory" (
    "id" UUID NOT NULL,
    "catalogVersionId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityCode" TEXT,
    "reason" TEXT,
    "changes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CatalogHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PublicationRequest" (
    "id" UUID NOT NULL,
    "catalogVersionId" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "baseCatalogVersion" INTEGER NOT NULL,
    "requestedBy" UUID NOT NULL,
    "approvedBy" UUID,
    "qualificationAttestation" JSONB NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMP(3),
    CONSTRAINT "PublicationRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StepUpUse" (
    "jti" UUID NOT NULL,
    "identityId" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "consumedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StepUpUse_pkey" PRIMARY KEY ("jti")
);

CREATE TABLE "DomainOutboxEvent" (
    "eventId" UUID NOT NULL,
    "eventName" TEXT NOT NULL,
    "aggregateId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "catalogVersion" INTEGER NOT NULL,
    "correlationId" UUID NOT NULL,
    "payload" JSONB NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "deadAt" TIMESTAMP(3),
    "lastErrorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DomainOutboxEvent_pkey" PRIMARY KEY ("eventId")
);

CREATE UNIQUE INDEX "CatalogVersion_version_key" ON "CatalogVersion"("version");
CREATE INDEX "CatalogVersion_status_createdAt_idx" ON "CatalogVersion"("status", "createdAt");
CREATE UNIQUE INDEX "CatalogState_activeVersionId_key" ON "CatalogState"("activeVersionId");
CREATE UNIQUE INDEX "CatalogCountry_catalogVersionId_code_key" ON "CatalogCountry"("catalogVersionId", "code");
CREATE INDEX "CatalogCountry_code_isOpen_idx" ON "CatalogCountry"("code", "isOpen");
CREATE UNIQUE INDEX "CatalogCurrency_catalogVersionId_code_key" ON "CatalogCurrency"("catalogVersionId", "code");
CREATE INDEX "CatalogCurrency_code_isOpen_idx" ON "CatalogCurrency"("code", "isOpen");
CREATE UNIQUE INDEX "Partner_catalogVersionId_code_key" ON "Partner"("catalogVersionId", "code");
CREATE INDEX "Partner_code_status_idx" ON "Partner"("code", "status");
CREATE INDEX "PartnerContractReference_partnerId_validFrom_validTo_idx" ON "PartnerContractReference"("partnerId", "validFrom", "validTo");
CREATE UNIQUE INDEX "PartnerMedia_sha256_key" ON "PartnerMedia"("sha256");
CREATE UNIQUE INDEX "PaymentMethod_catalogVersionId_code_key" ON "PaymentMethod"("catalogVersionId", "code");
CREATE INDEX "PaymentMethod_code_status_idx" ON "PaymentMethod"("code", "status");
CREATE INDEX "PaymentMethod_partnerId_status_idx" ON "PaymentMethod"("partnerId", "status");
CREATE INDEX "PaymentMethod_imageId_idx" ON "PaymentMethod"("imageId");
CREATE UNIQUE INDEX "MethodCapability_paymentMethodId_code_key" ON "MethodCapability"("paymentMethodId", "code");
CREATE INDEX "CapabilityLimit_methodCapabilityId_currencyCode_validFrom_validTo_idx" ON "CapabilityLimit"("methodCapabilityId", "currencyCode", "validFrom", "validTo");
CREATE INDEX "CatalogHistory_catalogVersionId_createdAt_idx" ON "CatalogHistory"("catalogVersionId", "createdAt");
CREATE INDEX "CatalogHistory_entityType_entityCode_createdAt_idx" ON "CatalogHistory"("entityType", "entityCode", "createdAt");
CREATE INDEX "PublicationRequest_status_expiresAt_idx" ON "PublicationRequest"("status", "expiresAt");
CREATE INDEX "PublicationRequest_catalogVersionId_revision_status_idx" ON "PublicationRequest"("catalogVersionId", "revision", "status");
CREATE INDEX "StepUpUse_identityId_action_consumedAt_idx" ON "StepUpUse"("identityId", "action", "consumedAt");
CREATE UNIQUE INDEX "DomainOutboxEvent_aggregateId_sequence_key" ON "DomainOutboxEvent"("aggregateId", "sequence");
CREATE INDEX "DomainOutboxEvent_publishedAt_deadAt_nextAttemptAt_idx" ON "DomainOutboxEvent"("publishedAt", "deadAt", "nextAttemptAt");

ALTER TABLE "CatalogState" ADD CONSTRAINT "CatalogState_activeVersionId_fkey" FOREIGN KEY ("activeVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CatalogCountry" ADD CONSTRAINT "CatalogCountry_catalogVersionId_fkey" FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CatalogCurrency" ADD CONSTRAINT "CatalogCurrency_catalogVersionId_fkey" FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Partner" ADD CONSTRAINT "Partner_catalogVersionId_fkey" FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PartnerContractReference" ADD CONSTRAINT "PartnerContractReference_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentMethod" ADD CONSTRAINT "PaymentMethod_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "PartnerMedia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentMethod" ADD CONSTRAINT "PaymentMethod_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentMethod" ADD CONSTRAINT "PaymentMethod_catalogVersionId_fkey" FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MethodCapability" ADD CONSTRAINT "MethodCapability_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CapabilityLimit" ADD CONSTRAINT "CapabilityLimit_methodCapabilityId_fkey" FOREIGN KEY ("methodCapabilityId") REFERENCES "MethodCapability"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CatalogHistory" ADD CONSTRAINT "CatalogHistory_catalogVersionId_fkey" FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PublicationRequest" ADD CONSTRAINT "PublicationRequest_catalogVersionId_fkey" FOREIGN KEY ("catalogVersionId") REFERENCES "CatalogVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION catalog_child_version_id(p_table_name TEXT, p_row JSONB)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
    result UUID;
BEGIN
    IF p_row IS NULL THEN
        RETURN NULL;
    END IF;
    IF p_table_name IN ('CatalogCountry', 'CatalogCurrency', 'Partner', 'PaymentMethod') THEN
        RETURN (p_row->>'catalogVersionId')::UUID;
    ELSIF p_table_name = 'PartnerContractReference' THEN
        SELECT "catalogVersionId" INTO result FROM "Partner" WHERE "id" = (p_row->>'partnerId')::UUID;
    ELSIF p_table_name = 'MethodCapability' THEN
        SELECT "catalogVersionId" INTO result FROM "PaymentMethod" WHERE "id" = (p_row->>'paymentMethodId')::UUID;
    ELSIF p_table_name = 'CapabilityLimit' THEN
        SELECT method."catalogVersionId" INTO result
        FROM "MethodCapability" capability
        JOIN "PaymentMethod" method ON method."id" = capability."paymentMethodId"
        WHERE capability."id" = (p_row->>'methodCapabilityId')::UUID;
    END IF;
    RETURN result;
END;
$$;

CREATE FUNCTION reject_published_catalog_child_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    old_version_id UUID;
    new_version_id UUID;
BEGIN
    IF TG_OP <> 'INSERT' THEN
        old_version_id := catalog_child_version_id(TG_TABLE_NAME, to_jsonb(OLD));
    END IF;
    IF TG_OP <> 'DELETE' THEN
        new_version_id := catalog_child_version_id(TG_TABLE_NAME, to_jsonb(NEW));
    END IF;
    IF EXISTS (
        SELECT 1 FROM "CatalogVersion"
        WHERE "id" IN (old_version_id, new_version_id) AND "status" = 'PUBLISHED'
    ) THEN
        RAISE EXCEPTION 'Published catalog contents are immutable' USING ERRCODE = '55000';
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

CREATE FUNCTION reject_published_catalog_version_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD."status" = 'PUBLISHED' THEN
        RAISE EXCEPTION 'Published catalog versions are immutable' USING ERRCODE = '55000';
    END IF;
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

CREATE FUNCTION reject_catalog_history_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Catalog history is append-only' USING ERRCODE = '55000';
END;
$$;

CREATE FUNCTION reject_partner_media_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Partner media assets are immutable' USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER "CatalogVersion_immutable_published"
BEFORE UPDATE OR DELETE ON "CatalogVersion"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_version_mutation();
CREATE TRIGGER "CatalogCountry_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "CatalogCountry"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "CatalogCurrency_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "CatalogCurrency"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "Partner_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "Partner"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "PartnerContractReference_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "PartnerContractReference"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "PaymentMethod_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "PaymentMethod"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "MethodCapability_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "MethodCapability"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "CapabilityLimit_immutable_published"
BEFORE INSERT OR UPDATE OR DELETE ON "CapabilityLimit"
FOR EACH ROW EXECUTE FUNCTION reject_published_catalog_child_mutation();
CREATE TRIGGER "CatalogHistory_append_only"
BEFORE UPDATE OR DELETE ON "CatalogHistory"
FOR EACH ROW EXECUTE FUNCTION reject_catalog_history_mutation();
CREATE TRIGGER "PartnerMedia_immutable"
BEFORE UPDATE OR DELETE ON "PartnerMedia"
FOR EACH ROW EXECUTE FUNCTION reject_partner_media_mutation();

INSERT INTO "CatalogState" ("id", "currentVersion", "activeVersionId", "eventSequence", "updatedAt")
VALUES ('main', 0, NULL, 0, CURRENT_TIMESTAMP);
