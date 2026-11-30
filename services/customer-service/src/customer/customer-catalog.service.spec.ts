import { createHmac } from 'node:crypto';
import { jest as jestApi } from '@jest/globals';
import { PrismaService } from '../database/prisma.service';
import type { CustomerConfig } from '../config/customer.config';
import { CustomerCatalogService } from './customer-catalog.service';

describe('CustomerCatalogService', () => {
  it('attaches unversioned draft files to the first published catalog', async () => {
    const identityId = '018bcfe5-6800-7000-8000-000000000002';
    const sessionId = '018bcfe5-6800-7000-8000-000000000003';
    const config = {
      nodeEnv: 'test',
      logLevel: 'error',
      databaseUrl: 'postgresql://localhost/kgpay_customer',
      port: 3001,
      corsOrigins: [],
      eventHmacSecret: Buffer.alloc(32, 1),
      authIssuer: 'https://auth.example.test',
      authAudience: 'kgpay-services',
      jwtVerificationSecrets: ['A'.repeat(64)],
      maxReapplications: 3,
      documentStorageDirectory: 'C:\\kgpay-private\\customer-documents',
      syntheticDocumentUploadsEnabled: false,
      piiEncryptionKey: Buffer.alloc(32, 2),
      piiHashKey: Buffer.alloc(32, 3),
      eventSignatureToleranceSeconds: 300,
      smtpHost: '127.0.0.1',
      smtpPort: 1025,
      smtpSecure: false,
      smtpRequireTls: false,
      smtpFrom: 'no-reply@kgpay.local',
    } as CustomerConfig;
    const draft = {
      id: '018bcfe5-6800-7000-8000-000000000001',
      version: 1,
      status: 'DRAFT',
    };
    const updateMany = jestApi
      .fn<() => Promise<{ count: number }>>()
      .mockResolvedValue({ count: 1 });
    const attachUnversionedFiles = jestApi
      .fn<() => Promise<{ count: number }>>()
      .mockResolvedValue({ count: 2 });
    const transaction = {
      catalogVersion: {
        findUnique: jestApi
          .fn<() => Promise<typeof draft | null>>()
          .mockResolvedValue(draft),
        findFirst: jestApi
          .fn<() => Promise<{ version: number } | null>>()
          .mockResolvedValueOnce({ version: 1 })
          .mockResolvedValueOnce(null),
        updateMany,
      },
      customerFile: { updateMany: attachUnversionedFiles },
      stepUpUse: {
        create: jestApi.fn<() => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jestApi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const service = new CustomerCatalogService(
      prisma as unknown as PrismaService,
      config,
    );
    const token = createStepUpProof(identityId, sessionId, config);

    await expect(
      service.publish(
        draft.id,
        {
          identityId,
          sessionId,
          subjectType: 'STAFF',
          roles: ['CONFIGURATION_ADMIN'],
          permissions: ['customer.catalog.publish'],
        },
        token,
      ),
    ).resolves.toEqual({
      id: draft.id,
      version: 1,
      status: 'PUBLISHED',
    });

    expect(attachUnversionedFiles).toHaveBeenCalledWith({
      where: {
        catalogVersionId: null,
        isCurrent: true,
        status: 'BROUILLON',
      },
      data: {
        catalogVersionId: draft.id,
        version: { increment: 1 },
      },
    });
  });

  function createStepUpProof(
    identityId: string,
    sessionId: string,
    config: CustomerConfig,
  ): string {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(
      JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
    ).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        iss: config.authIssuer,
        aud: config.authAudience,
        sub: identityId,
        sid: sessionId,
        act: 'customer-decision',
        typ: 'stepup',
        jti: '018bcfe5-6800-7000-8000-000000000006',
        iat: now,
        exp: now + 60,
      }),
    ).toString('base64url');
    const signingInput = `${header}.${payload}`;
    const signature = createHmac('sha256', config.jwtVerificationSecrets[0])
      .update(signingInput)
      .digest('base64url');
    return `${signingInput}.${signature}`;
  }
});
