import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { PrismaService } from "../database/prisma.service";
import { WebhookService } from "./webhook.service";

type CreateArgs = {
  data: {
    source?: string;
    eventType?: string;
    data: unknown;
    headers: unknown;
  };
};

const createEvent = jest.fn<(args: CreateArgs) => Promise<unknown>>();

const prisma = {
  webhookEvent: { create: createEvent },
} as unknown as PrismaService;

describe("WebhookService", () => {
  let service: WebhookService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new WebhookService(prisma);
  });

  it("saves the event with its source, type, payload and headers", async () => {
    const stored = { id: "event-1", status: "received" };
    createEvent.mockResolvedValue(stored);

    const input = {
      source: "partner-a",
      eventType: "payment.created",
      data: { id: "pay_1", amount: 1000, currency: "XAF" },
      headers: { "x-event-type": "payment.created" },
    };

    await expect(service.save(input)).resolves.toBe(stored);
    expect(createEvent).toHaveBeenCalledTimes(1);
    expect(createEvent).toHaveBeenCalledWith({
      data: expect.objectContaining({
        source: "partner-a",
        eventType: "payment.created",
        data: { id: "pay_1", amount: 1000, currency: "XAF" },
        headers: { "x-event-type": "payment.created" },
      }),
    });
  });

  it("accepts an event without source or event type", async () => {
    createEvent.mockResolvedValue({ id: "event-2" });

    await service.save({ data: { hello: "world" }, headers: {} });

    const args = createEvent.mock.calls[0][0];
    expect(args.data.source).toBeUndefined();
    expect(args.data.eventType).toBeUndefined();
    expect(args.data.data).toEqual({ hello: "world" });
  });

  it("keeps nested JSON payloads untouched", async () => {
    createEvent.mockResolvedValue({ id: "event-3" });
    const payload = {
      items: [
        { sku: "A", qty: 2 },
        { sku: "B", qty: 1 },
      ],
      meta: { retry: 0, tags: ["x", "y"] },
    };

    await service.save({ data: payload, headers: {} });

    expect(createEvent.mock.calls[0][0].data.data).toEqual(payload);
  });

  it("propagates database errors so the sender can retry", async () => {
    createEvent.mockRejectedValue(new Error("db down"));

    await expect(service.save({ data: { a: 1 }, headers: {} })).rejects.toThrow(
      "db down",
    );
  });
});
