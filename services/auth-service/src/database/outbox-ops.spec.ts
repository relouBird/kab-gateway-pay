import { jest as jestApi } from '@jest/globals';
import { PrismaService } from './prisma.service';
import {
  listDeadOutboxEvents,
  replayDeadOutboxEvent,
} from './outbox-log-publisher.service';

describe('identity event outbox operations', () => {
  it('lists dead events without exposing event payloads', async () => {
    const findMany = jestApi
      .fn<() => Promise<unknown[]>>()
      .mockResolvedValue([]);
    const prisma = {
      outboxEvent: { findMany },
    };

    await listDeadOutboxEvents(prisma as unknown as PrismaService);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { deadAt: { not: null }, publishedAt: null },
        take: 100,
        select: {
          id: true,
          eventName: true,
          attempts: true,
          deadAt: true,
        },
      }),
    );
  });

  it('replays a dead identity event without changing its id', async () => {
    const updateMany = jestApi
      .fn<
        (input: {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        }) => Promise<{ count: number }>
      >()
      .mockResolvedValue({ count: 1 });
    const prisma = {
      outboxEvent: { updateMany },
    };
    const eventId = '018bcfe5-6800-7000-8000-000000000001';

    await expect(
      replayDeadOutboxEvent(prisma as unknown as PrismaService, eventId),
    ).resolves.toBe(true);

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: eventId,
          deadAt: { not: null },
          publishedAt: null,
          aggregateType: 'Identity',
        },
        data: expect.objectContaining({
          attempts: 0,
          deadAt: null,
          lastError: null,
          loggedAt: null,
        }),
      }),
    );
    expect(updateMany.mock.calls[0][0].data).not.toHaveProperty('id');
  });
});
