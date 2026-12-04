import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module";
import { PartnerConfigModule } from "./config/partner-config.module";
import { CatalogModule } from "./catalog/catalog.module";
import { HealthController } from "./health/health.controller";
import { MediaModule } from "./media/media.module";
import { WebhookModule } from "./webhook/webhook.module";

@Module({
  imports: [
    PartnerConfigModule,
    DatabaseModule,
    CatalogModule,
    MediaModule,
    WebhookModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
