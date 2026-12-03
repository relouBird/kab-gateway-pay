import { QueryClient } from "@tanstack/react-query";
import { ApiError, toApiError } from "./http/apiError";

/**
 * Client d'état serveur partagé. Aucune persistance du cache (données personnelles/financières) ;
 * une erreur HTTP 4xx n'est jamais rejouée, seules les pannes réseau et les 5xx le sont, une fois.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        refetchOnWindowFocus: true,
        retry: (failureCount, error) => {
          const apiError =
            error instanceof ApiError ? error : toApiError(error);
          const retryable =
            apiError.kind === "network" ||
            (apiError.status !== null && apiError.status >= 500);
          return retryable && failureCount < 1;
        },
      },
      mutations: { retry: false },
    },
  });
}
