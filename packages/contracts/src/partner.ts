import * as yup from "yup";

export const PARTNER_CATALOG_VERSION = 1;
export const PARTNER_MEDIA_MAX_BYTES = 512_000;
export const PARTNER_MEDIA_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export type PartnerMediaMimeType = (typeof PARTNER_MEDIA_MIME_TYPES)[number];
export const PARTNER_CATALOG_TEMPLATES = ["DEMO_MOBILE_MONEY_XAF"] as const;
export type PartnerCatalogTemplate = (typeof PARTNER_CATALOG_TEMPLATES)[number];

export const PARTNER_TYPES = ["PROVIDER"] as const;
export type PartnerType = (typeof PARTNER_TYPES)[number];

export const PARTNER_STATUSES = [
  "BROUILLON",
  "ACTIF",
  "SUSPENDU",
  "ARCHIVE",
] as const;
export type PartnerStatus = (typeof PARTNER_STATUSES)[number];

export const PAYMENT_METHOD_TYPES = [
  "MOBILE_MONEY",
  "CARD",
  "QR_CODE",
] as const;
export type PaymentMethodType = (typeof PAYMENT_METHOD_TYPES)[number];

export const PAYMENT_METHOD_STATUSES = [
  "BROUILLON",
  "EN_QUALIFICATION",
  "ACTIVE",
  "SUSPENDUE",
  "DESACTIVEE",
] as const;
export type PaymentMethodStatus = (typeof PAYMENT_METHOD_STATUSES)[number];

export const METHOD_CAPABILITIES = [
  "COLLECTION",
  "REFUND",
  "CANCELLATION",
  "STATUS_CHECK",
  "PAYOUT",
  "TRANSFER",
] as const;
export type MethodCapabilityCode = (typeof METHOD_CAPABILITIES)[number];

export const METHOD_CHANNELS = ["WEB", "API"] as const;
export const CUSTOMER_PROFILES = ["INDIVIDUAL"] as const;
export const METHOD_ENVIRONMENTS = ["SANDBOX", "PRODUCTION"] as const;

export const CATALOG_PUBLICATION_ACTION = "catalog-publication";
export const CATALOG_SUSPENSION_ACTION = "catalog-suspension";
const NO_CONTACT_OR_URL_PATTERN =
  /^(?!.*(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}))(?!.*\+?\d[\d ()./-]{6,}\d).*$/i;

export const ISO_4217_CURRENCY_CODES = [
  "AED",
  "AFN",
  "ALL",
  "AMD",
  "AOA",
  "ARS",
  "AUD",
  "AWG",
  "AZN",
  "BAM",
  "BBD",
  "BDT",
  "BGN",
  "BHD",
  "BIF",
  "BMD",
  "BND",
  "BOB",
  "BOV",
  "BRL",
  "BSD",
  "BTN",
  "BWP",
  "BYN",
  "BZD",
  "CAD",
  "CDF",
  "CHE",
  "CHW",
  "CHF",
  "CLF",
  "CLP",
  "CNY",
  "COP",
  "COU",
  "CRC",
  "CUP",
  "CVE",
  "CZK",
  "DJF",
  "DKK",
  "DOP",
  "DZD",
  "EGP",
  "ERN",
  "ETB",
  "EUR",
  "FJD",
  "FKP",
  "GBP",
  "GEL",
  "GHS",
  "GIP",
  "GMD",
  "GNF",
  "GTQ",
  "GYD",
  "HKD",
  "HNL",
  "HTG",
  "HUF",
  "IDR",
  "ILS",
  "INR",
  "IQD",
  "IRR",
  "ISK",
  "JMD",
  "JOD",
  "JPY",
  "KES",
  "KGS",
  "KHR",
  "KMF",
  "KPW",
  "KRW",
  "KWD",
  "KYD",
  "KZT",
  "LAK",
  "LBP",
  "LKR",
  "LRD",
  "LSL",
  "LYD",
  "MAD",
  "MDL",
  "MGA",
  "MKD",
  "MMK",
  "MNT",
  "MOP",
  "MRU",
  "MUR",
  "MVR",
  "MWK",
  "MXN",
  "MXV",
  "MYR",
  "MZN",
  "NAD",
  "NGN",
  "NIO",
  "NOK",
  "NPR",
  "NZD",
  "OMR",
  "PAB",
  "PEN",
  "PGK",
  "PHP",
  "PKR",
  "PLN",
  "PYG",
  "QAR",
  "RON",
  "RSD",
  "RUB",
  "RWF",
  "SAR",
  "SBD",
  "SCR",
  "SDG",
  "SEK",
  "SGD",
  "SHP",
  "SLE",
  "SOS",
  "SRD",
  "SSP",
  "STN",
  "SYP",
  "SZL",
  "THB",
  "TJS",
  "TMT",
  "TND",
  "TOP",
  "TRY",
  "TTD",
  "TWD",
  "TZS",
  "UAH",
  "UGX",
  "USD",
  "USN",
  "UYI",
  "UYU",
  "UYW",
  "UZS",
  "VES",
  "VND",
  "VUV",
  "WST",
  "XAD",
  "XAF",
  "XAG",
  "XAU",
  "XBA",
  "XBB",
  "XBC",
  "XBD",
  "XCD",
  "XCG",
  "XDR",
  "XOF",
  "XPD",
  "XPF",
  "XPT",
  "XSU",
  "XTS",
  "XUA",
  "XXX",
  "YER",
  "ZAR",
  "ZMW",
  "ZWG",
] as const;
export type CurrencyCode = (typeof ISO_4217_CURRENCY_CODES)[number];

export const moneySchema = yup
  .object({
    amountMinor: yup
      .string()
      .matches(/^(0|[1-9]\d*)$/, "validation.money.amountMinor")
      .required("validation.money.amountMinor"),
    currencyCode: yup
      .mixed<CurrencyCode>()
      .oneOf([...ISO_4217_CURRENCY_CODES], "validation.money.currency")
      .required("validation.money.currency"),
  })
  .required();

export interface Money {
  amountMinor: string;
  currencyCode: CurrencyCode;
}

export interface PartnerContractInput {
  reference: string;
  validFrom: string;
  validTo: string | null;
  externalLocation: string | null;
}

export interface CapabilityLimitInput {
  currencyCode: CurrencyCode;
  minimum: Money;
  maximum: Money;
  validFrom: string;
  validTo: string | null;
}

export interface MethodCapabilityInput {
  code: MethodCapabilityCode;
  supported: boolean;
  supportsPartial: boolean;
  limits: CapabilityLimitInput[];
}

export interface PartnerContactInput {
  label: string;
  email?: string | null;
  phone?: string | null;
}

export interface PaymentMethodInput {
  code: string;
  type: PaymentMethodType;
  nameFr: string;
  nameEn: string;
  status: PaymentMethodStatus;
  countryCodes: string[];
  currencyCodes: CurrencyCode[];
  channels: (typeof METHOD_CHANNELS)[number][];
  customerProfiles: (typeof CUSTOMER_PROFILES)[number][];
  environments: (typeof METHOD_ENVIRONMENTS)[number][];
  imageId?: string | null;
  restrictions: string | null;
  capabilities: MethodCapabilityInput[];
}

export interface PartnerInput {
  code: string;
  type: PartnerType;
  nameFr: string;
  nameEn: string;
  countryCode: string;
  status: PartnerStatus;
  contacts: PartnerContactInput[];
  contracts: PartnerContractInput[];
  methods: PaymentMethodInput[];
}

export interface CatalogDraftInput {
  revision: number;
  countries: { code: string; isOpen: boolean }[];
  currencies: { code: CurrencyCode; isOpen: boolean }[];
  partners: PartnerInput[];
}

export interface CreateCatalogDraftRequest {
  sourceVersion?: number;
  template?: PartnerCatalogTemplate;
}

export interface PartnerMediaAsset {
  id: string;
  mimeType: PartnerMediaMimeType;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export const partnerMediaAssetSchema = yup
  .object({
    id: yup.string().uuid().required(),
    mimeType: yup
      .mixed<PartnerMediaMimeType>()
      .oneOf([...PARTNER_MEDIA_MIME_TYPES])
      .required(),
    sizeBytes: yup
      .number()
      .integer()
      .min(1)
      .max(PARTNER_MEDIA_MAX_BYTES)
      .required(),
    url: yup
      .string()
      .matches(
        /^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      )
      .required(),
    createdAt: yup.string().datetime().required(),
  })
  .required();

export interface PublicationRequest {
  revision: number;
  stepUpProof: string;
  qualificationAttestation: Record<string, string>;
}

export interface PublicationApprovalRequest {
  stepUpProof: string;
}

export interface EmergencySuspensionRequest {
  reason: string;
  stepUpProof: string;
}

export const catalogCodeSchema = yup
  .string()
  .matches(/^[A-Z][A-Z0-9_]{1,39}$/, "validation.catalog.code")
  .required("validation.catalog.code");

export const isoCountryCodeSchema = yup
  .string()
  .matches(/^[A-Z]{2}$/, "validation.catalog.country")
  .required("validation.catalog.country");

const dateSchema = yup
  .string()
  .matches(/^\d{4}-\d{2}-\d{2}$/, "validation.catalog.date")
  .required("validation.catalog.date");

const nullableDateSchema = dateSchema.nullable().defined();
const countryCodesSchema = yup.array(isoCountryCodeSchema).required();
const currencyCodesSchema = yup
  .array(
    yup
      .mixed<CurrencyCode>()
      .oneOf([...ISO_4217_CURRENCY_CODES], "validation.money.currency")
      .required(),
  )
  .required();

export const partnerContactSchema = yup
  .object({
    label: yup.string().trim().min(1).max(80).required(),
    email: yup.string().trim().email().max(254).nullable().optional(),
    phone: yup
      .string()
      .trim()
      .matches(/^\+?[0-9 ()./-]{3,32}$/)
      .nullable()
      .optional(),
  })
  .test("contact-way", "validation.partner.contact", (value) =>
    Boolean(value?.email || value?.phone),
  )
  .required();

export const partnerContractSchema = yup
  .object({
    reference: yup.string().trim().min(1).max(120).required(),
    validFrom: dateSchema,
    validTo: nullableDateSchema,
    externalLocation: yup.string().trim().max(500).nullable().defined(),
  })
  .required();

export const capabilityLimitSchema = yup
  .object({
    currencyCode: yup
      .mixed<CurrencyCode>()
      .oneOf([...ISO_4217_CURRENCY_CODES])
      .required(),
    minimum: moneySchema,
    maximum: moneySchema,
    validFrom: dateSchema,
    validTo: nullableDateSchema,
  })
  .required();

export const methodCapabilitySchema = yup
  .object({
    code: yup
      .mixed<MethodCapabilityCode>()
      .oneOf([...METHOD_CAPABILITIES])
      .required(),
    supported: yup.boolean().required(),
    supportsPartial: yup.boolean().required(),
    limits: yup.array(capabilityLimitSchema).required(),
  })
  .required();

export const paymentMethodSchema = yup
  .object({
    code: catalogCodeSchema,
    type: yup
      .mixed<PaymentMethodType>()
      .oneOf([...PAYMENT_METHOD_TYPES])
      .required(),
    nameFr: yup.string().trim().min(1).max(120).required(),
    nameEn: yup.string().trim().min(1).max(120).required(),
    status: yup
      .mixed<PaymentMethodStatus>()
      .oneOf([...PAYMENT_METHOD_STATUSES])
      .required(),
    countryCodes: countryCodesSchema,
    currencyCodes: currencyCodesSchema,
    channels: yup
      .array(
        yup
          .mixed<(typeof METHOD_CHANNELS)[number]>()
          .oneOf([...METHOD_CHANNELS])
          .required(),
      )
      .required(),
    customerProfiles: yup
      .array(
        yup
          .mixed<(typeof CUSTOMER_PROFILES)[number]>()
          .oneOf([...CUSTOMER_PROFILES])
          .required(),
      )
      .required(),
    environments: yup
      .array(
        yup
          .mixed<(typeof METHOD_ENVIRONMENTS)[number]>()
          .oneOf([...METHOD_ENVIRONMENTS])
          .required(),
      )
      .required(),
    imageId: yup.string().uuid().nullable().optional(),
    restrictions: yup.string().trim().max(1000).nullable().defined(),
    capabilities: yup.array(methodCapabilitySchema).required(),
  })
  .required();

export const partnerInputSchema = yup
  .object({
    code: catalogCodeSchema,
    type: yup
      .mixed<PartnerType>()
      .oneOf([...PARTNER_TYPES])
      .required(),
    nameFr: yup.string().trim().min(1).max(120).required(),
    nameEn: yup.string().trim().min(1).max(120).required(),
    countryCode: isoCountryCodeSchema,
    status: yup
      .mixed<PartnerStatus>()
      .oneOf([...PARTNER_STATUSES])
      .required(),
    contacts: yup.array(partnerContactSchema).max(20).required(),
    contracts: yup.array(partnerContractSchema).required(),
    methods: yup.array(paymentMethodSchema).required(),
  })
  .required();

export const catalogDraftSchema = yup
  .object({
    revision: yup.number().integer().min(0).required(),
    countries: yup
      .array(
        yup
          .object({
            code: isoCountryCodeSchema,
            isOpen: yup.boolean().required(),
          })
          .required(),
      )
      .required(),
    currencies: yup
      .array(
        yup
          .object({
            code: yup
              .mixed<CurrencyCode>()
              .oneOf([...ISO_4217_CURRENCY_CODES])
              .required(),
            isOpen: yup.boolean().required(),
          })
          .required(),
      )
      .required(),
    partners: yup.array(partnerInputSchema).required(),
  })
  .required();

export const createCatalogDraftSchema = yup
  .object({
    sourceVersion: yup.number().integer().positive().optional(),
    template: yup
      .mixed<PartnerCatalogTemplate>()
      .oneOf([...PARTNER_CATALOG_TEMPLATES])
      .optional(),
  })
  .test(
    "draft-source",
    "validation.catalog.draftSource",
    (value) => !(value?.sourceVersion !== undefined && value.template),
  )
  .required();

export const publicationRequestSchema = yup
  .object({
    revision: yup.number().integer().min(0).required(),
    stepUpProof: yup.string().min(1).max(8192).required(),
    qualificationAttestation: yup
      .object()
      .required()
      .test(
        "qualification-notes",
        "validation.catalog.qualification",
        (value) =>
          Boolean(
            value &&
            Object.keys(value).length > 0 &&
            Object.values(value).every(
              (note) =>
                typeof note === "string" &&
                note.trim().length >= 5 &&
                note.length <= 2000 &&
                NO_CONTACT_OR_URL_PATTERN.test(note),
            ),
          ),
      ),
  })
  .required();

export const publicationApprovalRequestSchema = yup
  .object({
    stepUpProof: yup.string().min(1).max(8192).required(),
  })
  .required();

export const emergencySuspensionRequestSchema = yup
  .object({
    reason: yup
      .string()
      .trim()
      .min(5)
      .max(1000)
      .matches(NO_CONTACT_OR_URL_PATTERN)
      .required(),
    stepUpProof: yup.string().min(1).max(8192).required(),
  })
  .required();

/** Réponses de `partner-service` consommées par les portails ; reflètent les DTO réels du contrôleur. */
export interface CatalogLimitView {
  currencyCode: CurrencyCode;
  minimumAmountMinor: string;
  maximumAmountMinor: string;
  validFrom: string;
  validTo: string | null;
}

export interface CatalogCapabilityView {
  code: MethodCapabilityCode;
  supported: boolean;
  supportsPartial: boolean;
  limits: CatalogLimitView[];
}

export interface CatalogMethodView {
  code: string;
  type: PaymentMethodType;
  nameFr: string;
  nameEn: string;
  status: PaymentMethodStatus;
  countryCodes: string[];
  currencyCodes: CurrencyCode[];
  channels: (typeof METHOD_CHANNELS)[number][];
  customerProfiles: (typeof CUSTOMER_PROFILES)[number][];
  environments: (typeof METHOD_ENVIRONMENTS)[number][];
  imageId: string | null;
  imageUrl: string | null;
  capabilities: CatalogCapabilityView[];
}

export interface CatalogPartnerView {
  code: string;
  type: PartnerType;
  nameFr: string;
  nameEn: string;
  countryCode: string;
  status: PartnerStatus;
  methods: CatalogMethodView[];
}

/** `GET /catalog/active` : version publiée, sans contacts ni restrictions. */
export interface ActiveCatalogResponse {
  status: "PUBLISHED" | "UNINITIALIZED";
  catalogVersion: number;
  publishedAt?: string | null;
  countries: string[];
  currencies: string[];
  partners: CatalogPartnerView[];
}

/** `GET /catalog/matrix` : une ligne par méthode de la version publiée. */
export interface CatalogMatrixResponse {
  catalogVersion: number;
  items: Array<{
    partnerCode: string;
    partnerNameFr: string;
    partnerNameEn: string;
    partnerStatus: PartnerStatus;
    method: CatalogMethodView;
  }>;
}

/** `GET /catalog/versions` : versions publiées conservées, immuables ; `before` est un numéro de version. */
export interface PublishedCatalogVersionSummary {
  catalogVersion: number;
  publishedAt: string | null;
  sourceVersion: number | null;
  isActive: boolean;
}

export interface PublishedCatalogVersionsPage {
  items: PublishedCatalogVersionSummary[];
  nextBefore: number | null;
}

/** `GET /catalog/versions/:version` : lecture seule. */
export type PublishedCatalogVersionResponse = ActiveCatalogResponse & {
  isActive: boolean;
};

export interface CatalogDraftSummary {
  id: string;
  revision: number;
  sourceVersion: number | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogDraftCreated {
  id: string;
  revision: number;
  sourceVersion: number | null;
}

/** `GET /catalog/drafts/:id` : brouillon complet, contacts déchiffrés ; ne jamais journaliser. */
export interface CatalogDraftDetail {
  id: string;
  revision: number;
  sourceVersion: number | null;
  createdBy: string;
  createdAt: string;
  countries: { code: string; isOpen: boolean }[];
  currencies: { code: CurrencyCode; isOpen: boolean }[];
  partners: Array<
    Omit<PartnerInput, "methods"> & {
      methods: Array<
        Omit<PaymentMethodInput, "capabilities" | "imageId"> & {
          imageId: string | null;
          imageUrl: string | null;
          capabilities: MethodCapabilityInput[];
        }
      >;
    }
  >;
}

export interface CatalogDraftSaved {
  id: string;
  revision: number;
  partnerCount: number;
}

export interface PublicationRequestCreated {
  id: string;
  status: "PENDING";
  expiresAt: string;
}

export interface PublicationRequestSummary {
  id: string;
  catalogVersionId: string;
  revision: number;
  requestedBy: string;
  qualificationAttestation: Record<string, string>;
  requestedAt: string;
  expiresAt: string;
}

export interface PublicationApproved {
  status: "PUBLISHED";
  catalogVersion: number;
}

export interface EmergencySuspensionResult {
  status: "SUSPENDED";
  catalogVersion: number;
}

export interface CatalogHistoryEntry {
  id: string;
  catalogVersionId: string | null;
  actorId: string | null;
  action: string;
  entityType: string;
  entityCode: string | null;
  reason: string | null;
  changes: unknown;
  createdAt: string;
}

export interface CatalogHistoryPage {
  items: CatalogHistoryEntry[];
  nextBefore: string | null;
}

export interface PublishedCatalogVersionSummary {
  catalogVersion: number;
  publishedAt: string | null;
  sourceVersion: number | null;
  isActive: boolean;
}

export interface PublishedCatalogVersionPage {
  items: PublishedCatalogVersionSummary[];
  nextBefore: number | null;
}

export type PublishedCatalogVersionDetail = Omit<
  ActiveCatalogResponse,
  "status"
> & {
  status: "PUBLISHED";
  isActive: boolean;
};

export const PARTNER_EVENT_NAMES = [
  "CatalogVersionPublished",
  "MethodActivated",
  "MethodSuspended",
  "MethodReactivated",
  "MethodDeactivated",
  "PartnerSuspended",
  "PartnerReactivated",
  "CapabilityChanged",
] as const;
export type PartnerEventName = (typeof PARTNER_EVENT_NAMES)[number];

export interface PartnerDomainEvent {
  eventId: string;
  type: PartnerEventName;
  version: 1;
  occurredAt: string;
  producer: "partner-service";
  aggregateType: "CatalogVersion";
  aggregateId: string;
  sequence: number;
  correlationId: string;
  payload: {
    catalogVersion: number;
    partnerCode?: string;
    methodCode?: string;
    capabilityCode?: MethodCapabilityCode;
  };
}

export interface PartnerCatalogSnapshot {
  status: "PUBLISHED" | "UNINITIALIZED";
  catalogVersion: number;
  publishedAt: string | null;
  countries: string[];
  currencies: string[];
  partners: Array<{
    code: string;
    nameFr: string;
    nameEn: string;
    status: string;
    methods: Array<{
      code: string;
      nameFr: string;
      nameEn: string;
      status: string;
      countryCodes: string[];
      currencyCodes: string[];
      environments: string[];
      imageId: string | null;
      imageUrl: string | null;
    }>;
  }>;
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const partnerDomainEventSchema = yup
  .object({
    eventId: yup.string().matches(uuidPattern).required(),
    type: yup.mixed<PartnerEventName>().oneOf(PARTNER_EVENT_NAMES).required(),
    version: yup.number().integer().oneOf([1]).required(),
    occurredAt: yup.string().datetime().required(),
    producer: yup
      .mixed<"partner-service">()
      .oneOf(["partner-service"])
      .required(),
    aggregateType: yup
      .mixed<"CatalogVersion">()
      .oneOf(["CatalogVersion"])
      .required(),
    aggregateId: yup.string().matches(uuidPattern).required(),
    sequence: yup.number().integer().min(1).required(),
    correlationId: yup.string().trim().min(1).max(128).required(),
    payload: yup
      .object({
        catalogVersion: yup.number().integer().min(0).required(),
        partnerCode: catalogCodeSchema.optional(),
        methodCode: catalogCodeSchema.optional(),
        capabilityCode: yup
          .mixed<MethodCapabilityCode>()
          .oneOf([
            "COLLECTION",
            "REFUND",
            "CANCELLATION",
            "STATUS_CHECK",
            "PAYOUT",
            "TRANSFER",
          ])
          .optional(),
      })
      .noUnknown()
      .required(),
  })
  .noUnknown()
  .required();

const partnerCatalogSnapshotSchema = yup
  .object({
    status: yup
      .mixed<PartnerCatalogSnapshot["status"]>()
      .oneOf(["PUBLISHED", "UNINITIALIZED"])
      .required(),
    catalogVersion: yup.number().integer().min(0).required(),
    publishedAt: yup.string().datetime().nullable().defined(),
    countries: yup.array(yup.string().required()).required(),
    currencies: yup.array(yup.string().required()).required(),
    partners: yup
      .array(
        yup
          .object({
            code: catalogCodeSchema,
            nameFr: yup.string().required(),
            nameEn: yup.string().required(),
            status: yup.string().required(),
            methods: yup
              .array(
                yup
                  .object({
                    code: catalogCodeSchema,
                    nameFr: yup.string().required(),
                    nameEn: yup.string().required(),
                    status: yup.string().required(),
                    countryCodes: yup.array(yup.string().required()).required(),
                    currencyCodes: yup
                      .array(yup.string().required())
                      .required(),
                    environments: yup.array(yup.string().required()).required(),
                    imageId: yup
                      .string()
                      .matches(uuidPattern)
                      .nullable()
                      .defined(),
                    imageUrl: yup.string().max(2048).nullable().defined(),
                  })
                  .noUnknown()
                  .required(),
              )
              .required(),
          })
          .noUnknown()
          .required(),
      )
      .required(),
  })
  .noUnknown()
  .required();

export class PartnerEventValidationError extends Error {
  constructor() {
    super("Invalid partner event.");
    this.name = "PartnerEventValidationError";
  }
}

export class PartnerCatalogSnapshotValidationError extends Error {
  constructor() {
    super("Invalid partner catalog snapshot.");
    this.name = "PartnerCatalogSnapshotValidationError";
  }
}

export function parsePartnerDomainEvent(value: unknown): PartnerDomainEvent {
  try {
    return partnerDomainEventSchema.validateSync(value, {
      abortEarly: false,
      strict: true,
    }) as PartnerDomainEvent;
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      throw new PartnerEventValidationError();
    }
    throw error;
  }
}

export function parsePartnerCatalogSnapshot(
  value: unknown,
): PartnerCatalogSnapshot {
  try {
    return partnerCatalogSnapshotSchema.validateSync(value, {
      abortEarly: false,
      stripUnknown: true,
    }) as PartnerCatalogSnapshot;
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      throw new PartnerCatalogSnapshotValidationError();
    }
    throw error;
  }
}
