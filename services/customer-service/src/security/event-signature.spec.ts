import { UnauthorizedException } from '@nestjs/common';
import { signEventBody, verifyEventSignature } from './event-signature';

const secret = Buffer.alloc(32, 5);
const body = Buffer.from('{"type":"IdentityRegistered"}');
const now = 1_800_000_000_000;

describe('signed event verification', () => {
  it('accepts a body signed with a recent timestamp', () => {
    const timestamp = String(Math.floor(now / 1000));

    expect(() =>
      verifyEventSignature(
        body,
        timestamp,
        signEventBody(body, timestamp, secret),
        secret,
        300,
        now,
      ),
    ).not.toThrow();
  });

  it.each([
    { timestamp: undefined, label: 'missing timestamp' },
    { timestamp: 'not-a-timestamp', label: 'malformed timestamp' },
    {
      timestamp: String(Math.floor(now / 1000) - 301),
      label: 'stale timestamp',
    },
  ])('rejects a $label', ({ timestamp }) => {
    expect(() =>
      verifyEventSignature(
        body,
        timestamp,
        signEventBody(body, String(Math.floor(now / 1000)), secret),
        secret,
        300,
        now,
      ),
    ).toThrow(UnauthorizedException);
  });

  it('rejects altered body bytes and malformed signatures', () => {
    const timestamp = String(Math.floor(now / 1000));
    const signature = signEventBody(body, timestamp, secret);

    expect(() =>
      verifyEventSignature(
        Buffer.from(`${body.toString()} `),
        timestamp,
        signature,
        secret,
        300,
        now,
      ),
    ).toThrow(UnauthorizedException);
    expect(() =>
      verifyEventSignature(body, timestamp, 'invalid', secret, 300, now),
    ).toThrow(UnauthorizedException);
  });
});
