import { loadEnvironment } from "../config/environment";
import { readPartnerConfig } from "../config/partner.config";
import { PrismaService } from "../database/prisma.service";

async function main(): Promise<void> {
  loadEnvironment();
  const config = readPartnerConfig(process.env);
  const prisma = new PrismaService(config);
  await prisma.$connect();
  try {
    const [command, eventId] = process.argv.slice(2);
    if (command === "list") {
      const events = await prisma.domainOutboxEvent.findMany({
        where: { deadAt: { not: null } },
        orderBy: { deadAt: "asc" },
        take: 100,
        select: {
          eventId: true,
          eventName: true,
          catalogVersion: true,
          attempts: true,
          lastErrorCode: true,
          createdAt: true,
          deadAt: true,
        },
      });
      for (const event of events) {
        console.log(JSON.stringify(event));
      }
      return;
    }
    if (command === "replay" && eventId) {
      const result = await prisma.domainOutboxEvent.updateMany({
        where: { eventId, deadAt: { not: null } },
        data: {
          deadAt: null,
          publishedAt: null,
          attempts: 0,
          nextAttemptAt: new Date(),
          lastErrorCode: null,
        },
      });
      if (result.count !== 1) {
        throw new Error("The requested dead event was not found.");
      }
      console.log(`Requeued event ${eventId}.`);
      return;
    }
    throw new Error("Usage: outbox-ops.ts list | replay <eventId>");
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  const errorName = error instanceof Error ? error.name : "UNKNOWN_ERROR";
  console.error(`Outbox operation failed (${errorName}).`);
  process.exitCode = 1;
});
