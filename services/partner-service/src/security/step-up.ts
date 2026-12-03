import { UnauthorizedException } from "@nestjs/common";
import type { AuthContext } from "@kgpay/auth-guard";
import { verifySignedToken } from "@kgpay/auth-guard";
import type { Prisma } from "../generated/prisma/client";
import type { PartnerConfig } from "../config/partner.config";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function consumeStepUp(
  transaction: Prisma.TransactionClient,
  token: string | undefined,
  auth: AuthContext,
  config: PartnerConfig,
  action: string,
): Promise<void> {
  if (!token) {
    throw new UnauthorizedException("A valid step-up proof is required.");
  }
  const claims = verifySignedToken(token, {
    issuer: config.authIssuer,
    audience: config.authAudience,
    verificationSecrets: config.jwtVerificationSecrets,
  });
  if (
    claims.sub !== auth.identityId ||
    claims.sid !== auth.sessionId ||
    claims.act !== action ||
    claims.typ !== "stepup" ||
    typeof claims.jti !== "string" ||
    !UUID_PATTERN.test(claims.jti)
  ) {
    throw new UnauthorizedException("A valid step-up proof is required.");
  }
  try {
    await transaction.stepUpUse.create({
      data: {
        jti: claims.jti,
        identityId: auth.identityId,
        action,
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new UnauthorizedException("The step-up proof was already used.");
    }
    throw error;
  }
}
