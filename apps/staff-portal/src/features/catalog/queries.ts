import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { partnerService } from "../../services/partnerService";

/** Clés regroupées sous « catalog » pour invalider l'ensemble après une mutation. */
export const catalogKeys = {
  all: ["catalog"] as const,
  active: ["catalog", "active"] as const,
  matrix: ["catalog", "matrix"] as const,
  versions: ["catalog", "versions"] as const,
  version: (version: number) => ["catalog", "version", version] as const,
  drafts: ["catalog", "drafts"] as const,
  draft: (id: string) => ["catalog", "draft", id] as const,
  requests: ["catalog", "requests"] as const,
  history: ["catalog", "history"] as const,
  media: ["catalog", "media"] as const,
};

export const useActiveCatalog = (enabled = true) =>
  useQuery({
    queryKey: catalogKeys.active,
    queryFn: () => partnerService.getActive(),
    enabled,
  });

export const useCatalogMatrix = (enabled = true) =>
  useQuery({
    queryKey: catalogKeys.matrix,
    queryFn: () => partnerService.getMatrix(),
    enabled,
  });

export const useVersions = (enabled = true) =>
  useInfiniteQuery({
    queryKey: catalogKeys.versions,
    queryFn: ({ pageParam }) =>
      partnerService.listVersions(
        pageParam === undefined ? {} : { before: pageParam },
      ),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    enabled,
  });

export const useVersion = (version: number | null) =>
  useQuery({
    queryKey: catalogKeys.version(version ?? 0),
    queryFn: () => partnerService.getVersion(version as number),
    enabled: version !== null,
  });

export const useDrafts = (enabled = true) =>
  useQuery({
    queryKey: catalogKeys.drafts,
    queryFn: () => partnerService.listDrafts(),
    enabled,
  });

export const useDraft = (id: string) =>
  useQuery({
    queryKey: catalogKeys.draft(id),
    queryFn: () => partnerService.getDraft(id),
    // Le brouillon est édité localement ; pas de rafraîchissement implicite qui écraserait la saisie.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

export const usePublicationRequests = (enabled = true) =>
  useQuery({
    queryKey: catalogKeys.requests,
    queryFn: () => partnerService.listPublicationRequests(),
    enabled,
  });

export const useHistory = (enabled = true) =>
  useInfiniteQuery({
    queryKey: catalogKeys.history,
    queryFn: ({ pageParam }) =>
      partnerService.history(
        pageParam === undefined ? {} : { before: pageParam },
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextBefore ?? undefined,
    enabled,
  });

export const useMedia = (enabled = true) =>
  useQuery({
    queryKey: catalogKeys.media,
    queryFn: () => partnerService.listMedia(),
    enabled,
  });
