import {
  Controller,
  Get,
  Headers,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import type { RawBodyRequest } from "@nestjs/common";
import type { Request, Response } from "express";
import { Inject } from "@nestjs/common";
import { PARTNER_CONFIG, type PartnerConfig } from "../config/partner.config";
import {
  signEventBody,
  verifyEventSignature,
} from "../security/event-signature";
import { CatalogService } from "./catalog.service";

@Controller("internal/catalog")
export class InternalCatalogController {
  constructor(
    private readonly catalogService: CatalogService,
    @Inject(PARTNER_CONFIG) private readonly config: PartnerConfig,
  ) {}

  @Get("snapshot")
  async getSnapshot(
    @Req() request: RawBodyRequest<Request>,
    @Headers("x-kgpay-timestamp") timestamp: string | undefined,
    @Headers("x-kgpay-signature") signature: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const rawBody = request.rawBody ?? Buffer.alloc(0);
    if (rawBody.length !== 0) {
      throw new UnauthorizedException("Invalid snapshot request signature.");
    }
    verifyEventSignature(
      rawBody,
      timestamp,
      signature,
      this.config.eventHmacSecret,
      this.config.eventSignatureToleranceSeconds,
    );
    const snapshot = await this.catalogService.getActive();
    const body = Buffer.from(JSON.stringify(snapshot), "utf8");
    const responseTimestamp = String(Math.floor(Date.now() / 1000));
    response
      .setHeader("content-type", "application/json; charset=utf-8")
      .setHeader("x-kgpay-timestamp", responseTimestamp)
      .setHeader(
        "x-kgpay-signature",
        signEventBody(body, responseTimestamp, this.config.eventHmacSecret),
      )
      .setHeader("cache-control", "no-store")
      .send(body);
  }
}
