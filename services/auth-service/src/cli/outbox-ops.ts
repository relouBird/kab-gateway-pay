import { PrismaService } from '../database/prisma.service';
import { loadEnvironment } from '../config/environment';
import {
  listDeadOutboxEvents,
  replayDeadOutboxEvent,
} from '../database/outbox-log-publisher.service';

async function main(): Promise<void> {
  loadEnvironment();
  const [action, eventId] = process.argv.slice(2);
  const prisma = new PrismaService();
  await prisma.$connect();
  try {
    if (action === 'list') {
      const events = await listDeadOutboxEvents(prisma);
      for (const event of events) {
        console.log(
          `${event.id}\t${event.eventName}\t${event.attempts}\t${event.deadAt?.toISOString() ?? ''}`,
        );
      }
      if (!events.length) {
        console.log('No dead identity events.');
      }
      return;
    }

    if (action === 'replay') {
      if (
        !eventId ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          eventId,
        )
      ) {
        throw new Error('Provide a valid event UUID to replay.');
      }
      if (!(await replayDeadOutboxEvent(prisma, eventId))) {
        throw new Error('The event is not in DEAD state or does not exist.');
      }
      console.log(`Queued ${eventId} for delivery with the same eventId.`);
      return;
    }

    throw new Error(
      'Use "list" or "replay <eventId>" for the auth-service outbox.',
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Operation failed.');
  process.exitCode = 1;
});
