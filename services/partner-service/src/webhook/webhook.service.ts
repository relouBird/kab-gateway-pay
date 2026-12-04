// webhooks.service.ts
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";

@Injectable()
export class WebhookService {
  constructor(private prisma: PrismaService) {}

  save(input: {
    source?: string;
    eventType?: string;
    data: any;
    headers: any;
  }) {
    return this.prisma.webhookEvent.create({ data: input });
  }
}
