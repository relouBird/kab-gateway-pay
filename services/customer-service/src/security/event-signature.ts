import { createHmac, timingSafeEqual } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';

export function verifyEventSignature(
  rawBody: Buffer | undefined,
  timestampHeader: string | undefined,
  signatureHeader: string | undefined,
  secret: Buffer,
  toleranceSeconds: number,
  nowMilliseconds = Date.now(),
): void {
  if (
    !rawBody ||
    !timestampHeader ||
    !/^\d{1,12}$/.test(timestampHeader) ||
    !signatureHeader ||
    !/^sha256=[a-f0-9]{64}$/.test(signatureHeader)
  ) {
    throw new UnauthorizedException('Invalid service event signature.');
  }

  const timestamp = Number(timestampHeader);
  const nowSeconds = Math.floor(nowMilliseconds / 1000);
  if (
    !Number.isSafeInteger(timestamp) ||
    Math.abs(nowSeconds - timestamp) > toleranceSeconds
  ) {
    throw new UnauthorizedException('Invalid service event signature.');
  }

  const expected = createHmac('sha256', secret)
    .update(timestampHeader)
    .update('.')
    .update(rawBody)
    .digest();
  const supplied = Buffer.from(signatureHeader.slice('sha256='.length), 'hex');
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    throw new UnauthorizedException('Invalid service event signature.');
  }
}

export function signEventBody(
  rawBody: Buffer,
  timestampHeader: string,
  secret: Buffer,
): string {
  const signature = createHmac('sha256', secret)
    .update(timestampHeader)
    .update('.')
    .update(rawBody)
    .digest('hex');
  return `sha256=${signature}`;
}
