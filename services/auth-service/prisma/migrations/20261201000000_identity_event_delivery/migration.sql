ALTER TABLE "Identity"
ADD COLUMN "eventSequence" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "OutboxEvent"
ADD COLUMN "aggregateType" TEXT,
ADD COLUMN "aggregateId" UUID,
ADD COLUMN "sequence" INTEGER,
ADD COLUMN "correlationId" TEXT,
ADD COLUMN "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "deadAt" TIMESTAMP(3);

WITH identity_events AS (
    SELECT
        "id",
        ("payload"->>'identityId')::UUID AS "identityId",
        ROW_NUMBER() OVER (
            PARTITION BY "payload"->>'identityId'
            ORDER BY "occurredAt", "id"
        )::INTEGER AS "sequence"
    FROM "OutboxEvent"
    WHERE "eventName" IN (
        'IdentityRegistered',
        'IdentityContactChanged',
        'IdentityLocaleChanged',
        'IdentityDisabled'
    )
      AND "publishedAt" IS NULL
      AND "payload" ? 'identityId'
)
UPDATE "OutboxEvent" AS outbox
SET
    "aggregateType" = 'Identity',
    "aggregateId" = identity_events."identityId",
    "sequence" = identity_events."sequence",
    "correlationId" = COALESCE(outbox."payload"->>'correlationId', outbox."id"::TEXT)
FROM identity_events
WHERE outbox."id" = identity_events."id";

UPDATE "OutboxEvent" AS outbox
SET "payload" = jsonb_set(
    outbox."payload" - 'eventId',
    '{subjectType}',
    COALESCE(
        outbox."payload"->'subjectType',
        to_jsonb(identity."subjectType"::TEXT)
    ),
    TRUE
)
FROM "Identity" AS identity
WHERE outbox."eventName" IN (
    'IdentityRegistered',
    'IdentityContactChanged',
    'IdentityLocaleChanged',
    'IdentityDisabled'
)
  AND outbox."aggregateId" = identity."id"
  AND (
      outbox."payload" ? 'eventId'
      OR NOT (outbox."payload" ? 'subjectType')
  );

UPDATE "Identity" AS identity
SET "eventSequence" = COALESCE((
    SELECT MAX("sequence")
    FROM "OutboxEvent"
    WHERE "aggregateType" = 'Identity'
      AND "aggregateId" = identity."id"
), 0);

CREATE INDEX "OutboxEvent_aggregateId_sequence_idx"
ON "OutboxEvent"("aggregateId", "sequence");
CREATE INDEX "OutboxEvent_publishedAt_deadAt_nextAttemptAt_idx"
ON "OutboxEvent"("publishedAt", "deadAt", "nextAttemptAt");
