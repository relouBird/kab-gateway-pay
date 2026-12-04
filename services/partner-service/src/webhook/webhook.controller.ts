import {
  Body,
  Controller,
  Headers,
  Post,
  Query,
  HttpCode,
  BadRequestException,
} from "@nestjs/common";
import { WebhookService } from "./webhook.service";

@Controller("webhook")
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  @Post()
  @HttpCode(200)
  async receive(
    @Body() body: Record<string, any>,
    @Headers() headers: Record<string, string>,
    @Query("source") source?: string,
  ) {
    if (!body || Object.keys(body).length === 0) {
      throw new BadRequestException("Body JSON requis");
    }

    const dt = await this.webhookService.save({
      source,
      eventType: headers["x-event-type"],
      data: body,
      headers,
    });

    if (!dt) {
      throw new BadRequestException("Failed to save webhook data");
    }
    return {
      id: dt.id,
      source: dt.source,
      eventType: dt.eventType,
      createdAt: dt.createdAt,
    };
  }

  @Post("callback")
  @HttpCode(201)
  async callback(
    @Body() body: Record<string, any>,
    @Headers() headers: Record<string, string>,
    @Query("source") source?: string,
  ) {
    if (!body || Object.keys(body).length === 0) {
      throw new BadRequestException("Body JSON requis");
    }

    const dt = await this.webhookService.save({
      source,
      eventType: headers["x-event-type"],
      data: body,
      headers,
    });

    if (!dt) {
      throw new BadRequestException("Failed to save webhook data");
    }
    return {
      id: dt.id,
      source: dt.source,
      eventType: dt.eventType,
      createdAt: dt.createdAt,
    };
  }
}
