import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import type { AuthContext } from '@kgpay/auth-guard';
import { Prisma, type CustomerFile } from '../generated/prisma/client';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { PrismaService } from '../database/prisma.service';
import { decryptContact, hashContactEmail } from '../security/pii-crypto';
import { decryptProfile, encryptProfile } from '../security/profile-crypto';
import { consumeCustomerStepUp } from '../security/step-up';
import { appendCustomerEvent } from '../events/domain-outbox';
import { createUuidV7 } from '../common/uuid-v7';
import { parseCatalog, validateProfile } from './catalog-validation';
import type { CustomerActivationProgress } from '@kgpay/contracts';
import { createCustomerActivationProgress } from './customer-activation-progress';

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MAX_DOCUMENTS_PER_FILE = 10;
const MAX_UPLOADS_PER_IDENTITY_PER_HOUR = 20;

export interface UploadedDocumentFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
}
import {
  CLOSURE_ELIGIBILITY,
  type ClosureEligibility,
} from './closure-eligibility';
import { DOCUMENT_STORE, type DocumentStore } from './document-store';

type CustomerFileWithCustomer = Prisma.CustomerFileGetPayload<{
  include: { customer: true; catalogVersion: true };
}>;

@Injectable()
export class CustomerLifecycleService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
    @Inject(CLOSURE_ELIGIBILITY)
    private readonly closureEligibility: ClosureEligibility,
    @Inject(DOCUMENT_STORE)
    private readonly documentStore: DocumentStore,
  ) {}

  async getMe(identityId: string): Promise<Record<string, unknown>> {
    const customer = await this.prisma.customer.findUnique({
      where: { identityId },
      include: { files: { where: { isCurrent: true }, take: 1 } },
    });
    if (!customer) {
      return { status: 'EN_PREPARATION' };
    }
    const file = customer.files[0];
    if (!file) {
      throw new ConflictException('Customer file is being prepared.');
    }
    const activationProgress = await this.getActivationProgressForCustomer(
      customer.id,
      file.status,
    );
    return {
      customerId: customer.id,
      contact: decryptContact(
        {
          ciphertext: customer.contactCiphertext,
          iv: customer.contactIv,
          authTag: customer.contactAuthTag,
        },
        customer.identityId,
        this.config.piiEncryptionKey,
      ),
      preferredLocale: customer.preferredLocale,
      globalStatus: activationProgress.globalStatus,
      activationProgress,
      file: publicFile(file),
    };
  }

  async getMyFile(identityId: string): Promise<Record<string, unknown>> {
    const { customer, file } = await this.getOwnedCurrentFile(identityId);
    const documents = await this.listDocuments(file.id, false);
    return {
      ...publicFile(file),
      profile: this.decryptFileProfile(file),
      missingItems: await this.findMissingItems(file),
      documents,
      catalog: file.catalogVersion
        ? {
            version: file.catalogVersion.version,
            formFields: file.catalogVersion.formFields,
            documentRequirements: file.catalogVersion.documentRequirements,
            rejectionReasons: file.catalogVersion.rejectionReasons,
          }
        : null,
      customer: {
        contact: decryptContact(
          {
            ciphertext: customer.contactCiphertext,
            iv: customer.contactIv,
            authTag: customer.contactAuthTag,
          },
          customer.identityId,
          this.config.piiEncryptionKey,
        ),
        preferredLocale: customer.preferredLocale,
      },
    };
  }

  async ensureMyFile(identityId: string): Promise<Record<string, unknown>> {
    const result = await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${identityId}))::text
      `;

      const customer = await transaction.customer.findUnique({
        where: { identityId },
        select: {
          id: true,
          files: {
            where: { isCurrent: true },
            take: 1,
            select: { id: true },
          },
        },
      });
      if (!customer) {
        return 'EN_PREPARATION' as const;
      }
      if (customer.files.length > 0) {
        return 'READY' as const;
      }

      const previousFile = await transaction.customerFile.findFirst({
        where: { customerId: customer.id },
        select: { id: true },
      });
      if (previousFile) {
        return 'REPAIR_REQUIRED' as const;
      }

      const catalog = await transaction.catalogVersion.findFirst({
        where: { status: 'PUBLISHED' },
        orderBy: { version: 'desc' },
        select: { id: true },
      });
      const fileId = createUuidV7();
      await transaction.customerFile.create({
        data: {
          id: fileId,
          customerId: customer.id,
          status: 'BROUILLON',
          ...(catalog ? { catalogVersionId: catalog.id } : {}),
          isCurrent: true,
        },
      });
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: fileId,
          actorId: identityId,
          eventType: 'CUSTOMER_FILE_CREATED',
          visibility: 'CUSTOMER',
          metadata: { status: 'BROUILLON', source: 'SELF_SERVICE_RECOVERY' },
        },
      });
      return 'CREATED' as const;
    });

    if (result === 'EN_PREPARATION' || result === 'REPAIR_REQUIRED') {
      return { status: result };
    }

    return this.getMyFile(identityId);
  }

  async updateProfile(
    identityId: string,
    input: unknown,
  ): Promise<{ profileVersion: number }> {
    assertProfileInput(input);
    const { customer, file } = await this.getOwnedCurrentFile(identityId);
    if (!['BROUILLON', 'INCOMPLET'].includes(file.status)) {
      throw new ConflictException('This customer file is not editable.');
    }
    const catalog = await this.getFileCatalog(file);
    const { fields } = parseCatalog(
      catalog.formFields,
      catalog.documentRequirements,
      catalog.rejectionReasons,
    );
    const existing = this.decryptFileProfile(file);
    const merged = { ...existing, ...input.values };
    try {
      validateProfile(merged, fields);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid customer profile.',
      );
    }

    if (file.status === 'INCOMPLET') {
      const request = await this.prisma.complementRequest.findFirst({
        where: { customerFileId: file.id, fulfilledAt: null },
        orderBy: { createdAt: 'desc' },
      });
      const requested = request
        ? readStringArray(request.requestedItems)
        : await this.findMissingItems(file);
      if (Object.keys(input.values).some((code) => !requested.includes(code))) {
        throw new ConflictException(
          'Only missing or requested profile fields may be changed.',
        );
      }
    }

    const encrypted = encryptProfile(
      merged,
      customer.id,
      file.id,
      this.config.piiEncryptionKey,
    );
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.customerFile.updateMany({
        where: {
          id: file.id,
          profileVersion: input.expectedVersion,
          version: file.version,
          status: file.status,
        },
        data: {
          profileCiphertext: encrypted.ciphertext,
          profileIv: encrypted.iv,
          profileAuthTag: encrypted.authTag,
          profileVersion: { increment: 1 },
          version: { increment: 1 },
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          'The customer file changed; reload before saving again.',
        );
      }
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: identityId,
          eventType: 'PROFILE_UPDATED',
          visibility: 'CUSTOMER',
          metadata: { changedFields: Object.keys(input.values) },
        },
      });
      return { profileVersion: input.expectedVersion + 1 };
    });
  }

  async submit(
    identityId: string,
    correlationId: string,
  ): Promise<{ status: string; missingItems: string[] }> {
    const { file } = await this.getOwnedCurrentFile(identityId);
    if (!['BROUILLON', 'INCOMPLET'].includes(file.status)) {
      throw new ConflictException('This customer file cannot be submitted.');
    }
    let missingItems: string[];
    try {
      missingItems = await this.findMissingItems(file);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Customer file is invalid.',
      );
    }
    if (file.status === 'INCOMPLET') {
      missingItems = [
        ...new Set([
          ...missingItems,
          ...(await this.findUnfulfilledComplementItems(file)),
        ]),
      ];
    }
    const status = missingItems.length ? 'INCOMPLET' : 'A_VERIFIER';
    await this.prisma.$transaction(async (transaction) => {
      const changed = await transaction.customerFile.updateMany({
        where: {
          id: file.id,
          status: file.status,
          version: file.version,
        },
        data: {
          status,
          submittedAt: new Date(),
          version: { increment: 1 },
        },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'The customer file changed; reload before submitting again.',
        );
      }
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: identityId,
          eventType: 'CUSTOMER_FILE_SUBMITTED',
          visibility: 'CUSTOMER',
          metadata: { status, missingItems },
        },
      });
      await appendCustomerEvent(transaction, {
        customerId: file.customerId,
        eventName: 'CustomerFileSubmitted',
        correlationId,
        payload: {
          customerId: file.customerId,
          customerFileId: file.id,
          status,
        },
      });
      if (status === 'A_VERIFIER' && file.status === 'INCOMPLET') {
        await transaction.complementRequest.updateMany({
          where: { customerFileId: file.id, fulfilledAt: null },
          data: { fulfilledAt: new Date() },
        });
      }
    });
    return { status, missingItems };
  }

  async getMyTimeline(identityId: string): Promise<unknown[]> {
    const { file } = await this.getOwnedCurrentFile(identityId);
    return this.prisma.fileEvent.findMany({
      where: {
        customerFileId: file.id,
        visibility: 'CUSTOMER',
      },
      orderBy: { createdAt: 'asc' },
      select: {
        eventType: true,
        message: true,
        metadata: true,
        createdAt: true,
      },
    });
  }

  async uploadDocument(
    identityId: string,
    requirementCode: string,
    uploaded: UploadedDocumentFile | undefined,
  ): Promise<{ documentId: string; version: number }> {
    if (
      this.config.nodeEnv === 'production' ||
      !this.config.syntheticDocumentUploadsEnabled
    ) {
      throw new ServiceUnavailableException(
        'Document uploads are disabled until production protections are approved.',
      );
    }
    if (
      !uploaded ||
      !Buffer.isBuffer(uploaded.buffer) ||
      uploaded.size < 1 ||
      uploaded.size > MAX_DOCUMENT_BYTES ||
      uploaded.buffer.byteLength !== uploaded.size
    ) {
      throw new BadRequestException(
        'The document is missing or exceeds 5 MiB.',
      );
    }
    const detectedMimeType = detectDocumentMimeType(uploaded.buffer);
    if (!detectedMimeType || uploaded.mimetype !== detectedMimeType) {
      throw new BadRequestException(
        'Document content does not match an allowed PDF, JPEG or PNG type.',
      );
    }
    const { customer, file } = await this.getOwnedCurrentFile(identityId);
    if (!['BROUILLON', 'INCOMPLET'].includes(file.status)) {
      throw new ConflictException(
        'This customer file does not accept documents.',
      );
    }
    const catalog = await this.getFileCatalog(file);
    const { documents } = parseCatalog(
      catalog.formFields,
      catalog.documentRequirements,
      catalog.rejectionReasons,
    );
    const requirement = documents.find(
      (item) =>
        item.code === requirementCode && !item.code.startsWith('ARCHIVED_'),
    );
    if (
      !requirement ||
      !requirement.allowedMimeTypes.includes(detectedMimeType)
    ) {
      throw new BadRequestException(
        'This document type is not accepted by the file catalog.',
      );
    }
    if (file.status === 'INCOMPLET') {
      const request = await this.prisma.complementRequest.findFirst({
        where: { customerFileId: file.id, fulfilledAt: null },
        orderBy: { createdAt: 'desc' },
      });
      const requested = request
        ? readStringArray(request.requestedItems)
        : await this.findMissingItems(file);
      if (!requested.includes(`DOC:${requirementCode}`)) {
        throw new ConflictException(
          'Only missing or requested documents may be uploaded.',
        );
      }
    }

    const storageKey = createUuidV7();
    const originalName = sanitizeDocumentName(
      uploaded.originalname,
      storageKey,
      detectedMimeType,
    );
    const sha256 = createHash('sha256').update(uploaded.buffer).digest('hex');
    await this.documentStore.write(storageKey, uploaded.buffer);
    try {
      return await this.prisma.$transaction(async (transaction) => {
        await transaction.$queryRaw`
          SELECT pg_advisory_xact_lock(hashtext(${customer.identityId}))::text
        `;
        const currentFile = await transaction.customerFile.findFirst({
          where: {
            id: file.id,
            isCurrent: true,
            status: file.status,
            version: file.version,
          },
        });
        if (!currentFile) {
          throw new ConflictException(
            'The customer file changed; reload before uploading.',
          );
        }
        const [existing, activeCount, hourlyCount] = await Promise.all([
          transaction.customerDocument.findFirst({
            where: {
              customerFileId: file.id,
              requirementCode,
              deletedAt: null,
            },
          }),
          transaction.customerDocument.count({
            where: { customerFileId: file.id, deletedAt: null },
          }),
          transaction.documentVersion.count({
            where: {
              uploadedAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
              customerDocument: { customerFile: { customerId: customer.id } },
            },
          }),
        ]);
        if (!existing && activeCount >= MAX_DOCUMENTS_PER_FILE) {
          throw new ConflictException(
            'A customer file cannot contain more than 10 active documents.',
          );
        }
        if (hourlyCount >= MAX_UPLOADS_PER_IDENTITY_PER_HOUR) {
          throw new ConflictException(
            'The identity upload limit of 20 documents per hour was reached.',
          );
        }
        const document = existing
          ? await transaction.customerDocument.update({
              where: { id: existing.id },
              data: { currentVersion: { increment: 1 } },
            })
          : await transaction.customerDocument.create({
              data: {
                id: createUuidV7(),
                customerFileId: file.id,
                requirementCode,
                currentVersion: 1,
              },
            });
        const version = existing ? existing.currentVersion + 1 : 1;
        await transaction.documentVersion.create({
          data: {
            id: createUuidV7(),
            customerDocumentId: document.id,
            version,
            storageKey,
            originalName,
            mimeType: detectedMimeType,
            sizeBytes: uploaded.size,
            sha256,
            uploadedBy: identityId,
          },
        });
        const updatedFile = await transaction.customerFile.updateMany({
          where: { id: file.id, version: file.version, status: file.status },
          data: { version: { increment: 1 } },
        });
        if (updatedFile.count !== 1) {
          throw new ConflictException(
            'The customer file changed; reload before uploading.',
          );
        }
        await transaction.fileEvent.create({
          data: {
            id: createUuidV7(),
            customerFileId: file.id,
            actorId: identityId,
            eventType: 'CUSTOMER_DOCUMENT_UPLOADED',
            visibility: 'CUSTOMER',
            metadata: { requirementCode, version },
          },
        });
        return { documentId: document.id, version };
      });
    } catch (error) {
      try {
        await this.documentStore.remove(storageKey);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Document upload failed and its temporary file could not be removed.',
        );
      }
      throw error;
    }
  }

  async deleteDraftDocument(
    identityId: string,
    documentId: string,
  ): Promise<void> {
    const document = await this.prisma.customerDocument.findFirst({
      where: {
        id: documentId,
        deletedAt: null,
        customerFile: {
          isCurrent: true,
          status: 'BROUILLON',
          customer: { identityId },
        },
      },
      include: { customerFile: true },
    });
    if (!document) {
      throw new NotFoundException('Draft document not found.');
    }
    const result = await this.prisma.$transaction(async (transaction) => {
      const fileChanged = await transaction.customerFile.updateMany({
        where: {
          id: document.customerFileId,
          isCurrent: true,
          status: 'BROUILLON',
          version: document.customerFile.version,
        },
        data: { version: { increment: 1 } },
      });
      if (fileChanged.count !== 1) {
        throw new ConflictException(
          'The customer file changed; reload before removing a document.',
        );
      }
      const changed = await transaction.customerDocument.updateMany({
        where: {
          id: document.id,
          deletedAt: null,
          customerFile: { status: 'BROUILLON', isCurrent: true },
        },
        data: { deletedAt: new Date() },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'Only documents in a draft file may be removed.',
        );
      }
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: document.customerFileId,
          actorId: identityId,
          eventType: 'CUSTOMER_DOCUMENT_REMOVED',
          visibility: 'CUSTOMER',
          metadata: { requirementCode: document.requirementCode },
        },
      });
      return changed.count;
    });
    if (result !== 1) {
      throw new ConflictException(
        'The customer document could not be removed.',
      );
    }
  }

  async getMyDocumentContent(
    identityId: string,
    documentId: string,
  ): Promise<{ content: Buffer; mimeType: string; filename: string }> {
    const document = await this.prisma.customerDocument.findFirst({
      where: {
        id: documentId,
        deletedAt: null,
        customerFile: { customer: { identityId } },
      },
    });
    if (!document) {
      throw new NotFoundException('Customer document not found.');
    }
    const version = await this.prisma.documentVersion.findUnique({
      where: {
        customerDocumentId_version: {
          customerDocumentId: document.id,
          version: document.currentVersion,
        },
      },
    });
    if (!version) {
      throw new NotFoundException('Customer document version not found.');
    }
    return {
      content: await this.documentStore.read(version.storageKey),
      mimeType: version.mimeType,
      filename: version.originalName,
    };
  }

  async getStaffDocumentContent(
    fileId: string,
    documentId: string,
    requestedVersion: number | undefined,
    auth: AuthContext,
    correlationId: string,
  ): Promise<{ content: Buffer; mimeType: string; filename: string }> {
    const document = await this.prisma.customerDocument.findFirst({
      where: {
        id: documentId,
        customerFileId: fileId,
        deletedAt: null,
      },
      include: { customerFile: { include: { customer: true } } },
    });
    if (!document) {
      throw new NotFoundException('Customer document not found.');
    }
    const versionNumber = requestedVersion ?? document.currentVersion;
    if (!Number.isSafeInteger(versionNumber) || versionNumber < 1) {
      throw new BadRequestException(
        'Document version must be a positive integer.',
      );
    }
    const version = await this.prisma.documentVersion.findUnique({
      where: {
        customerDocumentId_version: {
          customerDocumentId: document.id,
          version: versionNumber,
        },
      },
    });
    if (!version) {
      throw new NotFoundException('Customer document version not found.');
    }
    await this.prisma.$transaction(async (transaction) => {
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: fileId,
          actorId: auth.identityId,
          eventType: 'CUSTOMER_DOCUMENT_ACCESSED',
          visibility: 'STAFF',
          metadata: { documentId, version: version.version },
        },
      });
      await appendCustomerEvent(transaction, {
        customerId: document.customerFile.customerId,
        eventName: 'CustomerDocumentAccessed',
        correlationId,
        payload: {
          customerId: document.customerFile.customerId,
          customerFileId: fileId,
          documentId,
          actorId: auth.identityId,
        },
      });
    });
    return {
      content: await this.documentStore.read(version.storageKey),
      mimeType: version.mimeType,
      filename: version.originalName,
    };
  }

  async reapply(identityId: string): Promise<{ fileId: string }> {
    const { customer, file: previous } =
      await this.getOwnedCurrentFile(identityId);
    if (previous.status !== 'REJETE') {
      throw new ConflictException(
        'A new application is available only after rejection.',
      );
    }
    const reapplicationCount = await this.prisma.customerFile.count({
      where: { customerId: customer.id, previousFileId: { not: null } },
    });
    if (reapplicationCount >= this.config.maxReapplications) {
      throw new ConflictException('The reapplication limit has been reached.');
    }
    const activeCatalog = await this.prisma.catalogVersion.findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: { version: 'desc' },
      select: {
        id: true,
        formFields: true,
        documentRequirements: true,
        rejectionReasons: true,
      },
    });
    if (!activeCatalog) {
      throw new ConflictException(
        'A published customer catalog is required for a new application.',
      );
    }
    const { fields } = parseCatalog(
      activeCatalog.formFields,
      activeCatalog.documentRequirements,
      activeCatalog.rejectionReasons,
    );
    const activeFieldCodes = new Set(
      fields
        .filter((field) => !field.archived && field.type !== 'FILE')
        .map((field) => field.code),
    );
    const profile = Object.fromEntries(
      Object.entries(this.decryptFileProfile(previous)).filter(([code]) =>
        activeFieldCodes.has(code),
      ),
    );
    const newFileId = createUuidV7();
    const encrypted = encryptProfile(
      profile,
      customer.id,
      newFileId,
      this.config.piiEncryptionKey,
    );
    await this.prisma.$transaction(async (transaction) => {
      const changed = await transaction.customerFile.updateMany({
        where: {
          id: previous.id,
          status: 'REJETE',
          isCurrent: true,
          version: previous.version,
        },
        data: { isCurrent: false, version: { increment: 1 } },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'The customer file changed; reload before reapplying.',
        );
      }
      await transaction.customerFile.create({
        data: {
          id: newFileId,
          customerId: customer.id,
          status: 'BROUILLON',
          catalogVersionId: activeCatalog.id,
          profileCiphertext: encrypted.ciphertext,
          profileIv: encrypted.iv,
          profileAuthTag: encrypted.authTag,
          profileVersion: 0,
          previousFileId: previous.id,
          isCurrent: true,
        },
      });
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: newFileId,
          actorId: identityId,
          eventType: 'CUSTOMER_FILE_REAPPLIED',
          visibility: 'CUSTOMER',
          metadata: { previousFileId: previous.id },
        },
      });
    });
    return { fileId: newFileId };
  }

  async listFiles(input: {
    status?: string;
    assignedTo?: string;
    limit?: number;
    cursor?: string;
    search?: string;
  }): Promise<{ items: unknown[]; nextCursor: string | null }> {
    const limit = Math.min(Math.max(input.limit ?? 25, 1), 100);
    const allowedStatuses = new Set([
      'BROUILLON',
      'SOUMIS',
      'A_VERIFIER',
      'INCOMPLET',
      'VALIDE',
      'REJETE',
      'SUSPENDU',
      'CLOTURE',
    ]);
    if (input.status && !allowedStatuses.has(input.status)) {
      throw new BadRequestException(
        'status is not a valid customer-file state.',
      );
    }
    if (input.cursor && !isUuid(input.cursor)) {
      throw new BadRequestException('cursor must be a valid file UUID.');
    }
    if (input.assignedTo && !isUuid(input.assignedTo)) {
      throw new BadRequestException(
        'assignedTo must be a valid identity UUID.',
      );
    }
    const search = input.search?.trim();
    let searchFilter: Prisma.CustomerFileWhereInput | undefined;
    if (search) {
      if (search.length > 254) {
        throw new BadRequestException('search must not exceed 254 characters.');
      }
      if (isUuid(search)) {
        searchFilter = {
          OR: [{ id: search }, { customer: { identityId: search } }],
        };
      } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(search)) {
        searchFilter = {
          customer: {
            emailSearchHash: hashContactEmail(search, this.config.piiHashKey),
          },
        };
      } else {
        throw new BadRequestException(
          'search must be an exact e-mail address or UUID.',
        );
      }
    }
    const files = await this.prisma.customerFile.findMany({
      where: {
        isCurrent: true,
        ...(input.status
          ? { status: input.status as CustomerFile['status'] }
          : {}),
        ...(input.assignedTo ? { assignedTo: input.assignedTo } : {}),
        ...(searchFilter ?? {}),
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      take: limit + 1,
      include: { customer: true, catalogVersion: true },
    });
    const hasMore = files.length > limit;
    const page = hasMore ? files.slice(0, limit) : files;
    const activationProgress = await this.getActivationProgressForCustomers(
      page.map((file) => ({
        customerId: file.customer.id,
        fileStatus: file.status,
      })),
    );
    return {
      items: page.map((file) =>
        this.staffFileView(
          file,
          requireProgress(activationProgress, file.customer.id),
        ),
      ),
      nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
    };
  }

  async getStaffFile(fileId: string): Promise<Record<string, unknown>> {
    const file = await this.prisma.customerFile.findUnique({
      where: { id: fileId },
      include: { customer: true, catalogVersion: true },
    });
    if (!file) {
      throw new NotFoundException('Customer file not found.');
    }
    const activationProgress = await this.getActivationProgressForCustomer(
      file.customer.id,
      file.status,
    );
    const [comments, complements, events] = await Promise.all([
      this.prisma.fileComment.findMany({
        where: { customerFileId: file.id },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.complementRequest.findMany({
        where: { customerFileId: file.id },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.fileEvent.findMany({
        where: { customerFileId: file.id },
        orderBy: { createdAt: 'asc' },
      }),
    ]);
    return {
      ...this.staffFileView(file, activationProgress),
      comments,
      complementRequests: complements,
      timeline: events,
      documents: await this.listDocuments(file.id, true),
    };
  }

  async assignToSelf(
    fileId: string,
    auth: AuthContext,
  ): Promise<{ assignedTo: string }> {
    const file = await this.getStaffFileForMutation(fileId);
    if (!['A_VERIFIER', 'INCOMPLET'].includes(file.status)) {
      throw new ConflictException('This customer file cannot be assigned.');
    }
    const updated = await this.prisma.customerFile.updateMany({
      where: { id: file.id, version: file.version, isCurrent: true },
      data: { assignedTo: auth.identityId, version: { increment: 1 } },
    });
    if (updated.count !== 1) {
      throw new ConflictException('The customer file changed; reload it.');
    }
    await this.recordFileEvent(file.id, auth.identityId, 'FILE_ASSIGNED', {
      assignedTo: auth.identityId,
    });
    return { assignedTo: auth.identityId };
  }

  async addInternalComment(
    fileId: string,
    auth: AuthContext,
    body: string,
  ): Promise<{ id: string }> {
    const file = await this.getStaffFileForMutation(fileId);
    const comment = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.fileComment.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          authorId: auth.identityId,
          body: validateMessage(body, 4000, 'Comment'),
        },
      });
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: auth.identityId,
          eventType: 'INTERNAL_COMMENT_ADDED',
          visibility: 'STAFF',
        },
      });
      return created;
    });
    return { id: comment.id };
  }

  async requestComplement(
    fileId: string,
    auth: AuthContext,
    input: { items: string[]; message: string },
    correlationId: string,
  ): Promise<{ status: string }> {
    if (
      !Array.isArray(input.items) ||
      input.items.length < 1 ||
      input.items.length > 50 ||
      input.items.some(
        (item) =>
          !/^(?:[A-Z][A-Z0-9_]{0,63}|DOC:[A-Z][A-Z0-9_]{0,63})$/.test(item),
      ) ||
      new Set(input.items).size !== input.items.length
    ) {
      throw new BadRequestException('Complement items are invalid.');
    }
    const file = await this.getStaffFileForMutation(fileId);
    if (file.status !== 'A_VERIFIER') {
      throw new ConflictException(
        'A complement can be requested only while reviewing a file.',
      );
    }
    const catalog = await this.getFileCatalog(file);
    const { fields, documents } = parseCatalog(
      catalog.formFields,
      catalog.documentRequirements,
      catalog.rejectionReasons,
    );
    const requestableItems = new Set([
      ...fields
        .filter((field) => !field.archived && field.type !== 'FILE')
        .map((field) => field.code),
      ...documents.map((document) => `DOC:${document.code}`),
    ]);
    if (input.items.some((item) => !requestableItems.has(item))) {
      throw new BadRequestException(
        'Complement items must refer to fields or documents in this file catalog.',
      );
    }
    const message = validateMessage(input.message, 4000, 'Complement message');
    await this.prisma.$transaction(async (transaction) => {
      const changed = await transaction.customerFile.updateMany({
        where: { id: file.id, status: 'A_VERIFIER', version: file.version },
        data: { status: 'INCOMPLET', version: { increment: 1 } },
      });
      if (changed.count !== 1) {
        throw new ConflictException('The customer file changed; reload it.');
      }
      await transaction.complementRequest.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          requestedBy: auth.identityId,
          requestedItems: input.items,
          message,
        },
      });
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: auth.identityId,
          eventType: 'COMPLEMENT_REQUESTED',
          visibility: 'CUSTOMER',
          message,
          metadata: { items: input.items },
        },
      });
      await appendCustomerEvent(transaction, {
        customerId: file.customerId,
        eventName: 'CustomerFileComplementRequested',
        correlationId,
        payload: {
          customerId: file.customerId,
          customerFileId: file.id,
          items: input.items,
        },
      });
    });
    return { status: 'INCOMPLET' };
  }

  async validateFile(
    fileId: string,
    auth: AuthContext,
    stepUp: string | undefined,
    correlationId: string,
  ): Promise<{ status: string }> {
    return this.decideFile(fileId, auth, stepUp, correlationId);
  }

  async rejectFile(
    fileId: string,
    auth: AuthContext,
    stepUp: string | undefined,
    correlationId: string,
    input: { reasonCode: string; detail?: string },
  ): Promise<{ status: string }> {
    const file = await this.getStaffFileForMutation(fileId);
    const catalog = await this.getFileCatalog(file);
    const { reasons } = parseCatalog(
      catalog.formFields,
      catalog.documentRequirements,
      catalog.rejectionReasons,
    );
    const reason = reasons.find((item) => item.code === input.reasonCode);
    if (!reason) {
      throw new BadRequestException('Rejection reason is not in this catalog.');
    }
    const detail = input.detail?.trim() ?? '';
    if ((reason.detailRequired && !detail) || detail.length > 2000) {
      throw new BadRequestException(
        'A valid rejection detail is required for this reason.',
      );
    }
    await this.prisma.$transaction(async (transaction) => {
      await consumeCustomerStepUp(transaction, stepUp, auth, this.config);
      const changed = await transaction.customerFile.updateMany({
        where: {
          id: file.id,
          status: 'A_VERIFIER',
          version: file.version,
          isCurrent: true,
        },
        data: {
          status: 'REJETE',
          rejectionReasonCode: reason.code,
          rejectionDetail: detail || null,
          version: { increment: 1 },
        },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'The customer file changed or is not awaiting a decision.',
        );
      }
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: auth.identityId,
          eventType: 'CUSTOMER_FILE_REJECTED',
          visibility: 'CUSTOMER',
          message: detail || null,
          metadata: { reasonCode: reason.code, reasonLabel: reason.label },
        },
      });
      await appendCustomerEvent(transaction, {
        customerId: file.customerId,
        eventName: 'CustomerFileRejected',
        correlationId,
        payload: {
          customerId: file.customerId,
          customerFileId: file.id,
          reasonCode: reason.code,
        },
      });
    });
    return { status: 'REJETE' };
  }

  async changeAccountStatus(
    customerId: string,
    auth: AuthContext,
    stepUp: string | undefined,
    correlationId: string,
    action: 'suspend' | 'reactivate' | 'close',
    reason?: string,
  ): Promise<{ status: string }> {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: { files: { where: { isCurrent: true }, take: 1 } },
    });
    const file = customer?.files[0];
    if (!customer || !file) {
      throw new NotFoundException('Customer not found.');
    }
    const nextStatus =
      action === 'suspend'
        ? 'SUSPENDU'
        : action === 'reactivate'
          ? (file.suspendedFromStatus ?? 'VALIDE')
          : 'CLOTURE';
    if (
      (action === 'suspend' && file.status !== 'VALIDE') ||
      (action === 'reactivate' && file.status !== 'SUSPENDU') ||
      (action === 'close' && !['VALIDE', 'SUSPENDU'].includes(file.status))
    ) {
      throw new ConflictException(
        'This customer cannot change lifecycle state.',
      );
    }
    const safeReason = reason?.trim() ?? '';
    if (safeReason.length > 1000) {
      throw new BadRequestException('Reason must not exceed 1000 characters.');
    }
    if (action === 'close') {
      await this.closureEligibility.assertEligible(customer.id);
    }

    await this.prisma.$transaction(async (transaction) => {
      await consumeCustomerStepUp(transaction, stepUp, auth, this.config);
      const changed = await transaction.customerFile.updateMany({
        where: {
          id: file.id,
          status: file.status,
          version: file.version,
          isCurrent: true,
        },
        data: {
          status: nextStatus,
          suspendedFromStatus:
            action === 'suspend'
              ? file.status
              : action === 'reactivate'
                ? null
                : file.suspendedFromStatus,
          version: { increment: 1 },
        },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'The customer file changed; reload before deciding.',
        );
      }
      const eventName =
        action === 'suspend'
          ? 'CustomerSuspended'
          : action === 'reactivate'
            ? 'CustomerReactivated'
            : 'CustomerClosed';
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: auth.identityId,
          eventType: eventName.toUpperCase(),
          visibility: 'CUSTOMER',
          ...(safeReason ? { message: safeReason } : {}),
        },
      });
      await appendCustomerEvent(transaction, {
        customerId: customer.id,
        eventName,
        correlationId,
        payload: {
          customerId: customer.id,
          customerFileId: file.id,
          ...(safeReason ? { reason: safeReason } : {}),
        },
      });
    });
    return { status: nextStatus };
  }

  private async decideFile(
    fileId: string,
    auth: AuthContext,
    stepUp: string | undefined,
    correlationId: string,
  ): Promise<{ status: string }> {
    const file = await this.getStaffFileForMutation(fileId);
    if (file.status !== 'A_VERIFIER') {
      throw new ConflictException('This customer file is not awaiting review.');
    }
    await this.prisma.$transaction(async (transaction) => {
      await consumeCustomerStepUp(transaction, stepUp, auth, this.config);
      const changed = await transaction.customerFile.updateMany({
        where: {
          id: file.id,
          status: 'A_VERIFIER',
          version: file.version,
          isCurrent: true,
        },
        data: { status: 'VALIDE', version: { increment: 1 } },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'The customer file changed or is not awaiting a decision.',
        );
      }
      await transaction.fileEvent.create({
        data: {
          id: createUuidV7(),
          customerFileId: file.id,
          actorId: auth.identityId,
          eventType: 'CUSTOMER_FILE_VALIDATED',
          visibility: 'CUSTOMER',
        },
      });
      await appendCustomerEvent(transaction, {
        customerId: file.customerId,
        eventName: 'CustomerFileValidated',
        correlationId,
        payload: { customerId: file.customerId, customerFileId: file.id },
      });
    });
    return { status: 'VALIDE' };
  }

  private async findMissingItems(file: CustomerFile): Promise<string[]> {
    if (!file.catalogVersionId) {
      return ['CATALOG_NOT_PUBLISHED'];
    }
    const catalog = await this.getFileCatalog(file);
    const { fields, documents } = parseCatalog(
      catalog.formFields,
      catalog.documentRequirements,
      catalog.rejectionReasons,
    );
    const profile = this.decryptFileProfile(file);
    const missing = validateProfile(profile, fields);
    const requiredDocuments = documents.filter((document) => document.required);
    if (requiredDocuments.length) {
      const present = await this.prisma.customerDocument.findMany({
        where: {
          customerFileId: file.id,
          deletedAt: null,
          requirementCode: {
            in: requiredDocuments.map((document) => document.code),
          },
        },
        select: { requirementCode: true },
      });
      const uploaded = new Set(
        present.map(({ requirementCode }) => requirementCode),
      );
      for (const requirement of requiredDocuments) {
        if (!uploaded.has(requirement.code)) {
          missing.push(`DOC:${requirement.code}`);
        }
      }
    }
    return missing;
  }

  private async findUnfulfilledComplementItems(
    file: CustomerFile,
  ): Promise<string[]> {
    const request = await this.prisma.complementRequest.findFirst({
      where: { customerFileId: file.id, fulfilledAt: null },
      orderBy: { createdAt: 'desc' },
    });
    const requestedItems = readStringArray(request?.requestedItems);
    if (!requestedItems.length) {
      return [];
    }
    const profile = this.decryptFileProfile(file);
    const missingFields = requestedItems.filter((item) => {
      if (item.startsWith('DOC:')) {
        return false;
      }
      const value = profile[item];
      return value === undefined || value === null || value === '';
    });
    const requestedDocuments = requestedItems
      .filter((item) => item.startsWith('DOC:'))
      .map((item) => item.slice('DOC:'.length));
    if (!requestedDocuments.length) {
      return missingFields;
    }
    const presentDocuments = await this.prisma.customerDocument.findMany({
      where: {
        customerFileId: file.id,
        deletedAt: null,
        requirementCode: { in: requestedDocuments },
      },
      select: { requirementCode: true },
    });
    const uploadedCodes = new Set(
      presentDocuments.map(({ requirementCode }) => requirementCode),
    );
    return [
      ...missingFields,
      ...requestedDocuments
        .filter((code) => !uploadedCodes.has(code))
        .map((code) => `DOC:${code}`),
    ];
  }

  private async getOwnedCurrentFile(identityId: string): Promise<{
    customer: CustomerFileWithCustomer['customer'];
    file: CustomerFileWithCustomer;
  }> {
    const customer = await this.prisma.customer.findUnique({
      where: { identityId },
      include: {
        files: {
          where: { isCurrent: true },
          take: 1,
          include: { customer: true, catalogVersion: true },
        },
      },
    });
    const file = customer?.files[0];
    if (!customer || !file) {
      throw new NotFoundException('Customer file is not ready.');
    }
    return { customer, file };
  }

  private async getFileCatalog(file: CustomerFile): Promise<{
    formFields: Prisma.JsonValue;
    documentRequirements: Prisma.JsonValue;
    rejectionReasons: Prisma.JsonValue;
  }> {
    if (!file.catalogVersionId) {
      throw new ConflictException(
        'A published customer catalog is required for this file.',
      );
    }

    const catalog = await this.prisma.catalogVersion.findUnique({
      where: { id: file.catalogVersionId },
      select: {
        formFields: true,
        documentRequirements: true,
        rejectionReasons: true,
      },
    });
    if (!catalog) {
      throw new ConflictException('The file catalog version is unavailable.');
    }
    return catalog;
  }

  private async listDocuments(
    fileId: string,
    includeHistory: boolean,
  ): Promise<unknown[]> {
    const documents = await this.prisma.customerDocument.findMany({
      where: {
        customerFileId: fileId,
        ...(includeHistory ? {} : { deletedAt: null }),
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        requirementCode: true,
        currentVersion: true,
        deletedAt: true,
        versions: {
          orderBy: { version: 'asc' },
          select: {
            version: true,
            originalName: true,
            mimeType: true,
            sizeBytes: true,
            uploadedAt: true,
          },
        },
      },
    });
    if (includeHistory) {
      return documents;
    }
    return documents.map((document) => ({
      ...document,
      versions: document.versions.filter(
        (version) => version.version === document.currentVersion,
      ),
    }));
  }

  private decryptFileProfile(file: CustomerFile): Record<string, unknown> {
    if (
      file.profileCiphertext === null ||
      file.profileIv === null ||
      file.profileAuthTag === null
    ) {
      return {};
    }
    return decryptProfile(
      {
        ciphertext: file.profileCiphertext,
        iv: file.profileIv,
        authTag: file.profileAuthTag,
      },
      file.customerId,
      file.id,
      this.config.piiEncryptionKey,
    );
  }

  private staffFileView(
    file: CustomerFileWithCustomer,
    activationProgress: CustomerActivationProgress,
  ): Record<string, unknown> {
    return {
      ...publicFile(file),
      profile: this.decryptFileProfile(file),
      customer: {
        customerId: file.customer.id,
        identityId: file.customer.identityId,
        contact: decryptContact(
          {
            ciphertext: file.customer.contactCiphertext,
            iv: file.customer.contactIv,
            authTag: file.customer.contactAuthTag,
          },
          file.customer.identityId,
          this.config.piiEncryptionKey,
        ),
        preferredLocale: file.customer.preferredLocale,
        globalStatus: activationProgress.globalStatus,
        activationProgress,
      },
    };
  }

  private async getActivationProgressForCustomer(
    customerId: string,
    fileStatus: string,
  ): Promise<CustomerActivationProgress> {
    const progress = await this.getActivationProgressForCustomers([
      { customerId, fileStatus },
    ]);
    return requireProgress(progress, customerId);
  }

  private async getActivationProgressForCustomers(
    customers: Array<{ customerId: string; fileStatus: string }>,
  ): Promise<Map<string, CustomerActivationProgress>> {
    const uniqueCustomers = [
      ...new Map(customers.map((item) => [item.customerId, item])).values(),
    ];
    if (uniqueCustomers.length === 0) return new Map();
    const links = await this.prisma.customerProviderLink.findMany({
      where: {
        customerId: { in: uniqueCustomers.map((item) => item.customerId) },
      },
      select: {
        customerId: true,
        activations: { select: { status: true } },
      },
    });
    const counts = new Map(
      uniqueCustomers.map(({ customerId }) => [
        customerId,
        { configured: 0, active: 0 },
      ]),
    );
    for (const link of links) {
      const current = counts.get(link.customerId);
      if (!current) continue;
      current.configured += link.activations.length;
      current.active += link.activations.filter(
        (activation) => activation.status === 'ACTIVE',
      ).length;
    }
    return new Map(
      uniqueCustomers.map(({ customerId, fileStatus }) => {
        const count = counts.get(customerId);
        if (!count) {
          throw new Error('Customer activation counts were not initialized.');
        }
        return [
          customerId,
          createCustomerActivationProgress(
            fileStatus,
            count.configured,
            count.active,
          ),
        ];
      }),
    );
  }

  private async getStaffFileForMutation(
    fileId: string,
  ): Promise<CustomerFileWithCustomer> {
    const file = await this.prisma.customerFile.findUnique({
      where: { id: fileId },
      include: { customer: true, catalogVersion: true },
    });
    if (!file) {
      throw new NotFoundException('Customer file not found.');
    }
    return file;
  }

  private recordFileEvent(
    fileId: string,
    actorId: string,
    eventType: string,
    metadata: Record<string, string>,
  ): Promise<unknown> {
    return this.prisma.fileEvent.create({
      data: {
        id: createUuidV7(),
        customerFileId: fileId,
        actorId,
        eventType,
        visibility: 'STAFF',
        metadata,
      },
    });
  }
}

function assertProfileInput(input: unknown): asserts input is {
  expectedVersion: number;
  values: Record<string, unknown>;
} {
  if (
    !isRecord(input) ||
    typeof input.expectedVersion !== 'number' ||
    !Number.isSafeInteger(input.expectedVersion) ||
    input.expectedVersion < 0 ||
    !isRecord(input.values)
  ) {
    throw new BadRequestException(
      'expectedVersion and profile values are required.',
    );
  }
}

function validateMessage(
  value: unknown,
  maximum: number,
  label: string,
): string {
  const message = typeof value === 'string' ? value.trim() : '';
  if (!message || message.length > maximum) {
    throw new BadRequestException(
      `${label} must contain 1 to ${maximum} characters.`,
    );
  }
  return message;
}

function readStringArray(value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    !value.every((item) => typeof item === 'string')
  ) {
    return [];
  }
  return value;
}

function requireProgress(
  progress: Map<string, CustomerActivationProgress>,
  customerId: string,
): CustomerActivationProgress {
  const result = progress.get(customerId);
  if (!result) {
    throw new Error('Customer activation progress was not calculated.');
  }
  return result;
}

function detectDocumentMimeType(
  content: Buffer,
): 'application/pdf' | 'image/jpeg' | 'image/png' | undefined {
  if (content.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  if (
    content.length >= 3 &&
    content[0] === 0xff &&
    content[1] === 0xd8 &&
    content[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    content.length >= 8 &&
    content
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
}

function sanitizeDocumentName(
  originalName: string,
  storageKey: string,
  mimeType: string,
): string {
  const extension =
    mimeType === 'application/pdf'
      ? 'pdf'
      : mimeType === 'image/jpeg'
        ? 'jpg'
        : 'png';
  const baseName = basename(originalName.replace(/\\/g, '/'))
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/^\.+/, '')
    .replace(/\.[A-Za-z0-9]{1,8}$/, '')
    .slice(0, 100);
  return `${baseName || `document_${storageKey.slice(0, 8)}`}.${extension}`;
}

function publicFile(file: CustomerFile): Record<string, unknown> {
  return {
    id: file.id,
    status: file.status,
    version: file.version,
    profileVersion: file.profileVersion,
    catalogVersionId: file.catalogVersionId,
    assignedTo: file.assignedTo,
    previousFileId: file.previousFileId,
    rejectionReasonCode: file.rejectionReasonCode,
    rejectionDetail: file.rejectionDetail,
    createdAt: file.createdAt,
    updatedAt: file.updatedAt,
    submittedAt: file.submittedAt,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
