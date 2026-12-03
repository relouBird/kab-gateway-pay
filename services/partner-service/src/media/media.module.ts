import { Module } from "@nestjs/common";
import { AccessTokenGuard, PermissionGuard } from "@kgpay/auth-guard";
import { CatalogMediaController } from "./catalog-media.controller";
import { CatalogMediaService } from "./catalog-media.service";
import { PartnerMediaStore } from "./partner-media-store.service";
import { PublicMediaController } from "./public-media.controller";
import { MediaUploadErrorsInterceptor } from "./media-upload-errors.interceptor";

@Module({
  controllers: [CatalogMediaController, PublicMediaController],
  providers: [
    AccessTokenGuard,
    PermissionGuard,
    CatalogMediaService,
    PartnerMediaStore,
    MediaUploadErrorsInterceptor,
  ],
  exports: [CatalogMediaService],
})
export class MediaModule {}
