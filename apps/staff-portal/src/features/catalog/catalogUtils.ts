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

export const pageClass =
  "mx-auto grid w-[min(100%,1440px)] gap-6 p-[clamp(20px,4vw,40px)] max-[720px]:px-3 max-[720px]:py-5";
export const listClass = "m-0 grid list-none gap-2 p-0";
export const itemClass =
  "flex flex-wrap items-center gap-4 rounded-md border border-line bg-surface p-4";
export const itemMainClass =
  "grid min-w-0 flex-[1_1_220px] gap-1 [overflow-wrap:anywhere]";
export const summaryClass = "m-0 text-fg-muted";
export const stateClass =
  "grid justify-items-center gap-2 rounded-md border border-dashed border-line-strong p-6 text-center text-fg-muted";
export const factsClass =
  "m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-x-4 gap-y-2";
export const tabsClass = "flex flex-wrap gap-1 border-b border-line-strong";
export const tabClass =
  "min-h-11 cursor-pointer border-0 border-b-3 border-transparent bg-transparent px-4 text-fg-muted [font:inherit] aria-selected:border-primary aria-selected:font-semibold aria-selected:text-fg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus";
export const radioClass = "inline-flex min-h-11 items-center gap-2";
export const summaryTriggerClass =
  "min-h-11 cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-focus";
