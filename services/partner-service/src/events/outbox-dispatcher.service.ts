import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { signEventBody } from "../security/event-signature";
import { PARTNER_CONFIG, type PartnerConfig } from "../config/partner.config";
import { PrismaService } from "../database/prisma.service";

const POLL_INTERVAL_MS = 5_000;
const BATCH_SIZE = 25;
const MAX_ATTEMPTS = 10;

@Injectable()
export class OutboxDispatcherService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxDispatcherService.name);
  private timer: NodeJS.Timeout | undefined;
  private dispatching = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PARTNER_CONFIG) private readonly config: PartnerConfig,
  ) {}

  onModuleInit(): void {
    if (!this.config.eventDeliveryUrl) return;
    this.timer = setInterval(() => {
      void this.dispatchPending().catch((error: unknown) => {
        this.logger.error(
          `Outbox dispatch cycle failed (${this.errorName(error)}).`,
        );
      });
    }, POLL_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async dispatchPending(): Promise<void> {
    if (this.dispatching || !this.config.eventDeliveryUrl) return;
    this.dispatching = true;
    try {
      const events = await this.prisma.domainOutboxEvent.findMany({
        where: {
          publishedAt: null,
          deadAt: null,
          nextAttemptAt: { lte: new Date() },
        },
        orderBy: { createdAt: "asc" },
        take: BATCH_SIZE,
      });
      for (const event of events) await this.deliver(event);
    } finally {
      this.dispatching = false;
    }
  }

  private async deliver(event: {
    eventId: string;
    payload: unknown;
    attempts: number;
  }): Promise<void> {
    const body = Buffer.from(JSON.stringify(event.payload), "utf8");
    const timestamp = String(Math.floor(Date.now() / 1000));
    try {
      const response = await fetch(this.config.eventDeliveryUrl!, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-kgpay-timestamp": timestamp,
          "x-kgpay-signature": signEventBody(
            body,
            timestamp,
            this.config.eventHmacSecret,
          ),
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        await this.recordFailure(
          event.eventId,
          event.attempts,
          `HTTP_${response.status}`,
        );
        return;
      }
      await this.prisma.domainOutboxEvent.update({
        where: { eventId: event.eventId },
        data: {
          publishedAt: new Date(),
          attempts: { increment: 1 },
          lastErrorCode: null,
        },
      });
    } catch (error) {
      await this.recordFailure(
        event.eventId,
        event.attempts,
        this.errorName(error),
      );
    }
  }

  private async recordFailure(
    eventId: string,
    attempts: number,
    errorCode: string,
  ): Promise<void> {
    const nextAttempt = attempts + 1;
    const isDead = nextAttempt >= MAX_ATTEMPTS;
    const delayMs = Math.min(900_000, 1_000 * 2 ** attempts);
    await this.prisma.domainOutboxEvent.update({
      where: { eventId },
      data: {
        attempts: { increment: 1 },
        ...(isDead
          ? { deadAt: new Date() }
          : { nextAttemptAt: new Date(Date.now() + delayMs) }),
        lastErrorCode: errorCode.slice(0, 64),
      },
    });
    this.logger.warn(
      isDead
        ? `Outbox event marked dead after ${MAX_ATTEMPTS} attempts (${errorCode}).`
        : `Outbox event delivery deferred (${errorCode}).`,
    );
  }

  private errorName(error: unknown): string {
    return error instanceof Error ? error.name.slice(0, 64) : "UNKNOWN_ERROR";
  }
}
