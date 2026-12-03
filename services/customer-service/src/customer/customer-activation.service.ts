import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AuthContext } from '@kgpay/auth-guard';
import type {
  CustomerActivationProgress,
  CustomerActivationResponse,
  CustomerActivationStatus,
  CustomerMethodActivation,
} from '@kgpay/contracts';
import { Prisma } from '../generated/prisma/client';
import {
  CUSTOMER_CONFIG,
  type CustomerConfig,
} from '../config/customer.config';
import { PrismaService } from '../database/prisma.service';
import { appendCustomerEvent } from '../events/domain-outbox';
import { createUuidV7 } from '../common/uuid-v7';
import { consumeCustomerStepUp } from '../security/step-up';
import { createCustomerActivationProgress } from './customer-activation-progress';
import { PartnerCatalogProjectionService } from './partner-catalog-projection.service';

type CustomerProgressInput = {
  customerId: string;
  fileStatus: string;
};

@Injectable()
export class CustomerActivationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: PartnerCatalogProjectionService,
    @Inject(CUSTOMER_CONFIG) private readonly config: CustomerConfig,
  ) {}

  listAvailableMethods(): Promise<unknown[]> {
    return this.catalog.listAvailableMethods();
  }

  async getForIdentity(
    identityId: string,
  ): Promise<CustomerActivationResponse> {
    const customer = await this.prisma.customer.findUnique({
      where: { identityId },
      select: {
        id: true,
        files: {
          where: { isCurrent: true },
          take: 1,
          select: { status: true },
        },
      },
    });
    if (!customer) {
      return emptyActivationResponse('EN_PREPARATION');
    }
    return this.getForCustomer(
      customer.id,
      customer.files[0]?.status ?? 'EN_PREPARATION',
    );
  }

  async getForCustomer(
    customerId: string,
    knownFileStatus?: string,
  ): Promise<CustomerActivationResponse> {
    assertUuid(customerId, 'customerId');
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: {
        id: true,
        files: {
          where: { isCurrent: true },
          take: 1,
          select: { status: true },
        },
      },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found.');
    }
    const fileStatus =
      knownFileStatus ?? customer.files[0]?.status ?? 'EN_PREPARATION';
    const activations = await this.prisma.customerActivationRequest.findMany({
      where: { providerLink: { customerId } },
      include: { providerLink: { select: { partnerCode: true } } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const projectedMethods = activations.length
      ? await this.prisma.partnerCatalogProjectedMethod.findMany({
          where: {
            OR: activations.map((activation) => ({
              partnerCode: activation.providerLink.partnerCode,
              methodCode: activation.methodCode,
            })),
          },
        })
      : [];
    const projectionByKey = new Map(
      projectedMethods.map((method) => [
        projectionKey(method.partnerCode, method.methodCode),
        method,
      ]),
    );
    const items = activations.map((activation) =>
      toMethodActivation(activation, projectionByKey),
    );
    const activeMethods = items.filter(
      (activation) => activation.status === 'ACTIVE',
    ).length;
    return {
      progress: createCustomerActivationProgress(
        fileStatus,
        items.length,
        activeMethods,
      ),
      items,
    };
  }

  async getProgressForCustomers(
    customers: CustomerProgressInput[],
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
    const counts = new Map<string, { configured: number; active: number }>(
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
        const count = counts.get(customerId) ?? { configured: 0, active: 0 };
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

  async getProgressForCustomer(
    customerId: string,
    fileStatus: string,
  ): Promise<CustomerActivationProgress> {
    const progress = await this.getProgressForCustomers([
      { customerId, fileStatus },
    ]);
    const result = progress.get(customerId);
    if (!result) {
      throw new Error('Customer activation progress was not calculated.');
    }
    return result;
  }

  async createForCustomer(
    customerId: string,
    input: { partnerCode: string; methodCode: string },
    auth: AuthContext,
    correlationId: string,
  ): Promise<CustomerMethodActivation> {
    assertUuid(customerId, 'customerId');
    let activationId = '';
    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT pg_advisory_xact_lock(
          hashtext(${`${customerId}:${input.partnerCode}:${input.methodCode}`})
        )::text
      `;
      const customer = await transaction.customer.findUnique({
        where: { id: customerId },
        select: { id: true },
      });
      if (!customer) throw new NotFoundException('Customer not found.');

      const existingLink = await transaction.customerProviderLink.findUnique({
        where: {
          customerId_partnerCode: {
            customerId,
            partnerCode: input.partnerCode,
          },
        },
        select: { id: true },
      });
      if (existingLink) {
        const existing = await transaction.customerActivationRequest.findUnique(
          {
            where: {
              providerLinkId_methodCode: {
                providerLinkId: existingLink.id,
                methodCode: input.methodCode,
              },
            },
            select: { id: true },
          },
        );
        if (existing) {
          activationId = existing.id;
          return;
        }
      }

      const projectionState =
        await transaction.partnerCatalogProjectionState.findUnique({
          where: { id: 'current' },
          select: { id: true },
        });
      if (!projectionState) {
        throw new ServiceUnavailableException(
          'Partner catalog projection is not initialized.',
        );
      }
      const method = await transaction.partnerCatalogProjectedMethod.findUnique(
        {
          where: {
            partnerCode_methodCode: {
              partnerCode: input.partnerCode,
              methodCode: input.methodCode,
            },
          },
          select: { partnerStatus: true, methodStatus: true },
        },
      );
      if (
        !method ||
        method.partnerStatus !== 'ACTIF' ||
        method.methodStatus !== 'ACTIVE'
      ) {
        throw new ConflictException(
          'The partner method is not active in the current catalog.',
        );
      }
      const link =
        existingLink ??
        (await transaction.customerProviderLink.create({
          data: {
            id: createUuidV7(),
            customerId,
            partnerCode: input.partnerCode,
            createdBy: auth.identityId,
          },
          select: { id: true },
        }));
      const activation = await transaction.customerActivationRequest.create({
        data: {
          id: createUuidV7(),
          providerLinkId: link.id,
          methodCode: input.methodCode,
          status: 'EN_COURS',
          createdBy: auth.identityId,
          updatedBy: auth.identityId,
        },
        select: { id: true },
      });
      activationId = activation.id;
      await transaction.customerActivationHistory.create({
        data: {
          id: createUuidV7(),
          activationRequestId: activation.id,
          actorId: auth.identityId,
          toStatus: 'EN_COURS',
        },
      });
      await appendCustomerEvent(transaction, {
        customerId,
        eventName: 'ActivationReviewStarted',
        correlationId,
        payload: {
          customerId,
          activationId: activation.id,
          partnerCode: input.partnerCode,
          methodCode: input.methodCode,
          status: 'EN_COURS',
          activationVersion: 1,
        },
      });
    });

    if (!activationId) {
      throw new Error('Customer activation id was not assigned.');
    }
    const response = await this.getForCustomer(customerId);
    const created = response.items.find((item) => item.id === activationId);
    if (!created) {
      throw new ConflictException('Customer activation could not be loaded.');
    }
    return created;
  }

  async updateStatus(
    customerId: string,
    activationId: string,
    input: { status: CustomerActivationStatus; expectedVersion: number },
    auth: AuthContext,
    stepUp: string | undefined,
    correlationId: string,
  ): Promise<CustomerMethodActivation> {
    assertUuid(customerId, 'customerId');
    assertUuid(activationId, 'activationId');
    const current = await this.prisma.customerActivationRequest.findFirst({
      where: { id: activationId, providerLink: { customerId } },
      include: {
        providerLink: { select: { customerId: true, partnerCode: true } },
      },
    });
    if (!current) throw new NotFoundException('Customer activation not found.');
    if (current.status === input.status) {
      return this.getActivationItem(customerId, activationId);
    }
    if (current.version !== input.expectedVersion) {
      throw new ConflictException(
        'The customer activation changed; reload before deciding.',
      );
    }
    if (!isAllowedTransition(current.status, input.status)) {
      throw new ConflictException(
        'This customer activation transition is not allowed.',
      );
    }

    await this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${activationId}))::text
      `;
      const latest = await transaction.customerActivationRequest.findFirst({
        where: { id: activationId, providerLink: { customerId } },
        include: {
          providerLink: { select: { customerId: true, partnerCode: true } },
        },
      });
      if (!latest)
        throw new NotFoundException('Customer activation not found.');
      if (latest.status === input.status) return;
      if (
        latest.version !== input.expectedVersion ||
        !isAllowedTransition(latest.status, input.status)
      ) {
        throw new ConflictException(
          'The customer activation changed; reload before deciding.',
        );
      }
      if (input.status === 'ACTIVE') {
        const method =
          await transaction.partnerCatalogProjectedMethod.findUnique({
            where: {
              partnerCode_methodCode: {
                partnerCode: latest.providerLink.partnerCode,
                methodCode: latest.methodCode,
              },
            },
            select: { partnerStatus: true, methodStatus: true },
          });
        if (
          !method ||
          method.partnerStatus !== 'ACTIF' ||
          method.methodStatus !== 'ACTIVE'
        ) {
          throw new ConflictException(
            'The partner method is not active in the current catalog.',
          );
        }
      }

      await consumeCustomerStepUp(transaction, stepUp, auth, this.config);
      const nextVersion = latest.version + 1;
      const changed = await transaction.customerActivationRequest.updateMany({
        where: {
          id: latest.id,
          status: latest.status,
          version: latest.version,
        },
        data: {
          status: input.status,
          version: { increment: 1 },
          updatedBy: auth.identityId,
        },
      });
      if (changed.count !== 1) {
        throw new ConflictException(
          'The customer activation changed; reload before deciding.',
        );
      }
      await transaction.customerActivationHistory.create({
        data: {
          id: createUuidV7(),
          activationRequestId: latest.id,
          actorId: auth.identityId,
          fromStatus: latest.status,
          toStatus: input.status,
        },
      });
      const eventName =
        input.status === 'ACTIVE'
          ? 'ActivationGranted'
          : input.status === 'REFUSEE'
            ? 'ActivationRejected'
            : 'ActivationSuspended';
      await appendCustomerEvent(transaction, {
        customerId,
        eventName,
        correlationId,
        payload: {
          customerId,
          activationId: latest.id,
          partnerCode: latest.providerLink.partnerCode,
          methodCode: latest.methodCode,
          status: input.status,
          activationVersion: nextVersion,
        },
      });
    });

    return this.getActivationItem(customerId, activationId);
  }

  private async getActivationItem(
    customerId: string,
    activationId: string,
  ): Promise<CustomerMethodActivation> {
    const response = await this.getForCustomer(customerId);
    const item = response.items.find(
      (candidate) => candidate.id === activationId,
    );
    if (!item) throw new NotFoundException('Customer activation not found.');
    return item;
  }
}

function toMethodActivation(
  activation: Prisma.CustomerActivationRequestGetPayload<{
    include: { providerLink: { select: { partnerCode: true } } };
  }>,
  projectionByKey: Map<
    string,
    {
      partnerNameFr: string;
      partnerNameEn: string;
      partnerStatus: string;
      methodNameFr: string;
      methodNameEn: string;
      methodStatus: string;
      countryCodes: string[];
      currencyCodes: string[];
      environments: string[];
      imageId: string | null;
      imageUrl: string | null;
    }
  >,
): CustomerMethodActivation {
  const partnerCode = activation.providerLink.partnerCode;
  const projection = projectionByKey.get(
    projectionKey(partnerCode, activation.methodCode),
  );
  return {
    id: activation.id,
    partnerCode,
    partnerNameFr: projection?.partnerNameFr ?? null,
    partnerNameEn: projection?.partnerNameEn ?? null,
    partnerStatus: projection?.partnerStatus ?? null,
    methodCode: activation.methodCode,
    methodNameFr: projection?.methodNameFr ?? null,
    methodNameEn: projection?.methodNameEn ?? null,
    methodStatus: projection?.methodStatus ?? null,
    countryCodes: projection?.countryCodes ?? [],
    currencyCodes: projection?.currencyCodes ?? [],
    environments: projection?.environments ?? [],
    imageId: projection?.imageId ?? null,
    imageUrl: projection?.imageUrl ?? null,
    status: activation.status,
    version: activation.version,
    createdAt: activation.createdAt.toISOString(),
    updatedAt: activation.updatedAt.toISOString(),
  };
}

function projectionKey(partnerCode: string, methodCode: string): string {
  return JSON.stringify([partnerCode, methodCode]);
}

function emptyActivationResponse(
  globalStatus: string,
): CustomerActivationResponse {
  return {
    progress: {
      globalStatus,
      activeMethods: 0,
      configuredMethods: 0,
      progressPercent: 0,
    },
    items: [],
  };
}

function isAllowedTransition(
  current: CustomerActivationStatus,
  next: CustomerActivationStatus,
): boolean {
  return (
    (current === 'EN_COURS' && ['ACTIVE', 'REFUSEE'].includes(next)) ||
    (current === 'ACTIVE' && next === 'SUSPENDUE') ||
    (current === 'SUSPENDUE' && next === 'ACTIVE')
  );
}

function assertUuid(value: string, name: string): void {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    throw new BadRequestException(`${name} must be a valid UUID.`);
  }
}
