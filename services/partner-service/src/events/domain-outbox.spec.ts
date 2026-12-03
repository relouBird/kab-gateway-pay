import { jest } from "@jest/globals";
import type { Prisma } from "../generated/prisma/client";
import { appendPartnerEvent } from "./domain-outbox";

describe("partner transactional outbox", () => {
  it("persists events after reserving a sequence and excludes contacts", async () => {
    const calls: string[] = [];
    const update = jest.fn(async () => {
      calls.push("sequence");
      return { eventSequence: 4 };
    });
    const create = jest.fn(async (_args: { data: { payload: unknown } }) => {
      calls.push("event");
      return {};
    });
    const transaction = {
      catalogState: { update },
      domainOutboxEvent: { create },
    } as unknown as Prisma.TransactionClient;

    await appendPartnerEvent(transaction, {
      catalogVersionId: "01900000-0000-7000-8000-000000000001",
      catalogVersion: 4,
      eventName: "MethodSuspended",
      correlationId: "01900000-0000-7000-8000-000000000002",
      partnerCode: "TEST_PARTNER_001",
      methodCode: "TEST_METHOD_001",
    });

    expect(calls).toEqual(["sequence", "event"]);
    const createCall = create.mock.calls[0];
    if (!createCall) throw new Error("Outbox event was not persisted.");
    const payload = createCall[0].data.payload as Record<string, unknown>;
    expect(payload).toMatchObject({
      type: "MethodSuspended",
      sequence: 4,
    });
    expect(payload.payload).toMatchObject({ catalogVersion: 4 });
    expect(JSON.stringify(payload)).not.toMatch(/contact|email|phone|secret/i);
  });
});
