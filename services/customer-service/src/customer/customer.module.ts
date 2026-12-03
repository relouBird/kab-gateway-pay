import { Module } from '@nestjs/common';
import { MailerModule } from '@kgpay/runtime';
import {
  AccessTokenGuard,
  AUTH_TOKEN_OPTIONS,
  PermissionGuard,
} from '@kgpay/auth-guard';
import type { AuthTokenOptions } from '@kgpay/auth-guard';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { EventsModule } from '../events/events.module';
import { CustomerCatalogController } from './customer-catalog.controller';
import { CustomerController } from './customer.controller';
import { CustomerCatalogService } from './customer-catalog.service';
import { CustomerActivationController } from './customer-activation.controller';
import { CustomerActivationService } from './customer-activation.service';
import { InternalPartnerCatalogController } from './internal-partner-catalog.controller';
import { PartnerCatalogProjectionService } from './partner-catalog-projection.service';
import { CustomerLifecycleService } from './customer-lifecycle.service';
import { DOCUMENT_STORE, LocalDocumentStore } from './document-store';
import {
  CLOSURE_ELIGIBILITY,
  NoFinancialObligationsEligibility,
} from './closure-eligibility';
import {
  CUSTOMER_NOTIFIER,
  SmtpCustomerNotifier,
} from '../notifications/notifier';
import { NotificationDispatcherService } from '../notifications/notification-dispatcher.service';

@Module({
  imports: [EventsModule, MailerModule],
  controllers: [
    CustomerController,
    CustomerCatalogController,
    CustomerActivationController,
    InternalPartnerCatalogController,
  ],
  providers: [
    AccessTokenGuard,
    PermissionGuard,
    {
      provide: AUTH_TOKEN_OPTIONS,
      inject: [CUSTOMER_CONFIG],
      useFactory: (config: CustomerConfig): AuthTokenOptions => ({
        issuer: config.authIssuer,
        audience: config.authAudience,
        verificationSecrets: config.jwtVerificationSecrets,
      }),
    },
    CustomerLifecycleService,
    CustomerCatalogService,
    CustomerActivationService,
    PartnerCatalogProjectionService,
    SmtpCustomerNotifier,
    { provide: CUSTOMER_NOTIFIER, useExisting: SmtpCustomerNotifier },
    NotificationDispatcherService,
    LocalDocumentStore,
    { provide: DOCUMENT_STORE, useExisting: LocalDocumentStore },
    NoFinancialObligationsEligibility,
    {
      provide: CLOSURE_ELIGIBILITY,
      useExisting: NoFinancialObligationsEligibility,
    },
  ],
})
export class CustomerModule {}
