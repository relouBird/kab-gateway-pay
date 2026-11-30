import { createHmac } from 'node:crypto';
import { EVENT_CONSUMERS, parseIdentityEvent } from '@kgpay/contracts';
import type { AuthConfig } from '../config/auth.config';
import type { EventPublisher } from './event-publisher';

export class HttpSignedEventPublisher implements EventPublisher {
  constructor(private readonly config: AuthConfig) {}

  async publish(
    event: Parameters<EventPublisher['publish']>[0],
  ): Promise<void> {
    const url = this.config.customerServiceEventsUrl;
    const secret = this.config.customerServiceEventHmacSecret;
    const consumers =
      EVENT_CONSUMERS[event.eventName as keyof typeof EVENT_CONSUMERS];
    if (!url || !secret || !consumers?.includes('customer-service')) {
      throw new Error('Identity event transport is not configured.');
    }
    if (
      event.aggregateType !== 'Identity' ||
      !event.aggregateId ||
      !event.sequence ||
      !event.correlationId
    ) {
      throw new Error('Identity event envelope metadata is incomplete.');
    }
    const envelope = {
      eventId: event.outboxId,
      type: event.eventName,
      version: event.schemaVersion,
      occurredAt: event.occurredAt.toISOString(),
      producer: 'auth-service',
      aggregateType: 'Identity',
      aggregateId: event.aggregateId,
      sequence: event.sequence,
      correlationId: event.correlationId,
      payload: event.payload,
    };
    parseIdentityEvent(envelope);
    const body = JSON.stringify(envelope);
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createHmac('sha256', secret)
      .update(`${timestamp}.${body}`, 'utf8')
      .digest('hex');
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-kgpay-timestamp': timestamp,
        'x-kgpay-signature': `sha256=${signature}`,
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error('Customer-service rejected the identity event.');
    }
    await response.body?.cancel();
  }
}
