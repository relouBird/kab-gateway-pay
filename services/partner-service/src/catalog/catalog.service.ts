import {
  BadRequestException,
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { AuthContext } from "@kgpay/auth-guard";
import {
  CATALOG_PUBLICATION_ACTION,
  CATALOG_SUSPENSION_ACTION,
  type CatalogDraftInput,
  type PublishedCatalogVersionPage,
  type CreateCatalogDraftRequest,
  type EmergencySuspensionRequest,
  type PartnerContactInput,
  type PartnerInput,
  type PartnerStatus,
  type PaymentMethodInput,
  type PaymentMethodStatus,
  type PublicationApprovalRequest,
  type PublicationRequest,
} from "@kgpay/contracts";
import { Prisma } from "../generated/prisma/client";
import { PARTNER_CONFIG, type PartnerConfig } from "../config/partner.config";
import { PrismaService } from "../database/prisma.service";
import { appendPartnerEvent } from "../events/domain-outbox";
import { createUuidV7 } from "../common/uuid-v7";
import { decryptContacts, encryptContacts } from "../security/contact-crypto";
import { consumeStepUp } from "../security/step-up";
import {
  assertMethodTransition,
  assertDistinctApprover,
  assertPartnerTransition,
  contractIsCurrent,
  validateCatalogDraft,
} from "./catalog.rules";

const CATALOG_STATE_ID = "main";
const INITIAL_CATALOG_BOOTSTRAP_LOCK_NAMESPACE = 32003;
const INITIAL_CATALOG_BOOTSTRAP_LOCK_ID = 1;
const CATALOG_VERSION_INCLUDE = {
  countries: { orderBy: { code: "asc" as const } },
  currencies: { orderBy: { code: "asc" as const } },
  partners: {
    orderBy: { code: "asc" as const },
    include: {
      contracts: { orderBy: { validFrom: "asc" as const } },
      methods: {
        orderBy: { code: "asc" as const },
        include: {
          capabilities: {
            orderBy: { code: "asc" as const },
            include: { limits: { orderBy: { validFrom: "asc" as const } } },
          },
        },
      },
    },
  },
} satisfies Prisma.CatalogVersionInclude;

const SERIALIZABLE_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
};
const DEMO_MOBILE_MONEY_XAF_TEMPLATE: CatalogDraftInput = {
  revision: 0,
  countries: [{ code: "CM", isOpen: true }],
  currencies: [{ code: "XAF", isOpen: true }],
  partners: [
    {
      code: "BETTERPAY_DEMO",
      type: "PROVIDER",
      nameFr: "BetterPay (demo fictive)",
      nameEn: "BetterPay (fictional demo)",
      countryCode: "CM",
      status: "BROUILLON",
      contacts: [],
      contracts: [],
      methods: [
        {
          code: "DEMO_MOBILE_MONEY_XAF",
          type: "MOBILE_MONEY",
          nameFr: "Mobile Money de démonstration",
          nameEn: "Demonstration Mobile Money",
          status: "BROUILLON",
          countryCodes: ["CM"],
          currencyCodes: ["XAF"],
          channels: [],
          customerProfiles: [],
          environments: [],
          imageId: null,
          restrictions: null,
          capabilities: [
            {
              code: "COLLECTION",
              supported: false,
              supportsPartial: false,
              limits: [],
            },
          ],
        },
      ],
    },
  ],
};

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PARTNER_CONFIG) private readonly config: PartnerConfig,
  ) {}

  async bootstrapInitialDemoDraft(actorId: string): Promise<{
    created: boolean;
    catalog: {
      id: string;
      status: "DRAFT" | "PUBLISHED";
      version: number | null;
    };
  }> {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT pg_advisory_xact_lock(${INITIAL_CATALOG_BOOTSTRAP_LOCK_NAMESPACE}, ${INITIAL_CATALOG_BOOTSTRAP_LOCK_ID})::text
      `;
      const existing = await transaction.catalogVersion.findFirst({
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, status: true, version: true },
      });
      if (existing) return { created: false, catalog: existing };

      const id = createUuidV7();
      const catalog = await transaction.catalogVersion.create({
        data: {
          id,
          status: "DRAFT",
          revision: 0,
          createdBy: actorId,
        },
        select: { id: true, status: true, version: true },
      });
      await this.writeDraftContents(
        transaction,
        id,
        DEMO_MOBILE_MONEY_XAF_TEMPLATE,
      );
      await transaction.catalogHistory.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: id,
          actorId,
          action: "DRAFT_CREATED",
          entityType: "CATALOG_VERSION",
          changes: { template: "DEMO_MOBILE_MONEY_XAF", bootstrap: true },
        },
      });
      return { created: true, catalog };
    });
  }

  async getActive(): Promise<Record<string, unknown>> {
    const state = await this.prisma.catalogState.findUnique({
      where: { id: CATALOG_STATE_ID },
    });
    if (!state) {
      throw new Error(
        "Catalog state is missing; apply partner-service migrations.",
      );
    }
    if (!state.activeVersionId) {
      return {
        status: "UNINITIALIZED",
        catalogVersion: state.currentVersion,
        countries: [],
        currencies: [],
        partners: [],
      };
    }
    const version = await this.prisma.catalogVersion.findUnique({
      where: { id: state.activeVersionId },
      include: CATALOG_VERSION_INCLUDE,
    });
    if (
      !version ||
      version.status !== "PUBLISHED" ||
      version.version === null
    ) {
      throw new Error("Active catalog pointer is inconsistent.");
    }
    return this.toSnapshot(version);
  }

  async getMatrix(): Promise<Record<string, unknown>> {
    const snapshot = await this.getActive();
    return {
      catalogVersion: snapshot.catalogVersion,
      items: ((snapshot.partners as Record<string, unknown>[]) ?? []).flatMap(
        (partner) =>
          ((partner.methods as Record<string, unknown>[]) ?? []).map(
            (method) => ({
              partnerCode: partner.code,
              partnerNameFr: partner.nameFr,
              partnerNameEn: partner.nameEn,
              partnerStatus: partner.status,
              method,
            }),
          ),
      ),
    };
  }

  async listPublishedVersions(
    rawLimit: string | undefined,
    before: string | undefined,
  ): Promise<PublishedCatalogVersionPage> {
    const limit = rawLimit === undefined ? 50 : Number(rawLimit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        "limit must be an integer between 1 and 100.",
      );
    }

    if (before !== undefined && !/^[1-9]\d*$/.test(before)) {
      throw new BadRequestException(
        "before must be a positive catalog version.",
      );
    }
    const beforeVersion = before === undefined ? undefined : Number(before);
    if (beforeVersion !== undefined && !Number.isSafeInteger(beforeVersion)) {
      throw new BadRequestException(
        "before must be a positive catalog version.",
      );
    }

    const state = await this.prisma.catalogState.findUnique({
      where: { id: CATALOG_STATE_ID },
    });
    if (!state) {
      throw new Error(
        "Catalog state is missing; apply partner-service migrations.",
      );
    }

    const versions = await this.prisma.catalogVersion.findMany({
      where: {
        status: "PUBLISHED",
        ...(beforeVersion === undefined
          ? {}
          : { version: { lt: beforeVersion } }),
      },
      orderBy: { version: "desc" },
      take: limit + 1,
      select: {
        id: true,
        version: true,
        publishedAt: true,
        sourceVersion: true,
      },
    });
    const hasMore = versions.length > limit;
    const page = hasMore ? versions.slice(0, limit) : versions;
    const items = page.map((version) => {
      if (version.version === null) {
        throw new Error("Published catalog version has no version number.");
      }
      return {
        catalogVersion: version.version,
        publishedAt: version.publishedAt?.toISOString() ?? null,
        sourceVersion: version.sourceVersion,
        isActive: version.id === state.activeVersionId,
      };
    });

    return {
      items,
      nextBefore: hasMore ? (page[page.length - 1]?.version ?? null) : null,
    };
  }

  async getPublishedVersion(
    versionNumber: number,
  ): Promise<Record<string, unknown>> {
    if (!Number.isSafeInteger(versionNumber) || versionNumber < 1) {
      throw new BadRequestException(
        "version must be a positive catalog version.",
      );
    }

    const state = await this.prisma.catalogState.findUnique({
      where: { id: CATALOG_STATE_ID },
    });
    if (!state) {
      throw new Error(
        "Catalog state is missing; apply partner-service migrations.",
      );
    }

    const version = await this.prisma.catalogVersion.findUnique({
      where: { version: versionNumber },
      include: CATALOG_VERSION_INCLUDE,
    });
    if (
      !version ||
      version.status !== "PUBLISHED" ||
      version.version === null
    ) {
      throw new NotFoundException("Published catalog version not found.");
    }

    return {
      ...this.toSnapshot(version),
      isActive: version.id === state.activeVersionId,
    };
  }

  async listDrafts(): Promise<Record<string, unknown>[]> {
    const drafts = await this.prisma.catalogVersion.findMany({
      where: { status: "DRAFT" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        revision: true,
        sourceVersion: true,
        createdBy: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return drafts;
  }

  async getDraft(id: string): Promise<Record<string, unknown>> {
    const version = await this.prisma.catalogVersion.findUnique({
      where: { id },
      include: CATALOG_VERSION_INCLUDE,
    });
    if (!version) throw new NotFoundException("Catalog draft not found.");
    if (version.status !== "DRAFT") {
      throw new ConflictException(
        "Only a draft can be edited or retrieved here.",
      );
    }
    return this.toDraftResponse(version);
  }

  async createDraft(
    input: CreateCatalogDraftRequest,
    actorId: string,
  ): Promise<{ id: string; revision: number; sourceVersion: number | null }> {
    if (input.sourceVersion !== undefined && input.template) {
      throw new BadRequestException(
        "A draft cannot be created from both a source version and a template.",
      );
    }
    return this.serializable(async (transaction) => {
      let source:
        Awaited<ReturnType<typeof this.findVersionDetail>> | undefined;
      if (input.sourceVersion !== undefined) {
        source = await this.findVersionByNumber(
          transaction,
          input.sourceVersion,
        );
        if (!source || source.status !== "PUBLISHED") {
          throw new NotFoundException(
            "Published source catalog version not found.",
          );
        }
      }
      const id = createUuidV7();
      const version = await transaction.catalogVersion.create({
        data: {
          id,
          status: "DRAFT",
          revision: 0,
          sourceVersion: source?.version ?? null,
          createdBy: actorId,
        },
        select: { id: true, revision: true, sourceVersion: true },
      });
      if (source) {
        await this.copyContents(transaction, version.id, source);
      }
      if (input.template === "DEMO_MOBILE_MONEY_XAF") {
        await this.writeDraftContents(
          transaction,
          version.id,
          DEMO_MOBILE_MONEY_XAF_TEMPLATE,
        );
      }
      await transaction.catalogHistory.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: version.id,
          actorId,
          action: "DRAFT_CREATED",
          entityType: "CATALOG_VERSION",
          changes: {
            sourceVersion: version.sourceVersion,
            template: input.template ?? null,
          },
        },
      });
      return version;
    });
  }

  async updateDraft(
    id: string,
    input: CatalogDraftInput,
    actorId: string,
  ): Promise<{ id: string; revision: number; partnerCount: number }> {
    validateCatalogDraft(input);
    return this.serializable(async (transaction) => {
      const current = await this.findVersionDetail(transaction, id);
      if (!current) throw new NotFoundException("Catalog draft not found.");
      if (current.status !== "DRAFT") {
        throw new ConflictException(
          "A published catalog version is immutable.",
        );
      }
      if (current.revision !== input.revision) {
        throw new ConflictException(
          "Catalog draft changed; reload before editing.",
        );
      }
      await this.validateEntityHistory(transaction, current, input);
      await this.validateMediaReferences(transaction, input);

      const revisionResult = await transaction.catalogVersion.updateMany({
        where: { id, status: "DRAFT", revision: input.revision },
        data: { revision: { increment: 1 } },
      });
      if (revisionResult.count !== 1) {
        throw new ConflictException(
          "Catalog draft changed; reload before editing.",
        );
      }

      await this.deleteDraftContents(transaction, current);
      await this.writeDraftContents(transaction, id, input);
      await transaction.catalogHistory.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: id,
          actorId,
          action: "DRAFT_UPDATED",
          entityType: "CATALOG_VERSION",
          changes: {
            revision: input.revision + 1,
            before: this.versionSummary(current),
            after: this.inputSummary(input),
          },
        },
      });
      return {
        id,
        revision: input.revision + 1,
        partnerCount: input.partners.length,
      };
    });
  }

  async requestPublication(
    id: string,
    input: PublicationRequest,
    auth: AuthContext,
  ): Promise<{ id: string; status: "PENDING"; expiresAt: string }> {
    return this.serializable(async (transaction) => {
      await consumeStepUp(
        transaction,
        input.stepUpProof,
        auth,
        this.config,
        CATALOG_PUBLICATION_ACTION,
      );
      const draft = await this.findVersionDetail(transaction, id);
      if (!draft) throw new NotFoundException("Catalog draft not found.");
      if (draft.status !== "DRAFT") {
        throw new ConflictException(
          "Only a draft can be submitted for publication.",
        );
      }
      if (draft.revision !== input.revision) {
        throw new ConflictException(
          "Catalog draft changed; reload before submitting.",
        );
      }
      this.assertPublishable(draft, input.qualificationAttestation);
      const state = await transaction.catalogState.findUnique({
        where: { id: CATALOG_STATE_ID },
        select: { currentVersion: true },
      });
      if (!state) {
        throw new Error(
          "Catalog state is missing; apply partner-service migrations.",
        );
      }
      await transaction.publicationRequest.updateMany({
        where: { catalogVersionId: id, status: "PENDING" },
        data: { status: "SUPERSEDED" },
      });
      const expiresAt = new Date(
        Date.now() + this.config.publicationRequestTtlSeconds * 1000,
      );
      const request = await transaction.publicationRequest.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: id,
          revision: draft.revision,
          baseCatalogVersion: state.currentVersion,
          requestedBy: auth.identityId,
          qualificationAttestation: input.qualificationAttestation,
          expiresAt,
        },
        select: { id: true, status: true, expiresAt: true },
      });
      await transaction.catalogHistory.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: id,
          actorId: auth.identityId,
          action: "PUBLICATION_REQUESTED",
          entityType: "CATALOG_VERSION",
          changes: {
            revision: draft.revision,
            requestId: request.id,
            baseCatalogVersion: state.currentVersion,
          },
        },
      });
      return {
        id: request.id,
        status: "PENDING",
        expiresAt: request.expiresAt.toISOString(),
      };
    });
  }

  async approvePublication(
    requestId: string,
    input: PublicationApprovalRequest,
    auth: AuthContext,
  ): Promise<
    { status: "PUBLISHED"; catalogVersion: number } | { status: "EXPIRED" }
  > {
    const outcome = await this.serializable(async (transaction) => {
      const request = await transaction.publicationRequest.findUnique({
        where: { id: requestId },
      });
      if (!request)
        throw new NotFoundException("Publication request not found.");
      if (request.status !== "PENDING") {
        throw new ConflictException(
          "Publication request is no longer pending.",
        );
      }
      if (request.expiresAt <= new Date()) {
        await transaction.publicationRequest.update({
          where: { id: requestId },
          data: { status: "EXPIRED" },
        });
        return { status: "EXPIRED" as const };
      }
      const previousState = await transaction.catalogState.findUnique({
        where: { id: CATALOG_STATE_ID },
      });
      if (!previousState) {
        throw new Error(
          "Catalog state is missing; apply partner-service migrations.",
        );
      }
      if (request.baseCatalogVersion !== previousState.currentVersion) {
        await transaction.publicationRequest.update({
          where: { id: requestId },
          data: { status: "SUPERSEDED" },
        });
        return { status: "STALE" as const };
      }
      assertDistinctApprover(request.requestedBy, auth.identityId);
      const draft = await this.findVersionDetail(
        transaction,
        request.catalogVersionId,
      );
      if (!draft || draft.status !== "DRAFT") {
        throw new ConflictException(
          "The submitted draft is no longer available.",
        );
      }
      if (draft.revision !== request.revision) {
        await transaction.publicationRequest.update({
          where: { id: requestId },
          data: { status: "SUPERSEDED" },
        });
        return { status: "STALE" as const };
      }
      await consumeStepUp(
        transaction,
        input.stepUpProof,
        auth,
        this.config,
        CATALOG_PUBLICATION_ACTION,
      );
      const qualifications = request.qualificationAttestation as Record<
        string,
        string
      >;
      this.assertPublishable(draft, qualifications);
      const state = await transaction.catalogState.update({
        where: { id: CATALOG_STATE_ID },
        data: {
          currentVersion: { increment: 1 },
          activeVersionId: draft.id,
        },
        select: { currentVersion: true },
      });
      const updated = await transaction.catalogVersion.updateMany({
        where: {
          id: draft.id,
          status: "DRAFT",
          revision: request.revision,
        },
        data: {
          status: "PUBLISHED",
          version: state.currentVersion,
          publishedBy: auth.identityId,
          publishedAt: new Date(),
        },
      });
      if (updated.count !== 1) {
        throw new ConflictException(
          "Catalog draft changed during publication.",
        );
      }
      await transaction.publicationRequest.update({
        where: { id: requestId },
        data: {
          status: "APPROVED",
          approvedBy: auth.identityId,
          approvedAt: new Date(),
        },
      });
      await transaction.publicationRequest.updateMany({
        where: { status: "PENDING" },
        data: { status: "SUPERSEDED" },
      });
      await transaction.catalogHistory.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: draft.id,
          actorId: auth.identityId,
          action: "PUBLICATION_APPROVED",
          entityType: "CATALOG_VERSION",
          changes: {
            requesterId: request.requestedBy,
            approverId: auth.identityId,
            catalogVersion: state.currentVersion,
          },
        },
      });
      await this.appendPublicationEvents(
        transaction,
        draft,
        previousState.activeVersionId,
        state.currentVersion,
      );
      return {
        status: "PUBLISHED" as const,
        catalogVersion: state.currentVersion,
      };
    });
    if (outcome.status === "EXPIRED") {
      throw new GoneException("Publication request has expired.");
    }
    if (outcome.status === "STALE") {
      throw new ConflictException(
        "Publication request was superseded by a draft or catalog change.",
      );
    }
    return outcome;
  }

  async listPublicationRequests(): Promise<Record<string, unknown>[]> {
    const requests = await this.prisma.publicationRequest.findMany({
      where: { status: "PENDING", expiresAt: { gt: new Date() } },
      orderBy: { requestedAt: "asc" },
      select: {
        id: true,
        catalogVersionId: true,
        revision: true,
        requestedBy: true,
        qualificationAttestation: true,
        requestedAt: true,
        expiresAt: true,
      },
    });
    return requests.map((request) => ({
      ...request,
      requestedAt: request.requestedAt.toISOString(),
      expiresAt: request.expiresAt.toISOString(),
    }));
  }

  async suspendPartner(
    code: string,
    input: EmergencySuspensionRequest,
    auth: AuthContext,
  ): Promise<{ status: "SUSPENDED"; catalogVersion: number }> {
    return this.emergencySuspend("PARTNER", code, input, auth);
  }

  async suspendMethod(
    code: string,
    input: EmergencySuspensionRequest,
    auth: AuthContext,
  ): Promise<{ status: "SUSPENDED"; catalogVersion: number }> {
    return this.emergencySuspend("METHOD", code, input, auth);
  }

  async getHistory(
    rawLimit: string | undefined,
    before: string | undefined,
  ): Promise<{ items: Record<string, unknown>[]; nextBefore: string | null }> {
    const limit = rawLimit === undefined ? 50 : Number(rawLimit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        "limit must be an integer between 1 and 100.",
      );
    }
    let beforeDate: Date | undefined;
    if (before !== undefined) {
      beforeDate = new Date(before);
      if (Number.isNaN(beforeDate.getTime())) {
        throw new BadRequestException("before must be an ISO timestamp.");
      }
    }
    const items = await this.prisma.catalogHistory.findMany({
      ...(beforeDate ? { where: { createdAt: { lt: beforeDate } } } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      select: {
        id: true,
        catalogVersionId: true,
        actorId: true,
        action: true,
        entityType: true,
        entityCode: true,
        reason: true,
        changes: true,
        createdAt: true,
      },
    });
    const hasMore = items.length > limit;
    const page = hasMore ? items.slice(0, limit) : items;
    return {
      items: page,
      nextBefore: hasMore
        ? page[page.length - 1].createdAt.toISOString()
        : null,
    };
  }

  private async emergencySuspend(
    target: "PARTNER" | "METHOD",
    code: string,
    input: EmergencySuspensionRequest,
    auth: AuthContext,
  ): Promise<{ status: "SUSPENDED"; catalogVersion: number }> {
    return this.serializable(async (transaction) => {
      const state = await transaction.catalogState.findUnique({
        where: { id: CATALOG_STATE_ID },
      });
      if (!state) {
        throw new Error(
          "Catalog state is missing; apply partner-service migrations.",
        );
      }
      if (!state.activeVersionId) {
        throw new ConflictException(
          "There is no published catalog to suspend.",
        );
      }
      const source = await this.findVersionDetail(
        transaction,
        state.activeVersionId,
      );
      if (!source || source.status !== "PUBLISHED") {
        throw new Error("Active catalog pointer is inconsistent.");
      }
      const existingPartner = source.partners.find(
        (partner) => partner.code === code,
      );
      const existingMethod = source.partners
        .flatMap((partner) => partner.methods)
        .find((method) => method.code === code);
      if (target === "PARTNER") {
        if (!existingPartner) throw new NotFoundException("Partner not found.");
        if (existingPartner.status === "SUSPENDU") {
          return {
            status: "SUSPENDED" as const,
            catalogVersion: state.currentVersion,
          };
        }
        if (existingPartner.status !== "ACTIF") {
          throw new ConflictException(
            "Only an active partner can be suspended.",
          );
        }
      } else {
        if (!existingMethod)
          throw new NotFoundException("Payment method not found.");
        if (existingMethod.status === "SUSPENDUE") {
          return {
            status: "SUSPENDED" as const,
            catalogVersion: state.currentVersion,
          };
        }
        if (existingMethod.status !== "ACTIVE") {
          throw new ConflictException(
            "Only an active method can be suspended.",
          );
        }
      }
      await consumeStepUp(
        transaction,
        input.stepUpProof,
        auth,
        this.config,
        CATALOG_SUSPENSION_ACTION,
      );

      const copyId = createUuidV7();
      await transaction.catalogVersion.create({
        data: {
          id: copyId,
          status: "DRAFT",
          revision: source.revision,
          sourceVersion: source.version,
          createdBy: auth.identityId,
        },
      });
      await this.copyContents(transaction, copyId, source);
      if (target === "PARTNER") {
        await transaction.partner.update({
          where: { catalogVersionId_code: { catalogVersionId: copyId, code } },
          data: { status: "SUSPENDU", version: { increment: 1 } },
        });
      } else {
        await transaction.paymentMethod.update({
          where: { catalogVersionId_code: { catalogVersionId: copyId, code } },
          data: { status: "SUSPENDUE", version: { increment: 1 } },
        });
      }
      const updatedState = await transaction.catalogState.update({
        where: { id: CATALOG_STATE_ID },
        data: {
          currentVersion: { increment: 1 },
          activeVersionId: copyId,
        },
        select: { currentVersion: true },
      });
      await transaction.catalogVersion.update({
        where: { id: copyId },
        data: {
          status: "PUBLISHED",
          version: updatedState.currentVersion,
          publishedBy: auth.identityId,
          publishedAt: new Date(),
        },
      });
      await transaction.publicationRequest.updateMany({
        where: { status: "PENDING" },
        data: { status: "SUPERSEDED" },
      });
      const eventName =
        target === "PARTNER" ? "PartnerSuspended" : "MethodSuspended";
      await transaction.catalogHistory.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: copyId,
          actorId: auth.identityId,
          action: eventName,
          entityType: target,
          entityCode: code,
          reason: input.reason,
          changes: {
            from: target === "PARTNER" ? "ACTIF" : "ACTIVE",
            to: target === "PARTNER" ? "SUSPENDU" : "SUSPENDUE",
            catalogVersion: updatedState.currentVersion,
          },
        },
      });
      await appendPartnerEvent(transaction, {
        catalogVersionId: copyId,
        catalogVersion: updatedState.currentVersion,
        eventName,
        correlationId: createUuidV7(),
        ...(target === "PARTNER"
          ? { partnerCode: code }
          : { methodCode: code }),
      });
      return {
        status: "SUSPENDED",
        catalogVersion: updatedState.currentVersion,
      };
    });
  }

  private async validateEntityHistory(
    transaction: Prisma.TransactionClient,
    current: Awaited<ReturnType<typeof this.findVersionDetail>>,
    input: CatalogDraftInput,
  ): Promise<void> {
    const allPublishedPartners = await transaction.partner.findMany({
      where: { catalogVersion: { status: "PUBLISHED" } },
      select: {
        code: true,
        status: true,
        catalogVersion: { select: { version: true } },
      },
      orderBy: { catalogVersion: { version: "desc" } },
    });
    const allPublishedMethods = await transaction.paymentMethod.findMany({
      where: { catalogVersion: { status: "PUBLISHED" } },
      select: {
        code: true,
        status: true,
        catalogVersion: { select: { version: true } },
      },
      orderBy: { catalogVersion: { version: "desc" } },
    });
    const latestPartnerStatus = new Map<string, PartnerStatus>();
    const latestMethodStatus = new Map<string, PaymentMethodStatus>();
    const everActivePartners = new Set<string>();
    const everActiveMethods = new Set<string>();
    for (const partner of allPublishedPartners) {
      if (!latestPartnerStatus.has(partner.code)) {
        latestPartnerStatus.set(partner.code, partner.status);
      }
      if (partner.status === "ACTIF") everActivePartners.add(partner.code);
    }
    for (const method of allPublishedMethods) {
      if (!latestMethodStatus.has(method.code)) {
        latestMethodStatus.set(method.code, method.status);
      }
      if (method.status === "ACTIVE") everActiveMethods.add(method.code);
    }
    const submittedPartnerCodes = new Set(
      input.partners.map(({ code }) => code),
    );
    const submittedMethodCodes = new Set(
      input.partners.flatMap((partner) =>
        partner.methods.map(({ code }) => code),
      ),
    );
    if (
      [...everActivePartners].some((code) => !submittedPartnerCodes.has(code))
    ) {
      throw new ConflictException(
        "Previously active partners cannot be removed; use an allowed lifecycle state.",
      );
    }
    if (
      [...everActiveMethods].some((code) => !submittedMethodCodes.has(code))
    ) {
      throw new ConflictException(
        "Previously active methods cannot be removed; use DESACTIVEE.",
      );
    }
    for (const partner of input.partners) {
      const previous =
        current?.partners.find(({ code }) => code === partner.code)?.status ??
        latestPartnerStatus.get(partner.code);
      if (
        previous === undefined &&
        !everActivePartners.has(partner.code) &&
        partner.status !== "BROUILLON"
      ) {
        throw new ConflictException("A new partner must start in BROUILLON.");
      }
      assertPartnerTransition(
        previous,
        partner.status,
        everActivePartners.has(partner.code),
      );
      for (const method of partner.methods) {
        const previousMethod =
          current?.partners
            .flatMap(({ methods }) => methods)
            .find(({ code }) => code === method.code)?.status ??
          latestMethodStatus.get(method.code);
        if (
          previousMethod === undefined &&
          !everActiveMethods.has(method.code) &&
          method.status !== "BROUILLON"
        ) {
          throw new ConflictException("A new method must start in BROUILLON.");
        }
        assertMethodTransition(previousMethod, method.status);
      }
    }
  }

  private async validateMediaReferences(
    transaction: Prisma.TransactionClient,
    input: CatalogDraftInput,
  ): Promise<void> {
    const imageIds = [
      ...new Set(
        input.partners.flatMap((partner) =>
          partner.methods.flatMap((method) =>
            method.imageId ? [method.imageId] : [],
          ),
        ),
      ),
    ];
    if (imageIds.length === 0) return;
    const existingCount = await transaction.partnerMedia.count({
      where: { id: { in: imageIds } },
    });
    if (existingCount !== imageIds.length) {
      throw new BadRequestException(
        "A payment method references an unknown catalog image.",
      );
    }
  }

  private versionSummary(
    version: NonNullable<Awaited<ReturnType<typeof this.findVersionDetail>>>,
  ): Prisma.InputJsonValue {
    return {
      countries: version.countries.map(({ code, isOpen }) => ({
        code,
        isOpen,
      })),
      currencies: version.currencies.map(({ code, isOpen }) => ({
        code,
        isOpen,
      })),
      partners: version.partners.map((partner) => ({
        code: partner.code,
        status: partner.status,
        contractPeriods: partner.contracts.map((contract) => ({
          validFrom: dateOnly(contract.validFrom),
          validTo: contract.validTo ? dateOnly(contract.validTo) : null,
        })),
        methods: partner.methods.map((method) => ({
          code: method.code,
          status: method.status,
          type: method.type,
          imageId: method.imageId,
          capabilities: method.capabilities.map((capability) => ({
            code: capability.code,
            supported: capability.supported,
            supportsPartial: capability.supportsPartial,
            limits: capability.limits.map((limit) => ({
              currencyCode: limit.currencyCode,
              minimumAmountMinor: limit.minimumAmountMinor.toString(),
              maximumAmountMinor: limit.maximumAmountMinor.toString(),
              validFrom: dateOnly(limit.validFrom),
              validTo: limit.validTo ? dateOnly(limit.validTo) : null,
            })),
          })),
        })),
      })),
    };
  }

  private inputSummary(input: CatalogDraftInput): Prisma.InputJsonValue {
    return {
      countries: input.countries.map((country): Prisma.InputJsonObject => ({
        code: country.code,
        isOpen: country.isOpen,
      })),
      currencies: input.currencies.map((currency): Prisma.InputJsonObject => ({
        code: currency.code,
        isOpen: currency.isOpen,
      })),
      partners: input.partners.map((partner): Prisma.InputJsonObject => ({
        code: partner.code,
        status: partner.status,
        contractPeriods: partner.contracts.map(
          ({ validFrom, validTo }): Prisma.InputJsonObject => ({
            validFrom,
            validTo,
          }),
        ),
        methods: partner.methods.map((method): Prisma.InputJsonObject => ({
          code: method.code,
          status: method.status,
          type: method.type,
          imageId: method.imageId ?? null,
          capabilities: method.capabilities.map(
            (capability): Prisma.InputJsonObject => ({
              code: capability.code,
              supported: capability.supported,
              supportsPartial: capability.supportsPartial,
              limits: capability.limits.map(
                (limit): Prisma.InputJsonObject => ({
                  currencyCode: limit.currencyCode,
                  minimum: {
                    amountMinor: limit.minimum.amountMinor,
                    currencyCode: limit.minimum.currencyCode,
                  },
                  maximum: {
                    amountMinor: limit.maximum.amountMinor,
                    currencyCode: limit.maximum.currencyCode,
                  },
                  validFrom: limit.validFrom,
                  validTo: limit.validTo,
                }),
              ),
            }),
          ),
        })),
      })),
    };
  }

  private assertPublishable(
    version: Awaited<ReturnType<typeof this.findVersionDetail>>,
    qualifications: Record<string, string>,
  ): void {
    if (!version || !version.partners.length) {
      throw new BadRequestException(
        "An empty catalog draft cannot be published.",
      );
    }
    const methods = version.partners.flatMap((partner) => partner.methods);
    if (!methods.length) {
      throw new BadRequestException(
        "A catalog with no payment methods cannot be published.",
      );
    }
    const countries = new Map(
      version.countries.map((country) => [country.code, country.isOpen]),
    );
    const currencies = new Map(
      version.currencies.map((currency) => [currency.code, currency.isOpen]),
    );
    for (const partner of version.partners) {
      const activeMethods = partner.methods.filter(
        (method) => method.status === "ACTIVE",
      );
      if (!activeMethods.length) continue;
      if (partner.status === "SUSPENDU") continue;
      if (partner.status !== "ACTIF") {
        throw new BadRequestException(
          `Active methods require partner ${partner.code} to be ACTIF.`,
        );
      }
      if (!contractIsCurrent(partner.contracts)) {
        throw new BadRequestException(
          `Partner ${partner.code} requires a contract valid today.`,
        );
      }
      for (const method of activeMethods) {
        if (!qualifications[method.code]?.trim()) {
          throw new BadRequestException(
            `Method ${method.code} requires a qualification attestation.`,
          );
        }
        if (!method.capabilities.some((capability) => capability.supported)) {
          throw new BadRequestException(
            `Method ${method.code} requires at least one supported capability.`,
          );
        }
        if (
          !method.countryCodes.length ||
          method.countryCodes.some((code) => !countries.get(code))
        ) {
          throw new BadRequestException(
            `Method ${method.code} requires open countries.`,
          );
        }
        if (
          !method.currencyCodes.length ||
          method.currencyCodes.some((code) => !currencies.get(code))
        ) {
          throw new BadRequestException(
            `Method ${method.code} requires open native currencies.`,
          );
        }
      }
    }
  }

  private async appendPublicationEvents(
    transaction: Prisma.TransactionClient,
    draft: Awaited<ReturnType<typeof this.findVersionDetail>>,
    previousVersionId: string | null,
    catalogVersion: number,
  ): Promise<void> {
    if (!draft)
      throw new Error("Published draft disappeared within transaction.");
    const previous =
      previousVersionId === null
        ? null
        : await this.findVersionDetail(transaction, previousVersionId);
    const previousPartners = new Map(
      (previous?.partners ?? []).map((partner) => [partner.code, partner]),
    );
    const previousMethods = new Map(
      (previous?.partners ?? []).flatMap((partner) =>
        partner.methods.map(
          (method) => [method.code, { partner, method }] as const,
        ),
      ),
    );
    const correlationId = createUuidV7();
    await appendPartnerEvent(transaction, {
      catalogVersionId: draft.id,
      catalogVersion,
      eventName: "CatalogVersionPublished",
      correlationId,
    });
    for (const partner of draft.partners) {
      const previousPartner = previousPartners.get(partner.code);
      if (
        previousPartner?.status === "SUSPENDU" &&
        partner.status === "ACTIF"
      ) {
        await appendPartnerEvent(transaction, {
          catalogVersionId: draft.id,
          catalogVersion,
          eventName: "PartnerReactivated",
          correlationId,
          partnerCode: partner.code,
        });
      }
      if (
        previousPartner?.status === "ACTIF" &&
        partner.status === "SUSPENDU"
      ) {
        await appendPartnerEvent(transaction, {
          catalogVersionId: draft.id,
          catalogVersion,
          eventName: "PartnerSuspended",
          correlationId,
          partnerCode: partner.code,
        });
      }
      for (const method of partner.methods) {
        const previousMethod = previousMethods.get(method.code)?.method;
        if (
          method.status === "ACTIVE" &&
          previousMethod?.status === "SUSPENDUE"
        ) {
          await appendPartnerEvent(transaction, {
            catalogVersionId: draft.id,
            catalogVersion,
            eventName: "MethodReactivated",
            correlationId,
            partnerCode: partner.code,
            methodCode: method.code,
          });
        } else if (
          method.status === "ACTIVE" &&
          previousMethod?.status !== "ACTIVE"
        ) {
          await appendPartnerEvent(transaction, {
            catalogVersionId: draft.id,
            catalogVersion,
            eventName: "MethodActivated",
            correlationId,
            partnerCode: partner.code,
            methodCode: method.code,
          });
        }
        if (
          method.status === "SUSPENDUE" &&
          previousMethod?.status === "ACTIVE"
        ) {
          await appendPartnerEvent(transaction, {
            catalogVersionId: draft.id,
            catalogVersion,
            eventName: "MethodSuspended",
            correlationId,
            partnerCode: partner.code,
            methodCode: method.code,
          });
        }
        if (
          method.status === "DESACTIVEE" &&
          previousMethod?.status !== "DESACTIVEE"
        ) {
          await appendPartnerEvent(transaction, {
            catalogVersionId: draft.id,
            catalogVersion,
            eventName: "MethodDeactivated",
            correlationId,
            partnerCode: partner.code,
            methodCode: method.code,
          });
        }
        if (
          this.methodSignature(method) !== this.methodSignature(previousMethod)
        ) {
          await appendPartnerEvent(transaction, {
            catalogVersionId: draft.id,
            catalogVersion,
            eventName: "CapabilityChanged",
            correlationId,
            partnerCode: partner.code,
            methodCode: method.code,
          });
        }
      }
    }
  }

  private methodSignature(
    method:
      | {
          type: string;
          status: string;
          countryCodes: string[];
          currencyCodes: string[];
          channels: string[];
          customerProfiles: string[];
          environments: string[];
          imageId: string | null;
          restrictions: string | null;
          capabilities: {
            code: string;
            supported: boolean;
            supportsPartial: boolean;
            limits: {
              currencyCode: string;
              minimumAmountMinor: bigint;
              maximumAmountMinor: bigint;
              validFrom: Date;
              validTo: Date | null;
            }[];
          }[];
        }
      | undefined,
  ): string {
    if (!method) return "";
    return JSON.stringify({
      type: method.type,
      status: method.status,
      countryCodes: method.countryCodes,
      currencyCodes: method.currencyCodes,
      channels: method.channels,
      customerProfiles: method.customerProfiles,
      environments: method.environments,
      imageId: method.imageId,
      restrictions: method.restrictions,
      capabilities: method.capabilities.map((capability) => ({
        code: capability.code,
        supported: capability.supported,
        supportsPartial: capability.supportsPartial,
        limits: capability.limits.map((limit) => ({
          currencyCode: limit.currencyCode,
          minimumAmountMinor: limit.minimumAmountMinor.toString(),
          maximumAmountMinor: limit.maximumAmountMinor.toString(),
          validFrom: dateOnly(limit.validFrom),
          validTo: limit.validTo ? dateOnly(limit.validTo) : null,
        })),
      })),
    });
  }

  private async findVersionDetail(
    client: Prisma.TransactionClient | PrismaService,
    id: string,
  ) {
    return client.catalogVersion.findUnique({
      where: { id },
      include: CATALOG_VERSION_INCLUDE,
    });
  }

  private async findVersionByNumber(
    client: Prisma.TransactionClient,
    version: number,
  ) {
    return client.catalogVersion.findUnique({
      where: { version },
      include: CATALOG_VERSION_INCLUDE,
    });
  }

  private async copyContents(
    transaction: Prisma.TransactionClient,
    targetVersionId: string,
    source: NonNullable<Awaited<ReturnType<typeof this.findVersionDetail>>>,
  ): Promise<void> {
    for (const country of source.countries) {
      await transaction.catalogCountry.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: targetVersionId,
          code: country.code,
          isOpen: country.isOpen,
        },
      });
    }
    for (const currency of source.currencies) {
      await transaction.catalogCurrency.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: targetVersionId,
          code: currency.code,
          isOpen: currency.isOpen,
        },
      });
    }
    for (const partner of source.partners) {
      const createdPartner = await transaction.partner.create({
        data: {
          id: createUuidV7(),
          catalogVersionId: targetVersionId,
          code: partner.code,
          type: partner.type,
          nameFr: partner.nameFr,
          nameEn: partner.nameEn,
          countryCode: partner.countryCode,
          status: partner.status,
          contactsCiphertext: partner.contactsCiphertext,
          contactsIv: partner.contactsIv,
          contactsAuthTag: partner.contactsAuthTag,
          version: partner.version,
        },
      });
      for (const contract of partner.contracts) {
        await transaction.partnerContractReference.create({
          data: {
            id: createUuidV7(),
            partnerId: createdPartner.id,
            reference: contract.reference,
            validFrom: contract.validFrom,
            validTo: contract.validTo,
            externalLocation: contract.externalLocation,
          },
        });
      }
      for (const method of partner.methods) {
        const createdMethod = await transaction.paymentMethod.create({
          data: {
            id: createUuidV7(),
            catalogVersionId: targetVersionId,
            partnerId: createdPartner.id,
            code: method.code,
            type: method.type,
            nameFr: method.nameFr,
            nameEn: method.nameEn,
            status: method.status,
            countryCodes: method.countryCodes,
            currencyCodes: method.currencyCodes,
            channels: method.channels,
            customerProfiles: method.customerProfiles,
            environments: method.environments,
            imageId: method.imageId ?? null,
            restrictions: method.restrictions,
            version: method.version,
          },
        });
        for (const capability of method.capabilities) {
          const createdCapability = await transaction.methodCapability.create({
            data: {
              id: createUuidV7(),
              paymentMethodId: createdMethod.id,
              code: capability.code,
              supported: capability.supported,
              supportsPartial: capability.supportsPartial,
            },
          });
          for (const limit of capability.limits) {
            await transaction.capabilityLimit.create({
              data: {
                id: createUuidV7(),
                methodCapabilityId: createdCapability.id,
                currencyCode: limit.currencyCode,
                minimumAmountMinor: limit.minimumAmountMinor,
                maximumAmountMinor: limit.maximumAmountMinor,
                validFrom: limit.validFrom,
                validTo: limit.validTo,
              },
            });
          }
        }
      }
    }
  }

  private async deleteDraftContents(
    transaction: Prisma.TransactionClient,
    version: NonNullable<Awaited<ReturnType<typeof this.findVersionDetail>>>,
  ): Promise<void> {
    const partnerIds = version.partners.map(({ id }) => id);
    const methodIds = version.partners.flatMap(({ methods }) =>
      methods.map(({ id }) => id),
    );
    const capabilityIds = version.partners.flatMap(({ methods }) =>
      methods.flatMap(({ capabilities }) => capabilities.map(({ id }) => id)),
    );
    if (capabilityIds.length) {
      await transaction.capabilityLimit.deleteMany({
        where: { methodCapabilityId: { in: capabilityIds } },
      });
      await transaction.methodCapability.deleteMany({
        where: { id: { in: capabilityIds } },
      });
    }
    if (methodIds.length) {
      await transaction.paymentMethod.deleteMany({
        where: { id: { in: methodIds } },
      });
    }
    if (partnerIds.length) {
      await transaction.partnerContractReference.deleteMany({
        where: { partnerId: { in: partnerIds } },
      });
      await transaction.partner.deleteMany({
        where: { id: { in: partnerIds } },
      });
    }
    await transaction.catalogCountry.deleteMany({
      where: { catalogVersionId: version.id },
    });
    await transaction.catalogCurrency.deleteMany({
      where: { catalogVersionId: version.id },
    });
  }

  private async writeDraftContents(
    transaction: Prisma.TransactionClient,
    catalogVersionId: string,
    input: CatalogDraftInput,
  ): Promise<void> {
    for (const country of input.countries) {
      await transaction.catalogCountry.create({
        data: {
          id: createUuidV7(),
          catalogVersionId,
          code: country.code,
          isOpen: country.isOpen,
        },
      });
    }
    for (const currency of input.currencies) {
      await transaction.catalogCurrency.create({
        data: {
          id: createUuidV7(),
          catalogVersionId,
          code: currency.code,
          isOpen: currency.isOpen,
        },
      });
    }
    for (const partner of input.partners) {
      await this.writePartner(transaction, catalogVersionId, partner);
    }
  }

  private async writePartner(
    transaction: Prisma.TransactionClient,
    catalogVersionId: string,
    partner: PartnerInput,
  ): Promise<void> {
    const encrypted = encryptContacts(
      partner.contacts as PartnerContactInput[],
      this.config.contactEncryptionKey,
    );
    const createdPartner = await transaction.partner.create({
      data: {
        id: createUuidV7(),
        catalogVersionId,
        code: partner.code,
        type: partner.type,
        nameFr: partner.nameFr,
        nameEn: partner.nameEn,
        countryCode: partner.countryCode,
        status: partner.status,
        ...encrypted,
      },
    });
    for (const contract of partner.contracts) {
      await transaction.partnerContractReference.create({
        data: {
          id: createUuidV7(),
          partnerId: createdPartner.id,
          reference: contract.reference,
          validFrom: dateFrom(contract.validFrom),
          validTo: contract.validTo ? dateFrom(contract.validTo) : null,
          externalLocation: contract.externalLocation,
        },
      });
    }
    for (const method of partner.methods) {
      await this.writeMethod(
        transaction,
        catalogVersionId,
        createdPartner.id,
        method,
      );
    }
  }

  private async writeMethod(
    transaction: Prisma.TransactionClient,
    catalogVersionId: string,
    partnerId: string,
    method: PaymentMethodInput,
  ): Promise<void> {
    const createdMethod = await transaction.paymentMethod.create({
      data: {
        id: createUuidV7(),
        catalogVersionId,
        partnerId,
        code: method.code,
        type: method.type,
        nameFr: method.nameFr,
        nameEn: method.nameEn,
        status: method.status,
        countryCodes: method.countryCodes,
        currencyCodes: method.currencyCodes,
        channels: method.channels,
        customerProfiles: method.customerProfiles,
        environments: method.environments,
        imageId: method.imageId ?? null,
        restrictions: method.restrictions,
      },
    });
    for (const capability of method.capabilities) {
      const createdCapability = await transaction.methodCapability.create({
        data: {
          id: createUuidV7(),
          paymentMethodId: createdMethod.id,
          code: capability.code,
          supported: capability.supported,
          supportsPartial: capability.supportsPartial,
        },
      });
      for (const limit of capability.limits) {
        await transaction.capabilityLimit.create({
          data: {
            id: createUuidV7(),
            methodCapabilityId: createdCapability.id,
            currencyCode: limit.currencyCode,
            minimumAmountMinor: BigInt(limit.minimum.amountMinor),
            maximumAmountMinor: BigInt(limit.maximum.amountMinor),
            validFrom: dateFrom(limit.validFrom),
            validTo: limit.validTo ? dateFrom(limit.validTo) : null,
          },
        });
      }
    }
  }

  private toDraftResponse(
    version: NonNullable<Awaited<ReturnType<typeof this.findVersionDetail>>>,
  ): Record<string, unknown> {
    return {
      id: version.id,
      revision: version.revision,
      sourceVersion: version.sourceVersion,
      createdBy: version.createdBy,
      createdAt: version.createdAt.toISOString(),
      countries: version.countries.map(({ code, isOpen }) => ({
        code,
        isOpen,
      })),
      currencies: version.currencies.map(({ code, isOpen }) => ({
        code,
        isOpen,
      })),
      partners: version.partners.map((partner) => ({
        code: partner.code,
        type: partner.type,
        nameFr: partner.nameFr,
        nameEn: partner.nameEn,
        countryCode: partner.countryCode,
        status: partner.status,
        contacts: decryptContacts(partner, this.config.contactEncryptionKey),
        contracts: partner.contracts.map((contract) => ({
          reference: contract.reference,
          validFrom: dateOnly(contract.validFrom),
          validTo: contract.validTo ? dateOnly(contract.validTo) : null,
          externalLocation: contract.externalLocation,
        })),
        methods: partner.methods.map((method) => ({
          code: method.code,
          type: method.type,
          nameFr: method.nameFr,
          nameEn: method.nameEn,
          status: method.status,
          countryCodes: method.countryCodes,
          currencyCodes: method.currencyCodes,
          channels: method.channels,
          customerProfiles: method.customerProfiles,
          environments: method.environments,
          imageId: method.imageId,
          imageUrl: method.imageId ? `/media/${method.imageId}` : null,
          restrictions: method.restrictions,
          capabilities: method.capabilities.map((capability) => ({
            code: capability.code,
            supported: capability.supported,
            supportsPartial: capability.supportsPartial,
            limits: capability.limits.map((limit) => ({
              currencyCode: limit.currencyCode,
              minimum: {
                amountMinor: limit.minimumAmountMinor.toString(),
                currencyCode: limit.currencyCode,
              },
              maximum: {
                amountMinor: limit.maximumAmountMinor.toString(),
                currencyCode: limit.currencyCode,
              },
              validFrom: dateOnly(limit.validFrom),
              validTo: limit.validTo ? dateOnly(limit.validTo) : null,
            })),
          })),
        })),
      })),
    };
  }

  private toSnapshot(
    version: NonNullable<Awaited<ReturnType<typeof this.findVersionDetail>>>,
  ): Record<string, unknown> {
    return {
      status: "PUBLISHED",
      catalogVersion: version.version,
      publishedAt: version.publishedAt?.toISOString() ?? null,
      countries: version.countries
        .filter(({ isOpen }) => isOpen)
        .map(({ code }) => code),
      currencies: version.currencies
        .filter(({ isOpen }) => isOpen)
        .map(({ code }) => code),
      partners: version.partners.map((partner) => ({
        code: partner.code,
        type: partner.type,
        nameFr: partner.nameFr,
        nameEn: partner.nameEn,
        countryCode: partner.countryCode,
        status: partner.status,
        methods: partner.methods.map((method) => ({
          code: method.code,
          type: method.type,
          nameFr: method.nameFr,
          nameEn: method.nameEn,
          status: method.status,
          countryCodes: method.countryCodes,
          currencyCodes: method.currencyCodes,
          channels: method.channels,
          customerProfiles: method.customerProfiles,
          environments: method.environments,
          imageId: method.imageId,
          imageUrl: method.imageId ? `/media/${method.imageId}` : null,
          capabilities: method.capabilities.map((capability) => ({
            code: capability.code,
            supported: capability.supported,
            supportsPartial: capability.supportsPartial,
            limits: capability.limits.map((limit) => ({
              currencyCode: limit.currencyCode,
              minimumAmountMinor: limit.minimumAmountMinor.toString(),
              maximumAmountMinor: limit.maximumAmountMinor.toString(),
              validFrom: dateOnly(limit.validFrom),
              validTo: limit.validTo ? dateOnly(limit.validTo) : null,
            })),
          })),
        })),
      })),
    };
  }

  private async serializable<T>(
    work: (transaction: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(work, SERIALIZABLE_OPTIONS);
    } catch (error) {
      if (isPrismaErrorCode(error, "P2034")) {
        throw new ConflictException(
          "Concurrent catalog update detected; reload and retry.",
        );
      }
      throw error;
    }
  }
}

function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

function dateFrom(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}
