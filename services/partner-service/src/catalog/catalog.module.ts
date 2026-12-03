import { Module } from "@nestjs/common";
import { AccessTokenGuard, PermissionGuard } from "@kgpay/auth-guard";
import { EventsModule } from "../events/events.module";
import { CatalogController } from "./catalog.controller";
import { InternalCatalogController } from "./internal-catalog.controller";
import { CatalogService } from "./catalog.service";

@Module({
  imports: [EventsModule],
  controllers: [CatalogController, InternalCatalogController],
  providers: [AccessTokenGuard, PermissionGuard, CatalogService],
  exports: [CatalogService],
})
export class CatalogModule {}
