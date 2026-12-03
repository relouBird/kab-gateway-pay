import { BadRequestException, NotFoundException } from "@nestjs/common";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { PrismaService } from "../database/prisma.service";
import type { PartnerConfig } from "../config/partner.config";
import { CatalogService } from "./catalog.service";

type VersionRow = {
  id: string;
  version: number | null;
  publishedAt: Date | null;
  sourceVersion: number | null;
};

const findCatalogState =
  jest.fn<() => Promise<{ activeVersionId: string | null } | null>>();
const findVersions = jest.fn<(query: unknown) => Promise<VersionRow[]>>();
const findVersion = jest.fn<() => Promise<unknown>>();

const prisma = {
  catalogState: { findUnique: findCatalogState },
  catalogVersion: {
    findMany: findVersions,
    findUnique: findVersion,
  },
} as unknown as PrismaService;

const config: PartnerConfig = {
  nodeEnv: "test",
  logLevel: "error",
  databaseUrl: "postgresql://test:test@localhost:5432/kgpay",
  port: 4300,
  eventHmacSecret: Buffer.alloc(32),
  eventSignatureToleranceSeconds: 30,
  jwtVerificationSecrets: ["a".repeat(64)],
  authIssuer: "kgpay",
  authAudience: "partner-service",
  contactEncryptionKey: Buffer.alloc(32, 1),
  mediaStorageDirectory: "C:\\KGPay\\data\\partner-media",
  eventDeliveryUrl: null,
  publicationRequestTtlSeconds: 3600,
};

describe("CatalogService published versions", () => {
  let service: CatalogService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CatalogService(prisma, config);
  });

  it("lists retained published versions with the active version marked and a cursor", async () => {
    findCatalogState.mockResolvedValue({ activeVersionId: "version-3" });
    findVersions.mockResolvedValue([
      {
        id: "version-3",
        version: 3,
        publishedAt: new Date("2026-12-03T00:00:00.000Z"),
        sourceVersion: 2,
      },
      {
        id: "version-2",
        version: 2,
        publishedAt: new Date("2026-12-02T00:00:00.000Z"),
        sourceVersion: null,
      },
    ]);

    await expect(
      service.listPublishedVersions("1", undefined),
    ).resolves.toEqual({
      items: [
        {
          catalogVersion: 3,
          publishedAt: "2026-12-03T00:00:00.000Z",
          sourceVersion: 2,
          isActive: true,
        },
      ],
      nextBefore: 3,
    });
    expect(findVersions).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "PUBLISHED" },
        orderBy: { version: "desc" },
        take: 2,
      }),
    );
  });

  it("rejects invalid pagination values", async () => {
    await expect(
      service.listPublishedVersions("101", undefined),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.listPublishedVersions(undefined, "0"),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("returns an immutable historical snapshot without contacts or restrictions", async () => {
    findCatalogState.mockResolvedValue({ activeVersionId: "version-3" });
    findVersion.mockResolvedValue({
      id: "version-2",
      version: 2,
      status: "PUBLISHED",
      publishedAt: new Date("2026-12-02T00:00:00.000Z"),
      countries: [{ code: "CM", isOpen: true }],
      currencies: [{ code: "XAF", isOpen: true }],
      partners: [
        {
          code: "DEMO_PARTNER",
          type: "PROVIDER",
          nameFr: "Partenaire de démonstration",
          nameEn: "Demo partner",
          countryCode: "CM",
          status: "ACTIF",
          contactsCiphertext: "encrypted-contact",
          contactsIv: "iv",
          contactsAuthTag: "tag",
          methods: [
            {
              code: "DEMO_METHOD",
              type: "MOBILE_MONEY",
              nameFr: "Mobile Money",
              nameEn: "Mobile Money",
              status: "ACTIVE",
              countryCodes: ["CM"],
              currencyCodes: ["XAF"],
              channels: [],
              customerProfiles: [],
              environments: [],
              imageId: null,
              restrictions: "internal operational detail",
              capabilities: [
                {
                  code: "COLLECTION",
                  supported: true,
                  supportsPartial: false,
                  limits: [
                    {
                      currencyCode: "XAF",
                      minimumAmountMinor: 0n,
                      maximumAmountMinor: 1000n,
                      validFrom: new Date("2026-01-01T00:00:00.000Z"),
                      validTo: null,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    const snapshot = await service.getPublishedVersion(2);
    const partners = snapshot.partners as Record<string, unknown>[];
    const methods = partners[0].methods as Record<string, unknown>[];

    expect(snapshot).toMatchObject({
      status: "PUBLISHED",
      catalogVersion: 2,
      isActive: false,
    });
    expect(partners[0]).not.toHaveProperty("contacts");
    expect(methods[0]).not.toHaveProperty("restrictions");
  });

  it("does not expose drafts as published historical versions", async () => {
    findCatalogState.mockResolvedValue({ activeVersionId: "version-3" });
    findVersion.mockResolvedValue({
      id: "draft-id",
      version: null,
      status: "DRAFT",
    });

    await expect(service.getPublishedVersion(4)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
