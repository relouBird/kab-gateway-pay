import type {
  CatalogDraftDetail,
  CatalogDraftInput,
  CurrencyCode,
  MethodCapabilityCode,
  PartnerInput,
  PaymentMethodInput,
} from "@kgpay/contracts/transport";
import {
  catalogDraftSchema,
  METHOD_CAPABILITIES,
} from "@kgpay/contracts/transport";
import { parseMoneyInput, toMoneyInput } from "@kgpay/common";

/**
 * Modèle d'édition du brouillon : les champs de liste et de montant restent du texte
 * pour la saisie, et ne sont convertis (unités mineures, sans flottant) qu'à l'enregistrement.
 */
export interface LimitForm {
  currencyCode: string;
  min: string;
  max: string;
  validFrom: string;
  validTo: string;
}

export interface CapabilityForm {
  code: MethodCapabilityCode;
  supported: boolean;
  supportsPartial: boolean;
  limits: LimitForm[];
}

export interface MethodForm extends Omit<
  PaymentMethodInput,
  "capabilities" | "countryCodes" | "currencyCodes" | "imageId" | "restrictions"
> {
  countryCodes: string;
  currencyCodes: string;
  imageId: string;
  restrictions: string;
  capabilities: CapabilityForm[];
}

export interface ContactForm {
  label: string;
  email: string;
  phone: string;
}

export interface ContractForm {
  reference: string;
  validFrom: string;
  validTo: string;
  externalLocation: string;
}

export interface PartnerForm extends Omit<
  PartnerInput,
  "methods" | "contacts" | "contracts"
> {
  contacts: ContactForm[];
  contracts: ContractForm[];
  methods: MethodForm[];
}

export interface DraftForm {
  countries: { code: string; isOpen: boolean }[];
  currencies: { code: string; isOpen: boolean }[];
  partners: PartnerForm[];
}

const splitList = (value: string) =>
  value
    .split(/[\s,;]+/)
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

export function emptyCapability(code: MethodCapabilityCode): CapabilityForm {
  return { code, supported: false, supportsPartial: false, limits: [] };
}

export function emptyLimit(currencyCode = ""): LimitForm {
  return { currencyCode, min: "", max: "", validFrom: "", validTo: "" };
}

export function emptyMethod(): MethodForm {
  return {
    code: "",
    type: "MOBILE_MONEY",
    nameFr: "",
    nameEn: "",
    status: "BROUILLON",
    countryCodes: "",
    currencyCodes: "",
    channels: ["WEB"],
    customerProfiles: ["INDIVIDUAL"],
    environments: ["SANDBOX"],
    imageId: "",
    restrictions: "",
    capabilities: METHOD_CAPABILITIES.map(emptyCapability),
  };
}

export function emptyPartner(): PartnerForm {
  return {
    code: "",
    type: "PROVIDER",
    nameFr: "",
    nameEn: "",
    countryCode: "",
    status: "BROUILLON",
    contacts: [],
    contracts: [],
    methods: [],
  };
}

export function toForm(detail: CatalogDraftDetail): DraftForm {
  return {
    countries: detail.countries.map((item) => ({ ...item })),
    currencies: detail.currencies.map((item) => ({ ...item })),
    partners: detail.partners.map((partner) => ({
      code: partner.code,
      type: partner.type,
      nameFr: partner.nameFr,
      nameEn: partner.nameEn,
      countryCode: partner.countryCode,
      status: partner.status,
      contacts: partner.contacts.map((contact) => ({
        label: contact.label,
        email: contact.email ?? "",
        phone: contact.phone ?? "",
      })),
      contracts: partner.contracts.map((contract) => ({
        reference: contract.reference,
        validFrom: contract.validFrom,
        validTo: contract.validTo ?? "",
        externalLocation: contract.externalLocation ?? "",
      })),
      methods: partner.methods.map((method) => ({
        code: method.code,
        type: method.type,
        nameFr: method.nameFr,
        nameEn: method.nameEn,
        status: method.status,
        countryCodes: method.countryCodes.join(", "),
        currencyCodes: method.currencyCodes.join(", "),
        channels: [...method.channels],
        customerProfiles: [...method.customerProfiles],
        environments: [...method.environments],
        imageId: method.imageId ?? "",
        restrictions: method.restrictions ?? "",
        capabilities: METHOD_CAPABILITIES.map((code) => {
          const found = method.capabilities.find((item) => item.code === code);
          if (!found) return emptyCapability(code);
          return {
            code,
            supported: found.supported,
            supportsPartial: found.supportsPartial,
            limits: found.limits.map((limit) => ({
              currencyCode: limit.currencyCode,
              min: toMoneyInput(limit.minimum),
              max: toMoneyInput(limit.maximum),
              validFrom: limit.validFrom,
              validTo: limit.validTo ?? "",
            })),
          };
        }),
      })),
    })),
  };
}

export type ConversionResult =
  { ok: true; input: CatalogDraftInput } | { ok: false; paths: string[] };

/** Convertit le formulaire vers le contrat ; les montants invalides sont signalés par leur chemin. */
export function toInput(form: DraftForm, revision: number): ConversionResult {
  const paths: string[] = [];
  const partners: PartnerInput[] = form.partners.map((partner, p) => ({
    code: partner.code.trim(),
    type: partner.type,
    nameFr: partner.nameFr,
    nameEn: partner.nameEn,
    countryCode: partner.countryCode.trim().toUpperCase(),
    status: partner.status,
    contacts: partner.contacts.map((contact) => {
      const email = orNull(contact.email);
      const phone = orNull(contact.phone);
      return {
        label: contact.label,
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
      };
    }),
    contracts: partner.contracts.map((contract) => ({
      reference: contract.reference,
      validFrom: contract.validFrom,
      validTo: orNull(contract.validTo),
      externalLocation: orNull(contract.externalLocation),
    })),
    methods: partner.methods.map((method, m) => ({
      code: method.code.trim(),
      type: method.type,
      nameFr: method.nameFr,
      nameEn: method.nameEn,
      status: method.status,
      countryCodes: splitList(method.countryCodes),
      currencyCodes: splitList(method.currencyCodes) as CurrencyCode[],
      channels: method.channels,
      customerProfiles: method.customerProfiles,
      environments: method.environments,
      imageId: orNull(method.imageId),
      restrictions: orNull(method.restrictions),
      capabilities: method.capabilities.map((capability, c) => ({
        code: capability.code,
        supported: capability.supported,
        supportsPartial: capability.supportsPartial,
        limits: capability.limits.map((limit, l) => {
          const currency = limit.currencyCode
            .trim()
            .toUpperCase() as CurrencyCode;
          const where = `partners[${p}].methods[${m}].capabilities[${c}].limits[${l}]`;
          let minimum = parseMoneyInput(limit.min, currency);
          let maximum = parseMoneyInput(limit.max, currency);
          if (minimum === null) {
            paths.push(`${where}.minimum`);
            minimum = "";
          }
          if (maximum === null) {
            paths.push(`${where}.maximum`);
            maximum = "";
          }
          return {
            currencyCode: currency,
            minimum: { amountMinor: minimum, currencyCode: currency },
            maximum: { amountMinor: maximum, currencyCode: currency },
            validFrom: limit.validFrom,
            validTo: orNull(limit.validTo),
          };
        }),
      })),
    })),
  }));
  if (paths.length > 0) return { ok: false, paths };
  return {
    ok: true,
    input: {
      revision,
      countries: form.countries.map((item) => ({
        code: item.code.trim().toUpperCase(),
        isOpen: item.isOpen,
      })),
      currencies: form.currencies.map((item) => ({
        code: item.code.trim().toUpperCase() as CurrencyCode,
        isOpen: item.isOpen,
      })),
      partners,
    },
  };
}

/** Validation locale par le schéma partagé ; seuls les chemins sont retournés (jamais les valeurs). */
export async function validateInput(
  input: CatalogDraftInput,
): Promise<string[]> {
  try {
    await catalogDraftSchema.validate(input, { abortEarly: false });
    return [];
  } catch (caught) {
    const inner = (caught as { inner?: { path?: string }[] }).inner;
    const paths = (inner ?? []).map((item) => item.path ?? "");
    return [...new Set(paths.filter(Boolean))];
  }
}

/** Méthodes ACTIVE : chacune exige une note d'attestation de qualification. */
export function activeMethodCodes(form: DraftForm): string[] {
  return form.partners.flatMap((partner) =>
    partner.methods
      .filter((method) => method.status === "ACTIVE")
      .map((method) => method.code.trim()),
  );
}

export function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}
