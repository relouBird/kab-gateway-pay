import { createHttpClient } from "@kgpay/common";
import type { AxiosInstance, AxiosRequestConfig } from "axios";
import { env } from "../config/env";
import i18n from "../i18n";
import { isAccessTokenExpiring, useSessionStore } from "../stores/sessionStore";

type RefreshHandler = () => Promise<string | null>;
let refreshHandler: RefreshHandler = () => Promise.resolve(null);

/** Branche la logique de refresh sans import circulaire avec les services d'auth. */
export function registerRefreshHandler(handler: RefreshHandler): void {
  refreshHandler = handler;
}

/** Instance Axios du portail personnel pour un service ; une instance par service, jamais par requête. */
export function createAuthClient(
  baseURL = env.authApiUrl,
  options: { withCredentials?: boolean } = {},
): AxiosInstance {
  return createHttpClient({
    baseURL,
    withCredentials: options.withCredentials,
    getAccessToken: () => useSessionStore.getState().accessToken,
    isAccessTokenExpiring,
    getLanguage: () => i18n.language,
    refreshAccessToken: () => refreshHandler(),
    defaultHeaders: { "X-KGPay-Portal": "STAFF" },
  });
}

export const authApi = createAuthClient();
export const authenticated = {
  authentication: "access-token",
} satisfies AxiosRequestConfig;
