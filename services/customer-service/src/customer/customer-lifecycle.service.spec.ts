import { jest as jestApi } from '@jest/globals';
import { PrismaService } from '../database/prisma.service';
import type { CustomerConfig } from '../config/customer.config';
import { encryptContact } from '../security/pii-crypto';
import { decryptProfile, encryptProfile } from '../security/profile-crypto';
import type { ClosureEligibility } from './closure-eligibility';
import type { DocumentStore } from './document-store';
import { CustomerLifecycleService } from './customer-lifecycle.service';

const config = {
  nodeEnv: 'test',
  logLevel: 'error',
  databaseUrl: 'postgresql://localhost/kgpay_customer',
  port: 3001,
  eventHmacSecret: Buffer.alloc(32, 1),
  jwtVerificationSecrets: ['A'.repeat(64)],
  authIssuer: 'https://auth.example.test',
  authAudience: 'kgpay-services',
  maxReapplications: 3,
  documentStorageDirectory: 'C:\\kgpay-private\\customer-documents',
  syntheticDocumentUploadsEnabled: false,
  piiEncryptionKey: Buffer.alloc(32, 2),
  piiHashKey: Buffer.alloc(32, 3),
  eventSignatureToleranceSeconds: 300,
} as CustomerConfig;

describe('CustomerLifecycleService', () => {
  it('keeps waiting when the identity event has not created a customer yet', async () => {
    const transaction = {
      $queryRaw: jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
      customer: {
        findUnique: jestApi
          .fn<() => Promise<unknown>>()
          .mockResolvedValue(null),
      },
      customerFile: {
        findFirst: jestApi.fn<() => Promise<unknown>>(),
        create: jestApi.fn<() => Promise<unknown>>(),
      },
      catalogVersion: { findFirst: jestApi.fn<() => Promise<unknown>>() },
      fileEvent: { create: jestApi.fn<() => Promise<unknown>>() },
    };
    const prisma = {
      $transaction: (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    await expect(
      service.ensureMyFile('018bcfe5-6800-7000-8000-000000000001'),
    ).resolves.toEqual({ status: 'EN_PREPARATION' });
    expect(transaction.customerFile.create).not.toHaveBeenCalled();
  });

  it('returns an existing current file without creating another one', async () => {
    const transaction = {
      $queryRaw: jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
      customer: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: '018bcfe5-6800-7000-8000-000000000002',
          files: [{ id: '018bcfe5-6800-7000-8000-000000000003' }],
        }),
      },
      customerFile: {
        findFirst: jestApi.fn<() => Promise<unknown>>(),
        create: jestApi.fn<() => Promise<unknown>>(),
      },
      catalogVersion: { findFirst: jestApi.fn<() => Promise<unknown>>() },
      fileEvent: { create: jestApi.fn<() => Promise<unknown>>() },
    };
    const prisma = {
      $transaction: (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );
    const existingFile = { id: '018bcfe5-6800-7000-8000-000000000003' };
    const getMyFile = jestApi
      .spyOn(service, 'getMyFile')
      .mockResolvedValue(existingFile);

    await expect(
      service.ensureMyFile('018bcfe5-6800-7000-8000-000000000001'),
    ).resolves.toEqual(existingFile);
    expect(getMyFile).toHaveBeenCalledTimes(1);
    expect(transaction.customerFile.create).not.toHaveBeenCalled();
    expect(transaction.customerFile.findFirst).not.toHaveBeenCalled();
  });

  it('creates a recovery draft pinned to the latest published catalog', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000001';
    const customerId = '018bcfe5-6800-7000-8000-000000000002';
    const catalogId = '018bcfe5-6800-7000-8000-000000000003';
    const transaction = {
      $queryRaw: jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
      customer: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: customerId,
          files: [],
        }),
      },
      customerFile: {
        findFirst: jestApi.fn<() => Promise<unknown>>().mockResolvedValue(null),
        create: jestApi
          .fn<() => Promise<unknown>>()
          .mockResolvedValue({ id: '018bcfe5-6800-7000-8000-000000000004' }),
      },
      catalogVersion: {
        findFirst: jestApi
          .fn<() => Promise<unknown>>()
          .mockResolvedValue({ id: catalogId }),
      },
      fileEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );
    const recoveredFile = { id: '018bcfe5-6800-7000-8000-000000000004' };
    const getMyFile = jestApi
      .spyOn(service, 'getMyFile')
      .mockResolvedValue(recoveredFile);

    await expect(service.ensureMyFile(identityId)).resolves.toEqual(
      recoveredFile,
    );
    expect(transaction.customerFile.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        customerId,
        catalogVersionId: catalogId,
        status: 'BROUILLON',
        isCurrent: true,
      }),
    });
    expect(transaction.fileEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        actorId: identityId,
        eventType: 'CUSTOMER_FILE_CREATED',
        metadata: { status: 'BROUILLON', source: 'SELF_SERVICE_RECOVERY' },
      }),
    });
    expect(transaction.$queryRaw).toHaveBeenCalledTimes(1);
    expect(getMyFile).toHaveBeenCalledWith(identityId);
  });

  it('requires operator repair instead of bypassing a previous file history', async () => {
    const transaction = {
      $queryRaw: jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
      customer: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: '018bcfe5-6800-7000-8000-000000000002',
          files: [],
        }),
      },
      customerFile: {
        findFirst: jestApi
          .fn<() => Promise<unknown>>()
          .mockResolvedValue({ id: '018bcfe5-6800-7000-8000-000000000003' }),
        create: jestApi.fn<() => Promise<unknown>>(),
      },
      catalogVersion: { findFirst: jestApi.fn<() => Promise<unknown>>() },
      fileEvent: { create: jestApi.fn<() => Promise<unknown>>() },
    };
    const prisma = {
      $transaction: (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    await expect(
      service.ensureMyFile('018bcfe5-6800-7000-8000-000000000001'),
    ).resolves.toEqual({ status: 'REPAIR_REQUIRED' });
    expect(transaction.customerFile.create).not.toHaveBeenCalled();
  });

  it('returns the pinned form and document catalog with the customer file', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000001';
    const customerId = '018bcfe5-6800-7000-8000-000000000002';
    const fileId = '018bcfe5-6800-7000-8000-000000000003';
    const catalogVersionId = '018bcfe5-6800-7000-8000-000000000004';
    const contact = encryptContact(
      { email: 'customer@example.test', phone: '+237600000001' },
      identityId,
      config.piiEncryptionKey,
      config.piiHashKey,
    );
    const customer = {
      id: customerId,
      identityId,
      contactCiphertext: contact.ciphertext,
      contactIv: contact.iv,
      contactAuthTag: contact.authTag,
      emailSearchHash: contact.emailSearchHash,
      preferredLocale: 'fr',
      files: [
        {
          id: fileId,
          customerId,
          status: 'BROUILLON',
          catalogVersionId,
          profileCiphertext: null,
          profileIv: null,
          profileAuthTag: null,
          profileVersion: 0,
          version: 1,
          assignedTo: null,
          previousFileId: null,
          isCurrent: true,
          suspendedFromStatus: null,
          rejectionReasonCode: null,
          rejectionDetail: null,
          submittedAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          catalogVersion: {
            version: 1,
            formFields: [
              {
                code: 'FULL_NAME',
                type: 'TEXT',
                label: { fr: 'Nom', en: 'Name' },
                required: false,
                archived: false,
              },
            ],
            documentRequirements: [],
            rejectionReasons: [
              {
                code: 'OTHER',
                label: { fr: 'Autre', en: 'Other' },
                help: { fr: 'Autre', en: 'Other' },
                detailRequired: true,
              },
            ],
          },
        },
      ],
    };
    const customerFindUnique = jestApi
      .fn<() => Promise<unknown>>()
      .mockResolvedValue(customer);
    const customerDocumentFindMany = jestApi
      .fn<() => Promise<unknown[]>>()
      .mockResolvedValue([
        {
          id: '018bcfe5-6800-7000-8000-000000000005',
          requirementCode: 'IDENTITY',
          currentVersion: 2,
          deletedAt: null,
          versions: [
            { version: 1, originalName: 'old.pdf' },
            { version: 2, originalName: 'current.pdf' },
          ],
        },
      ]);
    const prisma = {
      customer: { findUnique: customerFindUnique },
      customerDocument: { findMany: customerDocumentFindMany },
      catalogVersion: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          formFields: [
            {
              code: 'FULL_NAME',
              type: 'TEXT',
              label: { fr: 'Nom', en: 'Name' },
              required: false,
              archived: false,
            },
          ],
          documentRequirements: [],
          rejectionReasons: [
            {
              code: 'OTHER',
              label: { fr: 'Autre', en: 'Other' },
              help: { fr: 'Autre', en: 'Other' },
              detailRequired: true,
            },
          ],
        }),
      },
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    const result = await service.getMyFile(identityId);

    expect(result.catalog).toEqual({
      version: 1,
      formFields: expect.arrayContaining([
        expect.objectContaining({ code: 'FULL_NAME' }),
      ]),
      documentRequirements: [],
      rejectionReasons: [expect.objectContaining({ code: 'OTHER' })],
    });
    expect(result.documents).toEqual([
      expect.objectContaining({
        requirementCode: 'IDENTITY',
        versions: [expect.objectContaining({ version: 2 })],
      }),
    ]);
  });

  it('audits and reads a requested historical document version for staff', async () => {
    const fileId = '018bcfe5-6800-7000-8000-000000000013';
    const documentId = '018bcfe5-6800-7000-8000-000000000014';
    const documentVersionFindUnique = jestApi
      .fn<() => Promise<unknown>>()
      .mockResolvedValue({
        version: 1,
        storageKey: '018bcfe5-6800-7000-8000-000000000015',
        originalName: 'previous.pdf',
        mimeType: 'application/pdf',
      });
    const transaction = {
      fileEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
      customer: {
        update: jestApi
          .fn<() => Promise<{ eventSequence: number }>>()
          .mockResolvedValue({ eventSequence: 4 }),
      },
      domainOutboxEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      customerDocument: {
        findFirst: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: documentId,
          customerFileId: fileId,
          currentVersion: 2,
          customerFile: {
            customerId: '018bcfe5-6800-7000-8000-000000000016',
          },
        }),
      },
      documentVersion: { findUnique: documentVersionFindUnique },
      $transaction: jestApi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const read = jestApi
      .fn<(storageKey: string) => Promise<Buffer>>()
      .mockResolvedValue(Buffer.from('%PDF-'));
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read,
        remove: async () => undefined,
      } as DocumentStore,
    );

    await expect(
      service.getStaffDocumentContent(
        fileId,
        documentId,
        1,
        {
          identityId: '018bcfe5-6800-7000-8000-000000000017',
          sessionId: '018bcfe5-6800-7000-8000-000000000018',
          subjectType: 'STAFF',
          roles: ['OPERATIONS_ADMIN'],
          permissions: ['customer.document.read'],
        },
        'document-read-1',
      ),
    ).resolves.toMatchObject({
      mimeType: 'application/pdf',
      filename: 'previous.pdf',
      content: Buffer.from('%PDF-'),
    });

    expect(documentVersionFindUnique).toHaveBeenCalledWith({
      where: {
        customerDocumentId_version: {
          customerDocumentId: documentId,
          version: 1,
        },
      },
    });
    expect(transaction.fileEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          eventType: 'CUSTOMER_DOCUMENT_ACCESSED',
          visibility: 'STAFF',
          metadata: { documentId, version: 1 },
        }),
      }),
    );
    expect(read).toHaveBeenCalledWith('018bcfe5-6800-7000-8000-000000000015');
  });

  it('searches staff files by exact e-mail HMAC and returns a cursor page', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000024';
    const customerId = '018bcfe5-6800-7000-8000-000000000025';
    const contact = encryptContact(
      { email: 'customer@example.test', phone: '+237600000001' },
      identityId,
      config.piiEncryptionKey,
      config.piiHashKey,
    );
    const now = new Date();
    const makeFile = (id: string) => ({
      id,
      customerId,
      status: 'BROUILLON',
      catalogVersionId: null,
      profileCiphertext: null,
      profileIv: null,
      profileAuthTag: null,
      profileVersion: 0,
      version: 1,
      assignedTo: null,
      previousFileId: null,
      isCurrent: true,
      suspendedFromStatus: null,
      rejectionReasonCode: null,
      rejectionDetail: null,
      submittedAt: null,
      createdAt: now,
      updatedAt: now,
      catalogVersion: null,
      customer: {
        id: customerId,
        identityId,
        contactCiphertext: contact.ciphertext,
        contactIv: contact.iv,
        contactAuthTag: contact.authTag,
        emailSearchHash: contact.emailSearchHash,
        preferredLocale: 'fr',
      },
    });
    const findMany = jestApi
      .fn<() => Promise<unknown[]>>()
      .mockResolvedValue([
        makeFile('018bcfe5-6800-7000-8000-000000000026'),
        makeFile('018bcfe5-6800-7000-8000-000000000027'),
      ]);
    const service = new CustomerLifecycleService(
      {
        customerFile: { findMany },
        customerProviderLink: {
          findMany: jestApi
            .fn<() => Promise<unknown[]>>()
            .mockResolvedValue([]),
        },
      } as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    const page = await service.listFiles({
      limit: 1,
      search: 'customer@example.test',
    });

    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBe('018bcfe5-6800-7000-8000-000000000026');
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          customer: {
            emailSearchHash: contact.emailSearchHash,
          },
        }),
        take: 2,
      }),
    );
  });

  it('keeps a complement request open when requested optional fields are missing', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000031';
    const customerId = '018bcfe5-6800-7000-8000-000000000032';
    const fileId = '018bcfe5-6800-7000-8000-000000000033';
    const profile = encryptProfile(
      {},
      customerId,
      fileId,
      config.piiEncryptionKey,
    );
    const file = {
      id: fileId,
      customerId,
      status: 'INCOMPLET',
      catalogVersionId: '018bcfe5-6800-7000-8000-000000000034',
      profileCiphertext: profile.ciphertext,
      profileIv: profile.iv,
      profileAuthTag: profile.authTag,
      version: 3,
    };
    const complementRequestUpdateMany = jestApi
      .fn<() => Promise<unknown>>()
      .mockResolvedValue({});
    const transaction = {
      customerFile: {
        updateMany: jestApi
          .fn<() => Promise<{ count: number }>>()
          .mockResolvedValue({ count: 1 }),
      },
      complementRequest: { updateMany: complementRequestUpdateMany },
      fileEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
      customer: {
        update: jestApi
          .fn<() => Promise<{ eventSequence: number }>>()
          .mockResolvedValue({ eventSequence: 2 }),
      },
      domainOutboxEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      customer: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: customerId,
          identityId,
          files: [file],
        }),
      },
      catalogVersion: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          formFields: [
            {
              code: 'OPTIONAL_FIELD',
              type: 'TEXT',
              label: { fr: 'Champ', en: 'Field' },
              required: false,
              archived: false,
            },
          ],
          documentRequirements: [],
          rejectionReasons: [
            {
              code: 'OTHER',
              label: { fr: 'Autre', en: 'Other' },
              help: { fr: 'Autre', en: 'Other' },
              detailRequired: true,
            },
          ],
        }),
      },
      complementRequest: {
        findFirst: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          requestedItems: ['OPTIONAL_FIELD'],
        }),
      },
      $transaction: jestApi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    await expect(
      service.submit(identityId, 'complement-submit-1'),
    ).resolves.toEqual({
      status: 'INCOMPLET',
      missingItems: ['OPTIONAL_FIELD'],
    });
    expect(complementRequestUpdateMany).not.toHaveBeenCalled();
  });

  it('allows only missing fields to be corrected after an initial incomplete submission', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000051';
    const customerId = '018bcfe5-6800-7000-8000-000000000052';
    const fileId = '018bcfe5-6800-7000-8000-000000000053';
    const profile = encryptProfile(
      {},
      customerId,
      fileId,
      config.piiEncryptionKey,
    );
    const file = {
      id: fileId,
      customerId,
      status: 'INCOMPLET',
      catalogVersionId: '018bcfe5-6800-7000-8000-000000000054',
      profileCiphertext: profile.ciphertext,
      profileIv: profile.iv,
      profileAuthTag: profile.authTag,
      profileVersion: 0,
      version: 3,
    };
    const updateMany = jestApi
      .fn<() => Promise<{ count: number }>>()
      .mockResolvedValue({ count: 1 });
    const transaction = {
      customerFile: { updateMany },
      fileEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      customer: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: customerId,
          identityId,
          files: [file],
        }),
      },
      catalogVersion: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          formFields: [
            {
              code: 'MISSING_FIELD',
              type: 'TEXT',
              label: { fr: 'Manquant', en: 'Missing' },
              required: true,
              archived: false,
            },
            {
              code: 'OPTIONAL_FIELD',
              type: 'TEXT',
              label: { fr: 'Optionnel', en: 'Optional' },
              required: false,
              archived: false,
            },
          ],
          documentRequirements: [],
          rejectionReasons: [
            {
              code: 'OTHER',
              label: { fr: 'Autre', en: 'Other' },
              help: { fr: 'Autre', en: 'Other' },
              detailRequired: true,
            },
          ],
        }),
      },
      complementRequest: {
        findFirst: jestApi.fn<() => Promise<null>>().mockResolvedValue(null),
      },
      customerDocument: {
        findMany: jestApi.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
      },
      $transaction: jestApi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    await expect(
      service.updateProfile(identityId, {
        expectedVersion: 0,
        values: { MISSING_FIELD: 'Provided' },
      }),
    ).resolves.toEqual({ profileVersion: 1 });
    await expect(
      service.updateProfile(identityId, {
        expectedVersion: 1,
        values: { OPTIONAL_FIELD: 'Not missing' },
      }),
    ).rejects.toThrow(
      'Only missing or requested profile fields may be changed.',
    );
    expect(updateMany).toHaveBeenCalledTimes(1);
  });

  it('drops archived fields when carrying a rejected profile into a new application', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000041';
    const customerId = '018bcfe5-6800-7000-8000-000000000042';
    const previousFileId = '018bcfe5-6800-7000-8000-000000000043';
    const previousProfile = encryptProfile(
      { ACTIVE_FIELD: 'Keep me', ARCHIVED_FIELD: 'Do not copy' },
      customerId,
      previousFileId,
      config.piiEncryptionKey,
    );
    const previousFile = {
      id: previousFileId,
      customerId,
      status: 'REJETE',
      catalogVersionId: '018bcfe5-6800-7000-8000-000000000044',
      profileCiphertext: previousProfile.ciphertext,
      profileIv: previousProfile.iv,
      profileAuthTag: previousProfile.authTag,
      version: 4,
      isCurrent: true,
    };
    const customerFileCreate = jestApi
      .fn<(input: { data: Record<string, unknown> }) => Promise<unknown>>()
      .mockResolvedValue({});
    const transaction = {
      customerFile: {
        updateMany: jestApi
          .fn<() => Promise<{ count: number }>>()
          .mockResolvedValue({ count: 1 }),
        create: customerFileCreate,
      },
      fileEvent: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      customer: {
        findUnique: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: customerId,
          identityId,
          files: [previousFile],
        }),
      },
      customerFile: {
        count: jestApi.fn<() => Promise<number>>().mockResolvedValue(0),
      },
      catalogVersion: {
        findFirst: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({
          id: '018bcfe5-6800-7000-8000-000000000045',
          formFields: [
            {
              code: 'ACTIVE_FIELD',
              type: 'TEXT',
              label: { fr: 'Champ actif', en: 'Active field' },
              required: false,
              archived: false,
            },
            {
              code: 'ARCHIVED_FIELD',
              type: 'TEXT',
              label: { fr: 'Ancien champ', en: 'Archived field' },
              required: false,
              archived: true,
            },
          ],
          documentRequirements: [],
          rejectionReasons: [
            {
              code: 'OTHER',
              label: { fr: 'Autre', en: 'Other' },
              help: { fr: 'Autre', en: 'Other' },
              detailRequired: true,
            },
          ],
        }),
      },
      $transaction: jestApi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const service = new CustomerLifecycleService(
      prisma as unknown as PrismaService,
      config,
      { assertEligible: async () => undefined } as ClosureEligibility,
      {
        write: async () => undefined,
        read: async () => Buffer.alloc(0),
        remove: async () => undefined,
      } as DocumentStore,
    );

    const result = await service.reapply(identityId);
    const createdData = customerFileCreate.mock.calls[0][0].data;
    expect(
      decryptProfile(
        {
          ciphertext: createdData.profileCiphertext as string,
          iv: createdData.profileIv as string,
          authTag: createdData.profileAuthTag as string,
        },
        customerId,
        result.fileId,
        config.piiEncryptionKey,
      ),
    ).toEqual({ ACTIVE_FIELD: 'Keep me' });
  });
});
