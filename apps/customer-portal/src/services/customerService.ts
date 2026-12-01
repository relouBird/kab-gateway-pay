import type { AxiosInstance } from "axios";
import type {
  CustomerCatalogVersion,
  CustomerFileResponse,
  CustomerSelfResponse,
  CustomerTimelineEvent,
} from "@kgpay/contracts/transport";
import { env } from "../config/env";
import i18n from "../i18n";
import { isAccessTokenExpiring, useSessionStore } from "../stores/sessionStore";
import { createHttpClient } from "./http/createHttpClient";
import { refreshAuthSession } from "./http/authApi";

export const customerApi: AxiosInstance = createHttpClient({
  baseURL: env.customerApiUrl,
  withCredentials: false,
  getAccessToken: () => useSessionStore.getState().accessToken,
  isAccessTokenExpiring,
  getLanguage: () => i18n.language,
  refreshAccessToken: refreshAuthSession,
  defaultHeaders: { "X-KGPay-Portal": "CUSTOMER" },
});

const authenticated = { authentication: "access-token" as const };

async function data<T>(request: Promise<{ data: T }>): Promise<T> {
  return (await request).data;
}

export const customerService = {
  getMe: () =>
    data<CustomerSelfResponse>(customerApi.get("/customers/me", authenticated)),
  getFile: () =>
    data<CustomerFileResponse>(
      customerApi.get("/customers/me/file", authenticated),
    ),
  getTimeline: () =>
    data<CustomerTimelineEvent[]>(
      customerApi.get("/customers/me/file/timeline", authenticated),
    ),
  getCatalog: (versionId: string) =>
    data<CustomerCatalogVersion>(
      customerApi.get(
        `/customer-catalogs/versions/${encodeURIComponent(versionId)}`,
        authenticated,
      ),
    ),
  saveProfile: (expectedVersion: number, values: Record<string, unknown>) =>
    data<{ profileVersion: number }>(
      customerApi.put(
        "/customers/me/file/profile",
        { expectedVersion, values },
        authenticated,
      ),
    ),
  uploadDocument: (
    requirementCode: string,
    file: File,
    onUploadProgress?: (percent: number) => void,
  ) => {
    const formData = new FormData();
    formData.append("requirementCode", requirementCode);
    formData.append("file", file);
    return data<{ documentId: string; version: number }>(
      customerApi.post("/customers/me/file/documents", formData, {
        ...authenticated,
        onUploadProgress: (event) => {
          if (event.total)
            onUploadProgress?.(Math.round((event.loaded / event.total) * 100));
        },
      }),
    );
  },
  readDocument: (documentId: string, signal?: AbortSignal) =>
    customerApi.get<Blob>(
      `/customers/me/file/documents/${encodeURIComponent(documentId)}/content`,
      { ...authenticated, responseType: "blob", signal },
    ),
  deleteDocument: (documentId: string) =>
    customerApi.delete(
      `/customers/me/file/documents/${encodeURIComponent(documentId)}`,
      authenticated,
    ),
  submit: () =>
    data<{ status: string; missingItems: string[] }>(
      customerApi.post("/customers/me/file/submit", {}, authenticated),
    ),
  reapply: () =>
    data<{ fileId: string }>(
      customerApi.post("/customers/me/file/reapply", {}, authenticated),
    ),
};
