import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthContext } from '@kgpay/auth-guard';
import { Prisma } from '../generated/prisma/client';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { PrismaService } from '../database/prisma.service';
import { consumeCustomerStepUp } from '../security/step-up';
import { createUuidV7 } from '../common/uuid-v7';
import { parseCatalog } from './catalog-validation';

const initialReasons = [
  [
    'REQUIRED_DOCUMENT_MISSING',
    'Document requis manquant',
    'Required document missing',
  ],
  ['DOCUMENT_UNREADABLE', 'Document illisible', 'Document unreadable'],
  ['DOCUMENT_EXPIRED', 'Document expiré', 'Document expired'],
  ['INFORMATION_MISMATCH', 'Informations incohérentes', 'Information mismatch'],
  ['OTHER', 'Autre motif', 'Other reason'],
] as const;

@Injectable()
export class CustomerCatalogService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  listVersions(): Promise<unknown[]> {
    return this.prisma.catalogVersion.findMany({
      orderBy: { version: 'desc' },
      select: {
        id: true,
        version: true,
        status: true,
        createdBy: true,
        publishedBy: true,
        publishedAt: true,
        createdAt: true,
      },
    });
  }

  async getVersion(versionId: string): Promise<unknown> {
    const catalog = await this.prisma.catalogVersion.findUnique({
      where: { id: versionId },
    });
    if (!catalog) {
      throw new NotFoundException('Customer catalog version not found.');
    }
    return catalog;
  }

  async createDraft(auth: AuthContext): Promise<unknown> {
    const latest = await this.prisma.catalogVersion.findFirst({
      orderBy: { version: 'desc' },
    });
    const version = (latest?.version ?? 0) + 1;
    return this.prisma.catalogVersion.create({
      data: {
        id: createUuidV7(),
        version,
        status: 'DRAFT',
        formFields: latest?.formFields ?? [],
        documentRequirements: latest?.documentRequirements ?? [],
        rejectionReasons: latest?.rejectionReasons ?? defaultReasons(),
        createdBy: auth.identityId,
      },
    });
  }

  async updateDraft(
    versionId: string,
    input: {
      formFields: unknown;
      documentRequirements: unknown;
      rejectionReasons: unknown;
    },
  ): Promise<unknown> {
    const draft = await this.prisma.catalogVersion.findUnique({
      where: { id: versionId },
    });
    if (!draft) {
      throw new NotFoundException('Customer catalog version not found.');
    }
    if (draft.status !== 'DRAFT') {
      throw new ConflictException('Published catalog versions are immutable.');
    }
    let parsed: ReturnType<typeof parseCatalog>;
    try {
      parsed = parseCatalog(
        input.formFields,
        input.documentRequirements,
        input.rejectionReasons,
      );
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid catalog.',
      );
    }

    const previousPublished = await this.prisma.catalogVersion.findFirst({
      where: { status: 'PUBLISHED' },
      orderBy: { version: 'desc' },
    });
    if (previousPublished) {
      const { fields: previousFields } = parseCatalog(
        previousPublished.formFields,
        previousPublished.documentRequirements,
        previousPublished.rejectionReasons,
      );
      const nextByCode = new Map(
        parsed.fields.map((field) => [field.code, field]),
      );
      for (const previousField of previousFields) {
        const nextField = nextByCode.get(previousField.code);
        if (!nextField || nextField.type !== previousField.type) {
          throw new BadRequestException(
            `Published field "${previousField.code}" must be retained with its type; archive it instead.`,
          );
        }
      }
    }

    const updated = await this.prisma.catalogVersion.updateMany({
      where: { id: versionId, status: 'DRAFT' },
      data: {
        formFields: jsonInput(parsed.fields),
        documentRequirements: jsonInput(parsed.documents),
        rejectionReasons: jsonInput(parsed.reasons),
      },
    });
    if (updated.count !== 1) {
      throw new ConflictException('The catalog draft changed; reload it.');
    }
    return this.getVersion(versionId);
  }

  async publish(
    versionId: string,
    auth: AuthContext,
    stepUp: string | undefined,
  ): Promise<{ id: string; version: number; status: 'PUBLISHED' }> {
    return this.prisma.$transaction(async (transaction) => {
      await consumeCustomerStepUp(transaction, stepUp, auth, this.config);
      const draft = await transaction.catalogVersion.findUnique({
        where: { id: versionId },
      });
      if (!draft || draft.status !== 'DRAFT') {
        throw new ConflictException('Only a draft catalog can be published.');
      }
      const latestVersion = await transaction.catalogVersion.findFirst({
        orderBy: { version: 'desc' },
        select: { version: true },
      });
      const alreadyPublished = await transaction.catalogVersion.findFirst({
        where: { status: 'PUBLISHED' },
        orderBy: { version: 'desc' },
        select: { version: true },
      });
      if (
        latestVersion?.version !== draft.version ||
        (alreadyPublished && draft.version <= alreadyPublished.version)
      ) {
        throw new ConflictException(
          'Only the latest catalog draft can be published.',
        );
      }
      const updated = await transaction.catalogVersion.updateMany({
        where: { id: draft.id, status: 'DRAFT' },
        data: {
          status: 'PUBLISHED',
          publishedBy: auth.identityId,
          publishedAt: new Date(),
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException('The catalog draft changed; reload it.');
      }
      if (!alreadyPublished) {
        await transaction.customerFile.updateMany({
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
      }
      return {
        id: draft.id,
        version: draft.version,
        status: 'PUBLISHED',
      };
    });
  }
}

function defaultReasons(): Prisma.InputJsonValue {
  return initialReasons.map(([code, fr, en]) => ({
    code,
    label: { fr, en },
    help: { fr, en },
    detailRequired: code === 'OTHER',
  }));
}

function jsonInput(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
