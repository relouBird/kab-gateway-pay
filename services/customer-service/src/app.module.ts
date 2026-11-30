import { Module } from '@nestjs/common';
import { EventsModule } from './events/events.module';
import { HealthController } from './health/health.controller';
import { CustomerModule } from './customer/customer.module';

@Module({
  imports: [EventsModule, CustomerModule],
  controllers: [HealthController],
})
export class AppModule {}
