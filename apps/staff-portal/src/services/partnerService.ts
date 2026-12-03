import type { AxiosInstance, AxiosRequestConfig } from "axios";
import type {
  ActiveCatalogResponse,
  CatalogDraftDetail,
  CatalogDraftInput,
  CatalogDraftSaved,
  CatalogDraftCreated,
  CatalogDraftSummary,
  CatalogHistoryPage,
  CatalogMatrixResponse,
  CreateCatalogDraftRequest,
  EmergencySuspensionRequest,
  EmergencySuspensionResult,
  PartnerMediaAsset,
  PublicationApprovalRequest,
  PublicationApproved,
  PublicationRequest,
  PublicationRequestCreated,
  PublicationRequestSummary,
  PublishedCatalogVersionResponse,
  PublishedCatalogVersionsPage,
} from "@kgpay/contracts/transport";
import { env } from "../config/env";
import { createAuthClient } from "./http";
import { hasCustomerPermission } from "./customerService";

export const partnerApi: AxiosInstance = createAuthClient(env.partnerApiUrl, {
  withCredentials: false,
});
const authenticated = {
  authentication: "access-token",
} satisfies AxiosRequestConfig;

async function data<T>(request: Promise<{ data: T }>): Promise<T> {
  return (await request).data;
}

function pageParams(options: { limit?: number; before?: string | number }) {
  const params = new URLSearchParams();
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.before !== undefined)
    params.set("before", String(options.before));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const partnerService = {
  getActive: () =>
    data<ActiveCatalogResponse>(
      partnerApi.get("/catalog/active", authenticated),
    ),
  getMatrix: () =>
    data<CatalogMatrixResponse>(
      partnerApi.get("/catalog/matrix", authenticated),
    ),
  listVersions: (options: { limit?: number; before?: number } = {}) =>
    data<PublishedCatalogVersionsPage>(
      partnerApi.get(`/catalog/versions${pageParams(options)}`, authenticated),
    ),
  getVersion: (version: number) =>
    data<PublishedCatalogVersionResponse>(
      partnerApi.get(`/catalog/versions/${version}`, authenticated),
    ),
  listDrafts: () =>
    data<CatalogDraftSummary[]>(
      partnerApi.get("/catalog/drafts", authenticated),
    ),
  getDraft: (id: string) =>
    data<CatalogDraftDetail>(
      partnerApi.get(
        `/catalog/drafts/${encodeURIComponent(id)}`,
        authenticated,
      ),
    ),
  createDraft: (request: CreateCatalogDraftRequest) =>
    data<CatalogDraftCreated>(
      partnerApi.post("/catalog/drafts", request, authenticated),
    ),
  saveDraft: (id: string, input: CatalogDraftInput) =>
    data<CatalogDraftSaved>(
      partnerApi.put(
        `/catalog/drafts/${encodeURIComponent(id)}`,
        input,
        authenticated,
      ),
    ),
  requestPublication: (id: string, request: PublicationRequest) =>
    data<PublicationRequestCreated>(
      partnerApi.post(
        `/catalog/drafts/${encodeURIComponent(id)}/publication-requests`,
        request,
        authenticated,
      ),
    ),
  listPublicationRequests: () =>
    data<PublicationRequestSummary[]>(
      partnerApi.get("/catalog/publication-requests", authenticated),
    ),
  approvePublication: (id: string, request: PublicationApprovalRequest) =>
    data<PublicationApproved>(
      partnerApi.post(
        `/catalog/publication-requests/${encodeURIComponent(id)}/approve`,
        request,
        authenticated,
      ),
    ),
  history: (options: { limit?: number; before?: string } = {}) =>
    data<CatalogHistoryPage>(
      partnerApi.get(`/catalog/history${pageParams(options)}`, authenticated),
    ),
  suspendPartner: (code: string, request: EmergencySuspensionRequest) =>
    data<EmergencySuspensionResult>(
      partnerApi.post(
        `/catalog/partners/${encodeURIComponent(code)}/suspend`,
        request,
        authenticated,
      ),
    ),
  suspendMethod: (code: string, request: EmergencySuspensionRequest) =>
    data<EmergencySuspensionResult>(
      partnerApi.post(
        `/catalog/methods/${encodeURIComponent(code)}/suspend`,
        request,
        authenticated,
      ),
    ),
  listMedia: () =>
    data<PartnerMediaAsset[]>(partnerApi.get("/catalog/media", authenticated)),
  uploadMedia: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return data<PartnerMediaAsset>(
      partnerApi.post("/catalog/media", form, authenticated),
    );
  },
};

/** Garde d'ergonomie uniquement : le backend contrôle chaque permission. */
export function hasPartnerPermission(permission: string): boolean {
  return hasCustomerPermission(permission);
}

/** Les médias sont publics et immuables ; l'URL relative vient du backend. */
export function partnerMediaUrl(path: string | null): string | null {
  return path ? `${env.partnerApiUrl}${path}` : null;
}
