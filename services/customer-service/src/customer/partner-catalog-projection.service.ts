import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  parsePartnerCatalogSnapshot,
  PartnerCatalogSnapshotValidationError,
  type PartnerCatalogSnapshot,
  type PartnerDomainEvent,
} from '@kgpay/contracts';
import { Prisma } from '../generated/prisma/client';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { PrismaService } from '../database/prisma.service';
import {
  verifyEventSignature,
  signEventBody,
} from '../security/event-signature';

const PROJECTION_STATE_ID = 'current';
const SNAPSHOT_TIMEOUT_MS = 10_000;

@Injectable()
export class PartnerCatalogProjectionService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  async listAvailableMethods(): Promise<unknown[]> {
    const state = await this.prisma.partnerCatalogProjectionState.findUnique({
      where: { id: PROJECTION_STATE_ID },
      select: { status: true },
    });
    if (!state) {
      throw new ServiceUnavailableException(
        'Partner catalog projection is not initialized.',
      );
    }
    return this.prisma.partnerCatalogProjectedMethod.findMany({
      where: { partnerStatus: 'ACTIF', methodStatus: 'ACTIVE' },
      orderBy: [{ partnerNameFr: 'asc' }, { methodNameFr: 'asc' }],
      select: {
        partnerCode: true,
        partnerNameFr: true,
        partnerNameEn: true,
        partnerStatus: true,
        methodCode: true,
        methodNameFr: true,
        methodNameEn: true,
        methodStatus: true,
        countryCodes: true,
        currencyCodes: true,
        environments: true,
        imageId: true,
        imageUrl: true,
        catalogVersion: true,
      },
    });
  }

  async getMethod(partnerCode: string, methodCode: string) {
    const state = await this.prisma.partnerCatalogProjectionState.findUnique({
      where: { id: PROJECTION_STATE_ID },
      select: { status: true },
    });
    if (!state) {
      throw new ServiceUnavailableException(
        'Partner catalog projection is not initialized.',
      );
    }
    return this.prisma.partnerCatalogProjectedMethod.findUnique({
      where: {
        partnerCode_methodCode: { partnerCode, methodCode },
      },
    });
  }

  async syncSnapshot(): Promise<{
    catalogVersion: number;
    methodCount: number;
  }> {
    const snapshot = await this.fetchSnapshot();
    await this.prisma.$transaction(
      async (transaction) => {
        await this.lockProjection(transaction);
        await this.replaceProjection(transaction, snapshot);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return {
      catalogVersion: snapshot.catalogVersion,
      methodCount: snapshot.partners.reduce(
        (count, partner) => count + partner.methods.length,
        0,
      ),
    };
  }

  async processEvent(
    event: PartnerDomainEvent,
  ): Promise<'processed' | 'duplicate' | 'stale'> {
    const received = await this.prisma.inboxEvent.findUnique({
      where: { eventId: event.eventId },
      select: { eventId: true },
    });
    if (received) return 'duplicate';

    const snapshot = await this.fetchSnapshot();
    if (snapshot.catalogVersion < event.payload.catalogVersion) {
      throw new ServiceUnavailableException(
        'Partner catalog snapshot is older than the received event.',
      );
    }

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          await this.lockProjection(transaction);
          const duplicate = await transaction.inboxEvent.findUnique({
            where: { eventId: event.eventId },
            select: { eventId: true },
          });
          if (duplicate) return 'duplicate';

          const state =
            await transaction.partnerCatalogProjectionState.findUnique({
              where: { id: PROJECTION_STATE_ID },
              select: { lastEventSequence: true },
            });
          if (state && event.sequence <= state.lastEventSequence) {
            await this.recordInboxEvent(transaction, event);
            return 'stale';
          }

          await this.replaceProjection(transaction, snapshot, event.sequence);
          await this.recordInboxEvent(transaction, event);
          return 'processed';
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        const duplicate = await this.prisma.inboxEvent.findUnique({
          where: { eventId: event.eventId },
          select: { eventId: true },
        });
        if (duplicate) return 'duplicate';
      }
      if (isPrismaErrorCode(error, 'P2034')) {
        throw new ServiceUnavailableException(
          'Partner catalog projection update must be retried.',
        );
      }
      throw error;
    }
  }

  private async fetchSnapshot(): Promise<PartnerCatalogSnapshot> {
    const secret = this.config.partnerCatalogHmacSecret;
    const url = this.config.partnerCatalogSnapshotUrl;
    if (!secret || !url) {
      throw new ServiceUnavailableException(
        'Partner catalog synchronization is not configured.',
      );
    }

    const requestBody = Buffer.alloc(0);
    const timestamp = String(Math.floor(Date.now() / 1000));
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          'x-kgpay-timestamp': timestamp,
          'x-kgpay-signature': signEventBody(requestBody, timestamp, secret),
        },
        signal: AbortSignal.timeout(SNAPSHOT_TIMEOUT_MS),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Partner catalog snapshot could not be retrieved.',
      );
    }
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Partner catalog snapshot could not be retrieved.',
      );
    }

    const body = Buffer.from(await response.arrayBuffer());
    verifyEventSignature(
      body,
      response.headers.get('x-kgpay-timestamp') ?? undefined,
      response.headers.get('x-kgpay-signature') ?? undefined,
      secret,
      this.config.eventSignatureToleranceSeconds,
    );

    let value: unknown;
    try {
      value = JSON.parse(body.toString('utf8'));
    } catch {
      throw new ServiceUnavailableException(
        'Partner catalog snapshot is invalid.',
      );
    }
    try {
      return parsePartnerCatalogSnapshot(value);
    } catch (error) {
      if (error instanceof PartnerCatalogSnapshotValidationError) {
        throw new ServiceUnavailableException(
          'Partner catalog snapshot is invalid.',
        );
      }
      throw error;
    }
  }

  private async replaceProjection(
    transaction: Prisma.TransactionClient,
    snapshot: PartnerCatalogSnapshot,
    eventSequence?: number,
  ): Promise<void> {
    const previous = await transaction.partnerCatalogProjectionState.findUnique(
      {
        where: { id: PROJECTION_STATE_ID },
      },
    );
    if (previous && snapshot.catalogVersion < previous.catalogVersion) {
      throw new ServiceUnavailableException(
        'Partner catalog snapshot would roll back the local projection.',
      );
    }

    const syncedAt = new Date();
    const methods = snapshot.partners.flatMap((partner) =>
      partner.methods.map((method) => ({
        partnerCode: partner.code,
        partnerNameFr: partner.nameFr,
        partnerNameEn: partner.nameEn,
        partnerStatus: partner.status,
        methodCode: method.code,
        methodNameFr: method.nameFr,
        methodNameEn: method.nameEn,
        methodStatus: method.status,
        countryCodes: method.countryCodes,
        currencyCodes: method.currencyCodes,
        environments: method.environments,
        imageId: method.imageId,
        imageUrl: method.imageUrl,
        catalogVersion: snapshot.catalogVersion,
        syncedAt,
      })),
    );

    await transaction.partnerCatalogProjectedMethod.deleteMany();
    if (methods.length > 0) {
      await transaction.partnerCatalogProjectedMethod.createMany({
        data: methods,
      });
    }
    await transaction.partnerCatalogProjectionState.upsert({
      where: { id: PROJECTION_STATE_ID },
      create: {
        id: PROJECTION_STATE_ID,
        status: snapshot.status,
        catalogVersion: snapshot.catalogVersion,
        lastEventSequence: eventSequence ?? 0,
        syncedAt,
      },
      update: {
        status: snapshot.status,
        catalogVersion: snapshot.catalogVersion,
        ...(eventSequence === undefined
          ? {}
          : { lastEventSequence: eventSequence }),
        syncedAt,
      },
    });
  }

  private async recordInboxEvent(
    transaction: Prisma.TransactionClient,
    event: PartnerDomainEvent,
  ): Promise<void> {
    await transaction.inboxEvent.create({
      data: {
        eventId: event.eventId,
        eventType: event.type,
        producer: event.producer,
        aggregateId: event.aggregateId,
        sequence: event.sequence,
        correlationId: event.correlationId,
        processedAt: new Date(),
      },
    });
  }

  private lockProjection(
    transaction: Prisma.TransactionClient,
  ): Promise<unknown> {
    return transaction.$queryRaw`
      SELECT pg_advisory_xact_lock(hashtext(${PROJECTION_STATE_ID}))::text
    `;
  }
}

function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
