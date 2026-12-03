import { Global, Module } from "@nestjs/common";
import { AUTH_TOKEN_OPTIONS, type AuthTokenOptions } from "@kgpay/auth-guard";
import {
  PARTNER_CONFIG,
  type PartnerConfig,
  readPartnerConfig,
} from "./partner.config";

@Global()
@Module({
  providers: [
    {
      provide: PARTNER_CONFIG,
      useFactory: (): PartnerConfig => readPartnerConfig(process.env),
    },
    {
      provide: AUTH_TOKEN_OPTIONS,
      inject: [PARTNER_CONFIG],
      useFactory: (config: PartnerConfig): AuthTokenOptions => ({
        issuer: config.authIssuer,
        audience: config.authAudience,
        verificationSecrets: config.jwtVerificationSecrets,
      }),
    },
  ],
  exports: [PARTNER_CONFIG, AUTH_TOKEN_OPTIONS],
})
export class PartnerConfigModule {}
