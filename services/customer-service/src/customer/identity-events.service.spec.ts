import { ConflictException } from '@nestjs/common';
import { jest as jestApi } from '@jest/globals';
import { parseIdentityEvent } from '@kgpay/contracts';
import { PrismaService } from '../database/prisma.service';
import { decryptContact, encryptContact } from '../security/pii-crypto';
import { IdentityEventsService } from './identity-events.service';

const registeredEvent = () =>
  parseIdentityEvent({
    eventId: '018bcfe5-6800-7000-8000-000000000001',
    type: 'IdentityRegistered',
    version: 1,
    occurredAt: '2026-11-30T00:00:00.000Z',
    producer: 'auth-service',
    aggregateType: 'Identity',
    aggregateId: '018bcfe5-6800-7000-8000-000000000002',
    sequence: 1,
    correlationId: 'registration-1',
    payload: {
      identityId: '018bcfe5-6800-7000-8000-000000000002',
      subjectType: 'CUSTOMER',
      email: 'customer@example.test',
      phone: '+237600000001',
      preferredLocale: 'fr',
    },
  });

const config = {
  databaseUrl: 'postgresql://localhost/kgpay_customer',
  port: 3001,
  corsOrigins: [],
  eventHmacSecret: Buffer.alloc(32, 1),
  piiEncryptionKey: Buffer.alloc(32, 2),
  piiHashKey: Buffer.alloc(32, 3),
  eventSignatureToleranceSeconds: 300,
  jwtVerificationSecrets: ['A'.repeat(64)],
  authIssuer: 'https://auth.example.test',
  authAudience: 'kgpay-services',
  maxReapplications: 3,
  documentStorageDirectory: 'C:\\kgpay-private\\customer-documents',
  syntheticDocumentUploadsEnabled: false,
  nodeEnv: 'test',
  logLevel: 'error',
  smtpHost: '127.0.0.1',
  smtpPort: 1025,
  smtpSecure: false,
  smtpRequireTls: false,
  smtpFrom: 'no-reply@kgpay.local',
} as const;

function createHarness(initialCustomer: unknown = null) {
  let currentCustomer = initialCustomer;
  const inboxIds = new Set<string>();
  const transaction = {
    $queryRaw: jestApi.fn<() => Promise<unknown>>().mockResolvedValue([]),
    inboxEvent: {
      create: jestApi.fn<
        (args: { data: { eventId: string } }) => Promise<unknown>
      >(async ({ data }) => {
        inboxIds.add(data.eventId);
        return data;
      }),
      update: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
    },
    customer: {
      findUnique: jestApi.fn<() => Promise<unknown>>(
        async () => currentCustomer,
      ),
      create: jestApi.fn<(args: { data: unknown }) => Promise<unknown>>(
        async ({ data }) => {
          const created = data as {
            id: string;
            identityId: string;
            files: { create: { id: string } };
          };
          currentCustomer = created;
          return {
            ...created,
            files: [{ id: created.files.create.id }],
          };
        },
      ),
      update: jestApi
        .fn<
          (args: {
            where: { identityId: string };
            data: Record<string, unknown>;
          }) => Promise<unknown>
        >()
        .mockResolvedValue({ eventSequence: 1 }),
    },
    catalogVersion: {
      findFirst: jestApi.fn<() => Promise<null>>().mockResolvedValue(null),
    },
    fileEvent: {
      create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
    },
    domainOutboxEvent: {
      create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
    },
  };
  const prisma = {
    inboxEvent: {
      findUnique: jestApi.fn<
        (args: {
          where: { eventId: string };
        }) => Promise<{ eventId: string } | null>
      >(async ({ where }: { where: { eventId: string } }) =>
        inboxIds.has(where.eventId) ? { eventId: where.eventId } : null,
      ),
      create: transaction.inboxEvent.create,
    },
    customer: {
      findUnique: jestApi.fn<() => Promise<unknown>>(
        async () => currentCustomer,
      ),
    },
    $transaction: jestApi.fn(
      async (callback: (tx: typeof transaction) => Promise<void>) =>
        callback(transaction),
    ),
  };
  return {
    service: new IdentityEventsService(
      prisma as unknown as PrismaService,
      config,
    ),
    prisma,
    transaction,
  };
}

describe('IdentityEventsService', () => {
  it('creates one customer and one draft file for IdentityRegistered, then deduplicates replay', async () => {
    const harness = createHarness();
    const event = registeredEvent();

    await expect(harness.service.process(event)).resolves.toBe('processed');
    await expect(harness.service.process(event)).resolves.toBe('duplicate');

    expect(harness.transaction.customer.create).toHaveBeenCalledTimes(1);
    const createCall = harness.transaction.customer.create.mock.calls[0][0];
    expect(createCall.data).toMatchObject({
      identityId: event.aggregateId,
      preferredLocale: 'fr',
      lastIdentitySequence: 1,
      files: { create: { status: 'BROUILLON' } },
    });
    expect(createCall.data).not.toHaveProperty('email');
    expect(createCall.data).not.toHaveProperty('phone');
  });

  it('does not create another customer or draft when a registration is replayed with a new event id', async () => {
    const event = registeredEvent();
    const existingCustomer = {
      identityId: event.aggregateId,
      lastIdentitySequence: 1,
    };
    const harness = createHarness(existingCustomer);

    await expect(
      harness.service.process({
        ...event,
        eventId: '018bcfe5-6800-7000-8000-000000000003',
      }),
    ).resolves.toBe('processed');

    expect(harness.transaction.customer.create).not.toHaveBeenCalled();
    expect(harness.transaction.inboxEvent.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { processedAt: expect.any(Date) },
      }),
    );
  });

  it('defers a non-registration event until its customer exists', async () => {
    const harness = createHarness();
    const event = parseIdentityEvent({
      ...registeredEvent(),
      eventId: '018bcfe5-6800-7000-8000-000000000004',
      type: 'IdentityLocaleChanged',
      sequence: 2,
      payload: {
        identityId: '018bcfe5-6800-7000-8000-000000000002',
        subjectType: 'CUSTOMER',
        preferredLocale: 'en',
      },
    });

    await expect(harness.service.process(event)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(harness.transaction.customer.create).not.toHaveBeenCalled();
    expect(harness.transaction.inboxEvent.update).not.toHaveBeenCalled();
  });

  it('synchronizes changed contact while keeping it encrypted at rest', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000002';
    const existingContact = encryptContact(
      { email: 'old@example.test', phone: '+237600000001' },
      identityId,
      config.piiEncryptionKey,
      config.piiHashKey,
    );
    const harness = createHarness({
      identityId,
      lastIdentitySequence: 1,
      preferredLocale: 'fr',
      contactCiphertext: existingContact.ciphertext,
      contactIv: existingContact.iv,
      contactAuthTag: existingContact.authTag,
      emailSearchHash: existingContact.emailSearchHash,
    });
    const event = parseIdentityEvent({
      eventId: '018bcfe5-6800-7000-8000-000000000005',
      type: 'IdentityContactChanged',
      version: 1,
      occurredAt: '2026-11-30T00:00:00.000Z',
      producer: 'auth-service',
      aggregateType: 'Identity',
      aggregateId: identityId,
      sequence: 2,
      correlationId: 'contact-change-1',
      payload: {
        identityId,
        subjectType: 'CUSTOMER',
        email: 'new@example.test',
      },
    });

    await expect(harness.service.process(event)).resolves.toBe('processed');

    const updateData =
      harness.transaction.customer.update.mock.calls[0][0].data;
    expect(updateData).not.toHaveProperty('email');
    expect(
      decryptContact(
        {
          ciphertext: requireString(updateData.contactCiphertext),
          iv: requireString(updateData.contactIv),
          authTag: requireString(updateData.contactAuthTag),
        },
        identityId,
        config.piiEncryptionKey,
      ),
    ).toEqual({ email: 'new@example.test', phone: '+237600000001' });
  });

  it('synchronizes preferred language and defers sequence gaps', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000002';
    const harness = createHarness({
      identityId,
      lastIdentitySequence: 1,
    });
    const event = parseIdentityEvent({
      eventId: '018bcfe5-6800-7000-8000-000000000006',
      type: 'IdentityLocaleChanged',
      version: 1,
      occurredAt: '2026-11-30T00:00:00.000Z',
      producer: 'auth-service',
      aggregateType: 'Identity',
      aggregateId: identityId,
      sequence: 2,
      correlationId: 'locale-change-1',
      payload: {
        identityId,
        subjectType: 'CUSTOMER',
        preferredLocale: 'en',
      },
    });

    await expect(harness.service.process(event)).resolves.toBe('processed');
    expect(harness.transaction.customer.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { lastIdentitySequence: 2, preferredLocale: 'en' },
      }),
    );

    const gapHarness = createHarness({
      identityId,
      lastIdentitySequence: 1,
    });
    await expect(
      gapHarness.service.process({ ...event, sequence: 3 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

function requireString(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Expected an encrypted contact field.');
  }
  return value;
}
