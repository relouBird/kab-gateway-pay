import type {
  CatalogMethodView,
  CatalogPartnerView,
  CurrencyCode,
  PaymentMethodType,
} from "@kgpay/contracts/transport";
import { toApiError } from "@kgpay/common";

/**
 * Catégories affichées. Le contrat n'a qu'un seul `type` : QR_CODE est une présentation,
 * mais on n'en déduit jamais la famille de paiement tant que le contrat ne les sépare pas.
 */
export const CATEGORY_ORDER: PaymentMethodType[] = [
  "MOBILE_MONEY",
  "CARD",
  "QR_CODE",
];

export interface CatalogRow {
  partnerCode: string;
  partnerNameFr: string;
  partnerNameEn: string;
  partnerStatus: string;
  method: CatalogMethodView;
}

export interface CatalogFilters {
  search: string;
  category: PaymentMethodType | "";
  status: string;
  country: string;
  currency: CurrencyCode | "";
}

export const EMPTY_FILTERS: CatalogFilters = {
  search: "",
  category: "",
  status: "",
  country: "",
  currency: "",
};

export function rowsFromPartners(partners: CatalogPartnerView[]): CatalogRow[] {
  return partners.flatMap((partner) =>
    partner.methods.map((method) => ({
      partnerCode: partner.code,
      partnerNameFr: partner.nameFr,
      partnerNameEn: partner.nameEn,
      partnerStatus: partner.status,
      method,
    })),
  );
}

export function pickName(
  item: { nameFr: string; nameEn: string },
  language: string,
): string {
  return language.startsWith("fr") ? item.nameFr : item.nameEn;
}

export function filterRows(
  rows: CatalogRow[],
  filters: CatalogFilters,
): CatalogRow[] {
  const needle = filters.search.trim().toLowerCase();
  return rows.filter(
    ({ method, partnerCode, partnerNameFr, partnerNameEn }) => {
      if (filters.category && method.type !== filters.category) return false;
      if (filters.status && method.status !== filters.status) return false;
      if (filters.country && !method.countryCodes.includes(filters.country)) {
        return false;
      }
      if (
        filters.currency &&
        !method.currencyCodes.includes(filters.currency)
      ) {
        return false;
      }
      if (!needle) return true;
      return [
        method.code,
        method.nameFr,
        method.nameEn,
        partnerCode,
        partnerNameFr,
        partnerNameEn,
      ].some((value) => value.toLowerCase().includes(needle));
    },
  );
}

export function distinct<T extends string>(values: T[]): T[] {
  return [...new Set(values)].sort();
}

export function statusTone(
  status: string,
): "confirmed" | "pending" | "failed" | "unknown" | "action" {
  if (status === "ACTIVE" || status === "ACTIF") return "confirmed";
  if (status === "SUSPENDUE" || status === "SUSPENDU") return "action";
  if (status === "DESACTIVEE" || status === "ARCHIVE") return "failed";
  if (status === "EN_QUALIFICATION") return "unknown";
  return "pending";
}

export function httpStatus(error: unknown): number | null {
  const apiError = toApiError(error);
  return apiError.kind === "http" ? apiError.status : null;
}

/** Clé i18n générique par statut ; le message serveur n'est jamais affiché. */
export function catalogErrorKey(error: unknown): string {
  const apiError = toApiError(error);
  if (apiError.kind === "network") return "errors.network";
  switch (apiError.status) {
    case 400:
      return "errors.invalid";
    case 401:
    case 403:
      return "errors.forbidden";
    case 404:
      return "errors.notFound";
    case 409:
      return "errors.conflict";
    case 410:
      return "errors.expired";
    case 429:
      return "errors.tooMany";
    default:
      return "errors.generic";
  }
}

export function formatDate(value: string | null, language: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    ...(value.length > 10 ? { timeStyle: "short" as const } : {}),
  }).format(new Date(value));
}
