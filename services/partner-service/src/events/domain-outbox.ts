import type { Prisma } from "../generated/prisma/client";
import type { MethodCapabilityCode, PartnerEventName } from "@kgpay/contracts";
import { createUuidV7 } from "../common/uuid-v7";

const CATALOG_STATE_ID = "main";

export async function appendPartnerEvent(
  transaction: Prisma.TransactionClient,
  input: {
    catalogVersionId: string;
    catalogVersion: number;
    eventName: PartnerEventName;
    correlationId: string;
    partnerCode?: string;
    methodCode?: string;
    capabilityCode?: MethodCapabilityCode;
  },
): Promise<void> {
  const state = await transaction.catalogState.update({
    where: { id: CATALOG_STATE_ID },
    data: { eventSequence: { increment: 1 } },
    select: { eventSequence: true },
  });
  const eventId = createUuidV7();
  const occurredAt = new Date().toISOString();
  const payload = {
    eventId,
    type: input.eventName,
    version: 1,
    producer: "partner-service",
    aggregateType: "CatalogVersion",
    aggregateId: input.catalogVersionId,
    sequence: state.eventSequence,
    correlationId: input.correlationId,
    occurredAt,
    payload: {
      catalogVersion: input.catalogVersion,
      ...(input.partnerCode ? { partnerCode: input.partnerCode } : {}),
      ...(input.methodCode ? { methodCode: input.methodCode } : {}),
      ...(input.capabilityCode ? { capabilityCode: input.capabilityCode } : {}),
    },
  };
  await transaction.domainOutboxEvent.create({
    data: {
      eventId,
      eventName: input.eventName,
      aggregateId: input.catalogVersionId,
      sequence: state.eventSequence,
      catalogVersion: input.catalogVersion,
      correlationId: input.correlationId,
      payload,
    },
  });
}
