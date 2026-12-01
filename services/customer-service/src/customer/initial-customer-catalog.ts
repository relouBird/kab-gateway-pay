import { createUuidV7 } from '../common/uuid-v7';
import { PrismaService } from '../database/prisma.service';
import {
  catalogJsonInput,
  defaultCustomerRejectionReasons,
  INITIAL_CUSTOMER_CATALOG_DOCUMENTS,
  INITIAL_CUSTOMER_CATALOG_FIELDS,
} from './customer-catalog.defaults';

export interface InitialCatalogSeedResult {
  created: boolean;
  catalog: {
    id: string;
    version: number;
    status: 'DRAFT' | 'PUBLISHED';
  };
}

export async function seedInitialCustomerCatalogDraft(
  prisma: PrismaService,
  createdBy: string,
): Promise<InitialCatalogSeedResult> {
  const existing = await findLatestCatalog(prisma);
  if (existing) {
    return { created: false, catalog: existing };
  }

  const id = createUuidV7();
  const inserted = await prisma.catalogVersion.createMany({
    data: [
      {
        id,
        version: 1,
        status: 'DRAFT',
        formFields: catalogJsonInput(INITIAL_CUSTOMER_CATALOG_FIELDS),
        documentRequirements: catalogJsonInput(
          INITIAL_CUSTOMER_CATALOG_DOCUMENTS,
        ),
        rejectionReasons: defaultCustomerRejectionReasons(),
        createdBy,
      },
    ],
    skipDuplicates: true,
  });

  if (inserted.count === 1) {
    return {
      created: true,
      catalog: { id, version: 1, status: 'DRAFT' },
    };
  }

  const concurrentSeed = await findLatestCatalog(prisma);
  if (!concurrentSeed) {
    throw new Error(
      'Initial customer catalog was not inserted and no existing version was found.',
    );
  }
  return { created: false, catalog: concurrentSeed };
}

async function findLatestCatalog(
  prisma: PrismaService,
): Promise<InitialCatalogSeedResult['catalog'] | null> {
  return prisma.catalogVersion.findFirst({
    orderBy: { version: 'desc' },
    select: { id: true, version: true, status: true },
  });
}
