import type { Prisma } from '../generated/prisma/client';
import { createUuidV7 } from '../common/uuid-v7';

export async function appendCustomerEvent(
  transaction: Prisma.TransactionClient,
  input: {
    customerId: string;
    eventName: string;
    correlationId: string;
    payload: Prisma.InputJsonObject;
  },
): Promise<void> {
  const customer = await transaction.customer.update({
    where: { id: input.customerId },
    data: { eventSequence: { increment: 1 } },
    select: { eventSequence: true },
  });
  const eventId = createUuidV7();
  await transaction.domainOutboxEvent.create({
    data: {
      eventId,
      eventName: input.eventName,
      aggregateId: input.customerId,
      sequence: customer.eventSequence,
      correlationId: input.correlationId,
      payload: input.payload,
    },
  });
  if (
    [
      'CustomerFileComplementRequested',
      'CustomerFileValidated',
      'CustomerFileRejected',
    ].includes(input.eventName)
  ) {
    await transaction.notificationDelivery.create({
      data: {
        id: createUuidV7(),
        eventId,
        customerId: input.customerId,
        eventName: input.eventName,
      },
    });
  }
}
