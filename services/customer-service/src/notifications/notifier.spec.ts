import { jest as jestApi } from '@jest/globals';
import type { MailerService } from '@kgpay/runtime';
import { PrismaService } from '../database/prisma.service';
import { encryptContact } from '../security/pii-crypto';
import type { CustomerConfig } from '../config/customer.config';
import { NotificationDispatcherService } from './notification-dispatcher.service';
import {
  createCustomerNotificationTemplate,
  SmtpCustomerNotifier,
  type Notifier,
} from './notifier';

const config = {
  nodeEnv: 'test',
  logLevel: 'error',
  databaseUrl: 'postgresql://localhost/kgpay_customer',
  port: 3001,
  eventHmacSecret: Buffer.alloc(32, 1),
  jwtVerificationSecrets: ['A'.repeat(64)],
  authIssuer: 'https://auth.example.test',
  authAudience: 'kgpay-services',
  maxReapplications: 3,
  documentStorageDirectory: 'C:\\kgpay-private\\customer-documents',
  syntheticDocumentUploadsEnabled: false,
  piiEncryptionKey: Buffer.alloc(32, 2),
  piiHashKey: Buffer.alloc(32, 3),
  eventSignatureToleranceSeconds: 300,
} as CustomerConfig;

describe('customer status notifications', () => {
  it('sends through the shared SMTP mailer', async () => {
    const sendMail = jestApi
      .fn<MailerService['sendMail']>()
      .mockResolvedValue(undefined);
    const notifier = new SmtpCustomerNotifier({
      from: 'no-reply@kgpay.local',
      sendMail,
    });

    await notifier.send({
      to: 'customer@example.test',
      locale: 'en',
      eventName: 'CustomerFileValidated',
    });

    expect(sendMail).toHaveBeenCalledWith({
      from: '"KG Pay, Support" <no-reply@kgpay.local>',
      to: 'customer@example.test',
      subject: 'Your KG Pay file has been approved',
      text: 'Your customer file has been approved. Sign in to KG Pay to review its status.',
    });
  });

  it('renders the state notification in the selected language without case data', () => {
    expect(
      createCustomerNotificationTemplate(
        'CustomerFileComplementRequested',
        'fr',
      ),
    ).toEqual({
      subject: 'Une action est requise pour votre dossier KG Pay',
      text: expect.stringContaining('Un complément est demandé'),
    });
    expect(
      createCustomerNotificationTemplate('CustomerFileRejected', 'en').text,
    ).not.toContain('reasonCode');
  });

  it('sends with the encrypted customer contact and records successful delivery', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000002';
    const contact = encryptContact(
      { email: 'customer@example.test', phone: '+237600000001' },
      identityId,
      config.piiEncryptionKey,
      config.piiHashKey,
    );
    const findMany = jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([
      {
        id: '018bcfe5-6800-7000-8000-000000000003',
        eventId: '018bcfe5-6800-7000-8000-000000000004',
        eventName: 'CustomerFileValidated',
        attempts: 0,
        customer: {
          identityId,
          contactCiphertext: contact.ciphertext,
          contactIv: contact.iv,
          contactAuthTag: contact.authTag,
          preferredLocale: 'fr',
        },
      },
    ]);
    const updateMany = jestApi
      .fn<
        (input: {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        }) => Promise<{ count: number }>
      >()
      .mockResolvedValue({ count: 1 });
    const prisma = {
      notificationDelivery: { findMany, updateMany },
    };
    const send = jestApi
      .fn<(input: Parameters<Notifier['send']>[0]) => Promise<void>>()
      .mockResolvedValue(undefined);
    const dispatcher = new NotificationDispatcherService(
      prisma as unknown as PrismaService,
      config,
      { send },
    );

    await dispatcher.dispatchPending();

    expect(send).toHaveBeenCalledWith({
      to: 'customer@example.test',
      locale: 'fr',
      eventName: 'CustomerFileValidated',
    });
    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updateMany.mock.calls[1][0].data).toMatchObject({
      sentAt: expect.any(Date),
      leaseUntil: null,
    });
  });

  it('marks a notification dead after its tenth failed delivery attempt', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000012';
    const contact = encryptContact(
      { email: 'customer@example.test', phone: '+237600000001' },
      identityId,
      config.piiEncryptionKey,
      config.piiHashKey,
    );
    const findMany = jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([
      {
        id: '018bcfe5-6800-7000-8000-000000000013',
        eventId: '018bcfe5-6800-7000-8000-000000000014',
        eventName: 'CustomerFileRejected',
        attempts: 9,
        customer: {
          identityId,
          contactCiphertext: contact.ciphertext,
          contactIv: contact.iv,
          contactAuthTag: contact.authTag,
          preferredLocale: 'en',
        },
      },
    ]);
    const updateMany = jestApi
      .fn<
        (input: {
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        }) => Promise<{ count: number }>
      >()
      .mockResolvedValue({ count: 1 });
    const send = jestApi
      .fn<(input: Parameters<Notifier['send']>[0]) => Promise<void>>()
      .mockRejectedValue(new Error('SMTP unavailable'));
    const dispatcher = new NotificationDispatcherService(
      {
        notificationDelivery: { findMany, updateMany },
      } as unknown as PrismaService,
      config,
      { send },
    );

    await dispatcher.dispatchPending();

    expect(updateMany.mock.calls[1][0].data).toMatchObject({
      attempts: 10,
      lastError: 'SMTP_DELIVERY_FAILED',
      leaseUntil: null,
      deadAt: expect.any(Date),
    });
  });
});
