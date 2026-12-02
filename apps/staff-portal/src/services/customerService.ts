import type { AxiosInstance, AxiosRequestConfig } from "axios";
import type {
  CustomerCatalogVersion,
  CustomerCatalogVersionSummary,
  CustomerCatalogDraftInput,
  CustomerFileListResponse,
  StaffCustomerFileResponse,
} from "@kgpay/contracts/transport";
import { env } from "../config/env";
import { useSessionStore } from "../stores/sessionStore";
import { createAuthClient } from "./http";

export const customerApi: AxiosInstance = createAuthClient(env.customerApiUrl, {
  withCredentials: false,
});
const authenticated = {
  authentication: "access-token",
} satisfies AxiosRequestConfig;

async function data<T>(request: Promise<{ data: T }>): Promise<T> {
  return (await request).data;
}

export const customerService = {
  listFiles: (
    options: {
      status?: string;
      assignedTo?: string;
      search?: string;
      cursor?: string;
      limit?: number;
    } = {},
  ) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(options)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return data<CustomerFileListResponse>(
      customerApi.get(`/customers/files?${params}`, authenticated),
    );
  },
  getFile: (fileId: string) =>
    data<StaffCustomerFileResponse>(
      customerApi.get(
        `/customers/files/${encodeURIComponent(fileId)}`,
        authenticated,
      ),
    ),
  assignToSelf: (fileId: string) =>
    data<{ assignedTo: string }>(
      customerApi.post(
        `/customers/files/${encodeURIComponent(fileId)}/assign`,
        {},
        authenticated,
      ),
    ),
  addComment: (fileId: string, body: string) =>
    customerApi.post(
      `/customers/files/${encodeURIComponent(fileId)}/comments`,
      { body },
      authenticated,
    ),
  requestComplement: (fileId: string, items: string[], message: string) =>
    data<{ status: string }>(
      customerApi.post(
        `/customers/files/${encodeURIComponent(fileId)}/request-complement`,
        { items, message },
        authenticated,
      ),
    ),
  validateFile: (fileId: string, proof: string) =>
    data<{ status: string }>(
      customerApi.post(
        `/customers/files/${encodeURIComponent(fileId)}/validate`,
        {},
        { ...authenticated, headers: { "X-KGPay-Step-Up": proof } },
      ),
    ),
  rejectFile: (
    fileId: string,
    proof: string,
    reasonCode: string,
    detail?: string,
  ) =>
    data<{ status: string }>(
      customerApi.post(
        `/customers/files/${encodeURIComponent(fileId)}/reject`,
        { reasonCode, ...(detail ? { detail } : {}) },
        { ...authenticated, headers: { "X-KGPay-Step-Up": proof } },
      ),
    ),
  changeLifecycle: (
    customerId: string,
    action: "suspend" | "reactivate" | "close",
    proof: string,
    reason?: string,
  ) =>
    data<{ status: string }>(
      customerApi.post(
        `/customers/${encodeURIComponent(customerId)}/${action}`,
        reason ? { reason } : {},
        { ...authenticated, headers: { "X-KGPay-Step-Up": proof } },
      ),
    ),
  readDocument: (
    fileId: string,
    documentId: string,
    version?: number,
    signal?: AbortSignal,
  ) =>
    customerApi.get<Blob>(
      version
        ? `/customers/files/${encodeURIComponent(fileId)}/documents/${encodeURIComponent(documentId)}/versions/${version}/content`
        : `/customers/files/${encodeURIComponent(fileId)}/documents/${encodeURIComponent(documentId)}/content`,
      { ...authenticated, responseType: "blob", signal },
    ),
  listCatalogs: () =>
    data<CustomerCatalogVersionSummary[]>(
      customerApi.get("/customer-catalogs/versions", authenticated),
    ),
  getCatalog: (versionId: string) =>
    data<CustomerCatalogVersion>(
      customerApi.get(
        `/customer-catalogs/versions/${encodeURIComponent(versionId)}`,
        authenticated,
      ),
    ),
  createCatalogDraft: () =>
    data<CustomerCatalogVersion>(
      customerApi.post("/customer-catalogs/drafts", {}, authenticated),
    ),
  saveCatalogDraft: (versionId: string, catalog: CustomerCatalogDraftInput) =>
    data<CustomerCatalogVersion>(
      customerApi.put(
        `/customer-catalogs/drafts/${encodeURIComponent(versionId)}`,
        catalog,
        authenticated,
      ),
    ),
  publishCatalog: (versionId: string, proof: string) =>
    data<{ id: string; version: number; status: "PUBLISHED" }>(
      customerApi.post(
        `/customer-catalogs/drafts/${encodeURIComponent(versionId)}/publish`,
        {},
        { ...authenticated, headers: { "X-KGPay-Step-Up": proof } },
      ),
    ),
};

function readAccessTokenClaims(): Record<string, unknown> | null {
  const token = useSessionStore.getState().accessToken;
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const decoded: unknown = JSON.parse(atob(padded));
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      Array.isArray(decoded)
    ) {
      return null;
    }
    return decoded as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getCurrentStaffIdentityId(): string | null {
  if (useSessionStore.getState().subjectType !== "STAFF") return null;
  const claims = readAccessTokenClaims();
  return claims?.typ === "STAFF" && typeof claims.sub === "string"
    ? claims.sub
    : null;
}

export function hasCustomerPermission(permission: string): boolean {
  const claims = readAccessTokenClaims();
  if (!claims) return false;
  if (
    Array.isArray(claims.roles) &&
    claims.roles.includes("GLOBAL_SUPER_ADMIN")
  ) {
    return true;
  }
  return (
    Array.isArray(claims.permissions) && claims.permissions.includes(permission)
  );
}
