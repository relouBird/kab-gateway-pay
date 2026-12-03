import {
  Controller,
  Get,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  AccessTokenGuard,
  PermissionGuard,
  RequirePermission,
} from "@kgpay/auth-guard";
import type { AuthenticatedRequest } from "@kgpay/auth-guard";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { PARTNER_MEDIA_MAX_BYTES } from "@kgpay/contracts";
import {
  CatalogMediaService,
  type UploadedPartnerImage,
} from "./catalog-media.service";
import { MediaUploadErrorsInterceptor } from "./media-upload-errors.interceptor";

@ApiTags("catalog-media")
@Controller("catalog/media")
@UseGuards(AccessTokenGuard, PermissionGuard)
export class CatalogMediaController {
  constructor(private readonly mediaService: CatalogMediaService) {}

  @Get()
  @RequirePermission("partner.catalog.read")
  @ApiOperation({ summary: "List reusable catalog images" })
  list() {
    return this.mediaService.list();
  }

  @Post()
  @RequirePermission("partner.method.manage")
  @UseInterceptors(
    MediaUploadErrorsInterceptor,
    FileInterceptor("file", {
      limits: { fileSize: PARTNER_MEDIA_MAX_BYTES, files: 1 },
    }),
  )
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @ApiOperation({ summary: "Upload a reusable catalog image" })
  upload(
    @UploadedFile() file: UploadedPartnerImage | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mediaService.upload(file, request.auth.identityId);
  }
}
