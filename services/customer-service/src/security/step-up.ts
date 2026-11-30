import { UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import type { AuthContext } from '@kgpay/auth-guard';
import { verifySignedToken } from '@kgpay/auth-guard';
import type { CustomerConfig } from '../config/customer.config';

export const CUSTOMER_DECISION_ACTION = 'customer-decision';

export async function consumeCustomerStepUp(
  transaction: Prisma.TransactionClient,
  token: string | undefined,
  auth: AuthContext,
  config: CustomerConfig,
): Promise<void> {
  if (!token) {
    throw new UnauthorizedException('A valid step-up proof is required.');
  }
  const claims = verifySignedToken(token, {
    issuer: config.authIssuer,
    audience: config.authAudience,
    verificationSecrets: config.jwtVerificationSecrets,
  });
  if (
    claims.sub !== auth.identityId ||
    claims.sid !== auth.sessionId ||
    claims.act !== CUSTOMER_DECISION_ACTION ||
    claims.typ !== 'stepup' ||
    typeof claims.jti !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      claims.jti,
    )
  ) {
    throw new UnauthorizedException('A valid step-up proof is required.');
  }
  try {
    await transaction.stepUpUse.create({
      data: {
        jti: claims.jti,
        identityId: auth.identityId,
        action: CUSTOMER_DECISION_ACTION,
      },
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new UnauthorizedException('The step-up proof was already used.');
    }
    throw error;
  }
}
