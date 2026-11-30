import { UnauthorizedException } from '@nestjs/common';
import { jest as jestApi } from '@jest/globals';
import type { IdentityEvent } from '@kgpay/contracts';
import { signEventBody } from '../security/event-signature';
import { InternalEventsController } from './internal-events.controller';

describe('InternalEventsController', () => {
  const secret = Buffer.alloc(32, 4);
  const config = {
    eventHmacSecret: secret,
    eventSignatureToleranceSeconds: 300,
  } as never;
  const identityEvents = {
    process: jestApi
      .fn<(event: IdentityEvent) => Promise<'processed' | 'duplicate'>>()
      .mockResolvedValue('processed'),
  };

  beforeEach(() => {
    identityEvents.process.mockClear();
  });

  it('authenticates raw bytes before processing an event', async () => {
    const body = Buffer.from(
      JSON.stringify({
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
      }),
    );
    const timestamp = String(Math.floor(Date.now() / 1000));
    const controller = new InternalEventsController(
      identityEvents as never,
      config,
    );

    await expect(
      controller.receive(
        { rawBody: body } as never,
        timestamp,
        signEventBody(body, timestamp, secret),
      ),
    ).resolves.toEqual({ status: 'processed' });
    expect(identityEvents.process).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid signature without processing its body', async () => {
    const body = Buffer.from('{}');
    const timestamp = String(Math.floor(Date.now() / 1000));
    const controller = new InternalEventsController(
      identityEvents as never,
      config,
    );

    await expect(
      controller.receive(
        { rawBody: body } as never,
        timestamp,
        'sha256=ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(identityEvents.process).not.toHaveBeenCalled();
  });

  it('rejects malformed or unsupported event payloads', async () => {
    const body = Buffer.from('{"type":"IdentityRegistered"}');
    const timestamp = String(Math.floor(Date.now() / 1000));
    const controller = new InternalEventsController(
      identityEvents as never,
      config,
    );

    await expect(
      controller.receive(
        { rawBody: body } as never,
        timestamp,
        signEventBody(body, timestamp, secret),
      ),
    ).rejects.toThrow('Invalid identity event payload.');
    expect(identityEvents.process).not.toHaveBeenCalled();
  });
});
