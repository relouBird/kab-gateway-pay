import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module";
import { PartnerConfigModule } from "./config/partner-config.module";
import { CatalogModule } from "./catalog/catalog.module";
import { HealthController } from "./health/health.controller";
import { MediaModule } from "./media/media.module";

@Module({
  imports: [PartnerConfigModule, DatabaseModule, CatalogModule, MediaModule],
  controllers: [HealthController],
})
export class AppModule {}
