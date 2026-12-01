import { jest as jestApi } from '@jest/globals';
import { PrismaService } from '../database/prisma.service';
import { seedInitialCustomerCatalogDraft } from './initial-customer-catalog';

describe('seedInitialCustomerCatalogDraft', () => {
  it('creates an initial draft with the approved basic required fields and no documents', async () => {
    const createdBy = '018bcfe5-6800-7000-8000-000000000002';
    const findFirst = jestApi.fn<() => Promise<null>>().mockResolvedValue(null);
    const createMany = jestApi
      .fn<() => Promise<{ count: number }>>()
      .mockResolvedValue({ count: 1 });
    const prisma = {
      catalogVersion: { findFirst, createMany },
    } as unknown as PrismaService;

    const result = await seedInitialCustomerCatalogDraft(prisma, createdBy);

    expect(result).toMatchObject({
      created: true,
      catalog: { version: 1, status: 'DRAFT' },
    });
    expect(createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          version: 1,
          status: 'DRAFT',
          createdBy,
          documentRequirements: [],
          formFields: [
            expect.objectContaining({
              code: 'FULL_NAME',
              type: 'TEXT',
              required: true,
            }),
            expect.objectContaining({
              code: 'DATE_OF_BIRTH',
              type: 'DATE',
              required: true,
            }),
            expect.objectContaining({
              code: 'ID_NUMBER',
              type: 'TEXT',
              required: true,
            }),
          ],
        }),
      ],
      skipDuplicates: true,
    });
  });

  it('does not overwrite a catalog version that already exists', async () => {
    const existing = {
      id: '018bcfe5-6800-7000-8000-000000000003',
      version: 2,
      status: 'PUBLISHED' as const,
    };
    const findFirst = jestApi
      .fn<() => Promise<typeof existing>>()
      .mockResolvedValue(existing);
    const createMany = jestApi.fn<() => Promise<{ count: number }>>();
    const prisma = {
      catalogVersion: { findFirst, createMany },
    } as unknown as PrismaService;

    await expect(
      seedInitialCustomerCatalogDraft(
        prisma,
        '018bcfe5-6800-7000-8000-000000000002',
      ),
    ).resolves.toEqual({ created: false, catalog: existing });
    expect(createMany).not.toHaveBeenCalled();
  });

  it('treats a concurrent first seed as an idempotent no-op', async () => {
    const existing = {
      id: '018bcfe5-6800-7000-8000-000000000003',
      version: 1,
      status: 'DRAFT' as const,
    };
    const findFirst = jestApi
      .fn<() => Promise<typeof existing | null>>()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(existing);
    const createMany = jestApi
      .fn<() => Promise<{ count: number }>>()
      .mockResolvedValue({ count: 0 });
    const prisma = {
      catalogVersion: { findFirst, createMany },
    } as unknown as PrismaService;

    await expect(
      seedInitialCustomerCatalogDraft(
        prisma,
        '018bcfe5-6800-7000-8000-000000000002',
      ),
    ).resolves.toEqual({ created: false, catalog: existing });
  });
});
