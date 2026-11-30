import { jest as jestApi } from '@jest/globals';
import { IdentityStatus } from '@prisma/generated';
import { AuditService } from '../security/audit.service';
import { InvitationEmailService } from '../email-otp/invitation-email.service';
import { PrismaService } from '../database/prisma.service';
import { PasswordService } from '../security/password.service';
import { TokenService } from '../security/token.service';
import { validAuthConfig } from '../../test/helpers/auth-config';
import { OtpService } from './otp.service';
import { AuthService } from './auth.service';

describe('AuthService identity registration event', () => {
  it('persists the selected preferred locale for a new identity', async () => {
    const identityCreate = jestApi
      .fn<(input: { data: { preferredLocale: string } }) => Promise<unknown>>()
      .mockResolvedValue({});
    const prisma = {
      role: {
        findUnique: jestApi
          .fn<() => Promise<{ id: string } | null>>()
          .mockResolvedValue({ id: 'customer-role' }),
      },
      identity: { create: identityCreate },
    };
    const passwords = {
      validate: jestApi.fn(),
      hash: jestApi.fn<() => Promise<string>>().mockResolvedValue('hash'),
    };
    const otp = {
      issue: jestApi
        .fn<() => Promise<{ challengeId: string }>>()
        .mockResolvedValue({ challengeId: 'challenge' }),
    };
    const audit = { record: jestApi.fn<() => Promise<void>>() };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      otp as unknown as OtpService,
      passwords as unknown as PasswordService,
      {} as TokenService,
      audit as unknown as AuditService,
      {} as InvitationEmailService,
      validAuthConfig(),
    );

    await service.register(
      {
        email: 'customer@example.test',
        phone: '+237600000001',
        password: 'A-test-only-password',
      },
      'en',
      {
        correlationId: 'registration-1',
        ipAddress: '127.0.0.1',
        userAgent: 'test-client',
      },
    );

    expect(identityCreate.mock.calls[0][0].data.preferredLocale).toBe('en');
  });

  it('publishes the persisted CUSTOMER contact and preferred locale', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000002';
    const outboxCreate = jestApi
      .fn<
        (input: {
          data: { eventName: string; payload: Record<string, unknown> };
        }) => Promise<unknown>
      >()
      .mockResolvedValue({});
    const transaction = {
      $queryRaw: jestApi
        .fn<(...args: unknown[]) => Promise<unknown>>()
        .mockResolvedValue([]),
      identity: {
        findUniqueOrThrow: jestApi
          .fn<() => Promise<unknown>>()
          .mockResolvedValueOnce({
            subjectType: 'CUSTOMER',
            status: IdentityStatus.PENDING_VERIFICATION,
            email: 'customer@example.test',
            phone: '+237600000001',
            preferredLocale: 'en',
          })
          .mockResolvedValueOnce({ status: IdentityStatus.ACTIVE }),
        updateMany: jestApi
          .fn<() => Promise<{ count: number }>>()
          .mockResolvedValue({ count: 1 }),
      },
      outboxEvent: { create: outboxCreate },
      accessEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jestApi.fn<
        (
          callback: (tx: typeof transaction) => Promise<unknown>,
        ) => Promise<unknown>
      >(async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
      ),
    };
    const otp = {
      consume: jestApi
        .fn<() => Promise<{ identityId: string }>>()
        .mockResolvedValue({ identityId }),
    };
    const service = new AuthService(
      prisma as unknown as PrismaService,
      otp as unknown as OtpService,
      {} as PasswordService,
      {} as TokenService,
      {} as AuditService,
      {} as InvitationEmailService,
      validAuthConfig(),
    );

    await service.verifyContact(
      { challengeId: 'challenge', code: '123456' },
      {
        correlationId: 'registration-1',
        ipAddress: '127.0.0.1',
        userAgent: 'test-client',
      },
    );

    const registeredEvent = outboxCreate.mock.calls
      .map(([input]) => input)
      .find((input) => input.data.eventName === 'IdentityRegistered');
    expect(registeredEvent?.data.payload).toMatchObject({
      identityId,
      subjectType: 'CUSTOMER',
      email: 'customer@example.test',
      phone: '+237600000001',
      preferredLocale: 'en',
    });
    expect(registeredEvent?.data.payload).not.toHaveProperty('eventId');
  });
});
