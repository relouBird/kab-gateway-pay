import { Module } from '@nestjs/common';
import { CUSTOMER_CONFIG, readCustomerConfig } from '../config/customer.config';
import { PrismaService } from '../database/prisma.service';
import { IdentityEventsService } from '../customer/identity-events.service';
import { InternalEventsController } from './internal-events.controller';

@Module({
  controllers: [InternalEventsController],
  providers: [
    {
      provide: CUSTOMER_CONFIG,
      useFactory: () => readCustomerConfig(process.env),
    },
    PrismaService,
    IdentityEventsService,
  ],
  exports: [CUSTOMER_CONFIG, PrismaService, IdentityEventsService],
})
export class EventsModule {}
