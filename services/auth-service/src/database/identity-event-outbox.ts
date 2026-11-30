import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/generated';

export type CustomerIdentityEventName =
  | 'IdentityRegistered'
  | 'IdentityContactChanged'
  | 'IdentityLocaleChanged'
  | 'IdentityDisabled';

export async function appendCustomerIdentityEvent(
  transaction: Prisma.TransactionClient,
  input: {
    identityId: string;
    eventName: CustomerIdentityEventName;
    correlationId: string;
    occurredAt: Date;
    payload: Prisma.InputJsonObject;
  },
): Promise<void> {
  const identity = await transaction.identity.update({
    where: { id: input.identityId },
    data: { eventSequence: { increment: 1 } },
    select: { eventSequence: true },
  });
  await transaction.outboxEvent.create({
    data: {
      id: randomUUID(),
      eventName: input.eventName,
      schemaVersion: 1,
      payload: input.payload,
      aggregateType: 'Identity',
      aggregateId: input.identityId,
      sequence: identity.eventSequence,
      correlationId: input.correlationId,
      occurredAt: input.occurredAt,
    },
  });
}
