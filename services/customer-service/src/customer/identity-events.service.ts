import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { Prisma, type Customer } from '../generated/prisma/client';
import type { IdentityEvent } from '@kgpay/contracts';
import { PrismaService } from '../database/prisma.service';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { createUuidV7 } from '../common/uuid-v7';
import { decryptContact, encryptContact } from '../security/pii-crypto';
import { appendCustomerEvent } from '../events/domain-outbox';

@Injectable()
export class IdentityEventsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  async process(event: IdentityEvent): Promise<'processed' | 'duplicate'> {
    if (event.aggregateId !== event.payload.identityId) {
      throw new ConflictException('Identity event aggregate does not match.');
    }

    const previous = await this.prisma.inboxEvent.findUnique({
      where: { eventId: event.eventId },
      select: { eventId: true },
    });
    if (previous) {
      return 'duplicate';
    }

    try {
      await this.prisma.$transaction(async (transaction) => {
        await transaction.$queryRaw`
          SELECT pg_advisory_xact_lock(hashtext(${event.aggregateId}))::text
        `;
        await transaction.inboxEvent.create({
          data: {
            eventId: event.eventId,
            eventType: event.type,
            producer: event.producer,
            aggregateId: event.aggregateId,
            sequence: event.sequence,
            correlationId: event.correlationId,
          },
        });

        const customer = await transaction.customer.findUnique({
          where: { identityId: event.aggregateId },
        });
        if (!customer) {
          if (
            event.type === 'IdentityDisabled' &&
            event.payload.subjectType === 'STAFF'
          ) {
            await this.markProcessed(transaction, event.eventId);
            return;
          }
          if (event.type !== 'IdentityRegistered' || event.sequence !== 1) {
            throw new ConflictException('Identity event sequence is deferred.');
          }
          await this.createCustomer(transaction, event);
        } else if (event.type === 'IdentityRegistered') {
          if (event.sequence > customer.lastIdentitySequence) {
            throw new ConflictException(
              'Identity registration already exists.',
            );
          }
          await this.markProcessed(transaction, event.eventId);
          return;
        } else {
          if (event.sequence <= customer.lastIdentitySequence) {
            await this.markProcessed(transaction, event.eventId);
            return;
          }
          if (event.sequence !== customer.lastIdentitySequence + 1) {
            throw new ConflictException('Identity event sequence is deferred.');
          }
          await this.applyIdentityChange(transaction, customer, event);
        }

        await this.markProcessed(transaction, event.eventId);
      });
      return 'processed';
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }

      const alreadyReceived = await this.prisma.inboxEvent.findUnique({
        where: { eventId: event.eventId },
        select: { eventId: true },
      });
      if (alreadyReceived) {
        return 'duplicate';
      }

      const customer = await this.prisma.customer.findUnique({
        where: { identityId: event.aggregateId },
        select: { lastIdentitySequence: true },
      });
      if (customer && event.sequence <= customer.lastIdentitySequence) {
        await this.prisma.inboxEvent.create({
          data: {
            eventId: event.eventId,
            eventType: event.type,
            producer: event.producer,
            aggregateId: event.aggregateId,
            sequence: event.sequence,
            correlationId: event.correlationId,
            processedAt: new Date(),
          },
        });
        return 'duplicate';
      }
      throw error;
    }
  }

  private async createCustomer(
    transaction: Prisma.TransactionClient,
    event: Extract<IdentityEvent, { type: 'IdentityRegistered' }>,
  ): Promise<void> {
    const catalog = await transaction.catalogVersion.findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: { version: 'desc' },
      select: { id: true },
    });
    const contact = encryptContact(
      { email: event.payload.email, phone: event.payload.phone },
      event.payload.identityId,
      this.config.piiEncryptionKey,
      this.config.piiHashKey,
    );
    const customer = await transaction.customer.create({
      data: {
        id: createUuidV7(),
        identityId: event.payload.identityId,
        contactCiphertext: contact.ciphertext,
        contactIv: contact.iv,
        contactAuthTag: contact.authTag,
        emailSearchHash: contact.emailSearchHash,
        preferredLocale: event.payload.preferredLocale,
        lastIdentitySequence: event.sequence,
        files: {
          create: {
            id: createUuidV7(),
            status: 'BROUILLON',
            ...(catalog ? { catalogVersionId: catalog.id } : {}),
          },
        },
      },
      include: { files: { select: { id: true } } },
    });
    const file = customer.files[0];
    await transaction.fileEvent.create({
      data: {
        id: createUuidV7(),
        customerFileId: file.id,
        eventType: 'CUSTOMER_FILE_CREATED',
        visibility: 'CUSTOMER',
        metadata: { status: 'BROUILLON' },
      },
    });
    await appendCustomerEvent(transaction, {
      customerId: customer.id,
      eventName: 'CustomerCreated',
      correlationId: event.correlationId,
      payload: { customerId: customer.id, customerFileId: file.id },
    });
  }

  private async applyIdentityChange(
    transaction: Prisma.TransactionClient,
    customer: Customer,
    event: Exclude<IdentityEvent, { type: 'IdentityRegistered' }>,
  ): Promise<void> {
    const data: Prisma.CustomerUpdateInput = {
      lastIdentitySequence: event.sequence,
    };

    if (event.type === 'IdentityDisabled') {
      const currentFile = await transaction.customerFile.findFirst({
        where: { customerId: customer.id, isCurrent: true },
      });
      if (
        currentFile &&
        currentFile.status !== 'CLOTURE' &&
        currentFile.status !== 'REJETE' &&
        currentFile.status !== 'SUSPENDU'
      ) {
        await transaction.customerFile.update({
          where: { id: currentFile.id },
          data: {
            status: 'SUSPENDU',
            suspendedFromStatus: currentFile.status,
            version: { increment: 1 },
          },
        });
        await transaction.fileEvent.create({
          data: {
            id: createUuidV7(),
            customerFileId: currentFile.id,
            eventType: 'CUSTOMER_SUSPENDED',
            visibility: 'CUSTOMER',
            message: 'IDENTITY_DISABLED',
            metadata: { reason: 'IDENTITY_DISABLED' },
          },
        });
        await appendCustomerEvent(transaction, {
          customerId: customer.id,
          eventName: 'CustomerSuspended',
          correlationId: event.correlationId,
          payload: {
            customerId: customer.id,
            customerFileId: currentFile.id,
            reason: 'IDENTITY_DISABLED',
          },
        });
      }
    } else if (event.type === 'IdentityLocaleChanged') {
      data.preferredLocale = event.payload.preferredLocale;
    } else {
      const current = this.decryptCustomerContact(customer);
      const contact = {
        email: event.payload.email ?? current.email,
        phone: event.payload.phone ?? current.phone,
      };
      const encrypted = encryptContact(
        contact,
        event.payload.identityId,
        this.config.piiEncryptionKey,
        this.config.piiHashKey,
      );
      data.contactCiphertext = encrypted.ciphertext;
      data.contactIv = encrypted.iv;
      data.contactAuthTag = encrypted.authTag;
      data.emailSearchHash = encrypted.emailSearchHash;
    }

    await transaction.customer.update({
      where: { identityId: event.payload.identityId },
      data,
    });
  }

  private decryptCustomerContact(customer: Customer): {
    email: string;
    phone: string;
  } {
    return decryptContact(
      {
        ciphertext: customer.contactCiphertext,
        iv: customer.contactIv,
        authTag: customer.contactAuthTag,
      },
      customer.identityId,
      this.config.piiEncryptionKey,
    );
  }

  private async markProcessed(
    transaction: Prisma.TransactionClient,
    eventId: string,
  ): Promise<void> {
    await transaction.inboxEvent.update({
      where: { eventId },
      data: { processedAt: new Date() },
    });
  }
}

function isUniqueViolation(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
