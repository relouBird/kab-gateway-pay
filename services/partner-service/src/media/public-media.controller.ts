import { Controller, Get, Param, ParseUUIDPipe, Res } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { CatalogMediaService } from "./catalog-media.service";

@ApiTags("media")
@Controller("media")
export class PublicMediaController {
  constructor(private readonly mediaService: CatalogMediaService) {}

  @Get(":id")
  @ApiOperation({ summary: "Serve a public immutable catalog image" })
  async get(
    @Param("id", ParseUUIDPipe) id: string,
    @Res() response: Response,
  ): Promise<void> {
    const asset = await this.mediaService.getPublicAsset(id);
    response
      .setHeader("Cache-Control", "public, max-age=31536000, immutable")
      .setHeader("Content-Type", asset.mimeType)
      .setHeader("Content-Length", asset.content.byteLength)
      .setHeader("ETag", `"${asset.sha256}"`)
      .send(asset.content);
  }
}
