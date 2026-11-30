import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { EVENT_PUBLISHER, type EventPublisher } from './event-publisher';
import { AUTH_CONFIG, type AuthConfig } from '../config/auth.config';
import { HttpSignedEventPublisher } from './http-signed-event-publisher';
import { EVENT_CONSUMERS } from '@kgpay/contracts';

export function listDeadOutboxEvents(prisma: PrismaService) {
  return prisma.outboxEvent.findMany({
    where: { deadAt: { not: null }, publishedAt: null },
    orderBy: { deadAt: 'asc' },
    take: 100,
    select: {
      id: true,
      eventName: true,
      attempts: true,
      deadAt: true,
    },
  });
}

export async function replayDeadOutboxEvent(
  prisma: PrismaService,
  eventId: string,
): Promise<boolean> {
  const result = await prisma.outboxEvent.updateMany({
    where: {
      id: eventId,
      deadAt: { not: null },
      publishedAt: null,
      aggregateType: 'Identity',
    },
    data: {
      attempts: 0,
      nextAttemptAt: new Date(),
      deadAt: null,
      lastError: null,
      loggedAt: null,
    },
  });
  return result.count === 1;
}

@Injectable()
export class LoggingEventPublisher implements EventPublisher {
  private readonly logger = new Logger(LoggingEventPublisher.name);
  private readonly signedPublisher: HttpSignedEventPublisher;

  constructor(@Inject(AUTH_CONFIG) private readonly config: AuthConfig) {
    this.signedPublisher = new HttpSignedEventPublisher(config);
  }

  async publish(
    event: Parameters<EventPublisher['publish']>[0],
  ): Promise<void> {
    if (event.eventName in EVENT_CONSUMERS) {
      if (!this.config.customerServiceEventsUrl) {
        throw new Error('Customer event transport is not configured.');
      }
      await this.signedPublisher.publish(event);
      return;
    }
    this.logger.log(
      JSON.stringify({
        outboxId: event.outboxId,
        eventName: event.eventName,
      }),
    );
  }
}

@Injectable()
export class OutboxLogPublisherService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(OutboxLogPublisherService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EVENT_PUBLISHER) private readonly publisher: EventPublisher,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!this.config.customerServiceEventsUrl) {
      this.logger.warn(
        'Customer event transport is not configured; identity events remain pending.',
      );
    }
    await this.publishPendingEvents();
    this.timer = setInterval(() => {
      void this.publishPendingEvents().catch(() => {
        this.logger.error('Outbox processing failed; events remain persisted.');
      });
    }, 5_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  async listDeadEvents(): Promise<
    Array<{
      id: string;
      eventName: string;
      attempts: number;
      deadAt: Date | null;
    }>
  > {
    return listDeadOutboxEvents(this.prisma);
  }

  async replayDeadEvent(eventId: string): Promise<boolean> {
    return replayDeadOutboxEvent(this.prisma, eventId);
  }

  private async publishPendingEvents(): Promise<void> {
    if (this.running) {
      return;
    }
    this.running = true;
    try {
      const events = await this.prisma.outboxEvent.findMany({
        where: {
          publishedAt: null,
          aggregateType: 'Identity',
          aggregateId: { not: null },
          sequence: { not: null },
          correlationId: { not: null },
          eventName: { in: Object.keys(EVENT_CONSUMERS) },
        },
        orderBy: [{ aggregateId: 'asc' }, { sequence: 'asc' }],
        take: 1000,
        select: {
          id: true,
          eventName: true,
          schemaVersion: true,
          aggregateType: true,
          aggregateId: true,
          sequence: true,
          correlationId: true,
          occurredAt: true,
          payload: true,
          attempts: true,
          nextAttemptAt: true,
          deadAt: true,
        },
      });
      const firstPendingPerAggregate = new Map<
        string,
        (typeof events)[number]
      >();
      for (const event of events) {
        if (
          event.aggregateId &&
          !firstPendingPerAggregate.has(event.aggregateId)
        ) {
          firstPendingPerAggregate.set(event.aggregateId, event);
        }
      }
      for (const event of firstPendingPerAggregate.values()) {
        if (
          event.deadAt ||
          event.nextAttemptAt > new Date() ||
          !this.config.customerServiceEventsUrl
        ) {
          continue;
        }
        try {
          await this.publisher.publish({
            outboxId: event.id,
            eventName: event.eventName,
            schemaVersion: event.schemaVersion,
            aggregateType: event.aggregateType,
            aggregateId: event.aggregateId,
            sequence: event.sequence,
            correlationId: event.correlationId,
            occurredAt: event.occurredAt,
            payload: event.payload,
          });
          await this.prisma.outboxEvent.updateMany({
            where: {
              id: event.id,
              publishedAt: null,
              attempts: event.attempts,
            },
            data: { publishedAt: new Date(), loggedAt: new Date() },
          });
        } catch {
          const attempts = event.attempts + 1;
          const delay = Math.min(1_000 * 2 ** (attempts - 1), 900_000);
          await this.prisma.outboxEvent.updateMany({
            where: {
              id: event.id,
              publishedAt: null,
              attempts: event.attempts,
            },
            data: {
              attempts,
              lastError: 'DELIVERY_FAILED',
              nextAttemptAt: new Date(Date.now() + delay),
              ...(attempts >= 10 ? { deadAt: new Date() } : {}),
            },
          });
          this.logger.warn(
            `Identity event delivery failed; retry ${attempts}/10 was recorded.`,
          );
        }
      }
    } finally {
      this.running = false;
    }
  }
}
