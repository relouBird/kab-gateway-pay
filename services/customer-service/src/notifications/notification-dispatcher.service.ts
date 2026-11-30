import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { decryptContact } from '../security/pii-crypto';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { PrismaService } from '../database/prisma.service';
import {
  CUSTOMER_NOTIFIER,
  type CustomerNotificationEvent,
  type Notifier,
} from './notifier';

const MAX_ATTEMPTS = 10;

@Injectable()
export class NotificationDispatcherService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(NotificationDispatcherService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
    @Inject(CUSTOMER_NOTIFIER) private readonly notifier: Notifier,
  ) {}

  onModuleInit(): void {
    if (this.config.nodeEnv === 'test') {
      return;
    }
    void this.dispatchPending().catch(() => {
      this.logger.error('Customer notification processing failed.');
    });
    this.timer = setInterval(() => {
      void this.dispatchPending().catch(() => {
        this.logger.error('Customer notification processing failed.');
      });
    }, 5_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  async dispatchPending(): Promise<void> {
    if (this.running) {
      return;
    }
    this.running = true;
    try {
      const now = new Date();
      const deliveries = await this.prisma.notificationDelivery.findMany({
        where: {
          sentAt: null,
          deadAt: null,
          nextAttemptAt: { lte: now },
          OR: [{ leaseUntil: null }, { leaseUntil: { lte: now } }],
        },
        orderBy: { createdAt: 'asc' },
        take: 100,
        select: {
          id: true,
          eventId: true,
          eventName: true,
          attempts: true,
          customer: {
            select: {
              identityId: true,
              contactCiphertext: true,
              contactIv: true,
              contactAuthTag: true,
              preferredLocale: true,
            },
          },
        },
      });

      for (const delivery of deliveries) {
        const leaseUntil = new Date(Date.now() + 60_000);
        const claimed = await this.prisma.notificationDelivery.updateMany({
          where: {
            id: delivery.id,
            sentAt: null,
            deadAt: null,
            nextAttemptAt: { lte: new Date() },
            OR: [{ leaseUntil: null }, { leaseUntil: { lte: new Date() } }],
          },
          data: { leaseUntil },
        });
        if (claimed.count !== 1) {
          continue;
        }

        try {
          if (!isNotificationEvent(delivery.eventName)) {
            throw new Error('Unsupported customer notification event.');
          }
          const contact = decryptContact(
            {
              ciphertext: delivery.customer.contactCiphertext,
              iv: delivery.customer.contactIv,
              authTag: delivery.customer.contactAuthTag,
            },
            delivery.customer.identityId,
            this.config.piiEncryptionKey,
          );
          await this.notifier.send({
            to: contact.email,
            locale: delivery.customer.preferredLocale,
            eventName: delivery.eventName,
          });
          await this.prisma.notificationDelivery.updateMany({
            where: {
              id: delivery.id,
              sentAt: null,
              leaseUntil,
              attempts: delivery.attempts,
            },
            data: { sentAt: new Date(), leaseUntil: null },
          });
        } catch {
          const attempts = delivery.attempts + 1;
          const delay = Math.min(1_000 * 2 ** (attempts - 1), 900_000);
          await this.prisma.notificationDelivery.updateMany({
            where: {
              id: delivery.id,
              sentAt: null,
              leaseUntil,
              attempts: delivery.attempts,
            },
            data: {
              attempts,
              nextAttemptAt: new Date(Date.now() + delay),
              leaseUntil: null,
              lastError: 'SMTP_DELIVERY_FAILED',
              ...(attempts >= MAX_ATTEMPTS ? { deadAt: new Date() } : {}),
            },
          });
          this.logger.warn(
            `Customer notification ${delivery.eventId} failed; retry ${attempts}/${MAX_ATTEMPTS} was recorded.`,
          );
        }
      }
    } finally {
      this.running = false;
    }
  }
}

function isNotificationEvent(
  value: string,
): value is CustomerNotificationEvent {
  return (
    value === 'CustomerFileComplementRequested' ||
    value === 'CustomerFileValidated' ||
    value === 'CustomerFileRejected'
  );
}
