import { toApiError } from "./http/apiError";

export function customerFileErrorKey(error: unknown): string {
  const apiError = toApiError(error);
  if (apiError.status === 409) return "file.errors.conflict";
  if (apiError.status === 503) return "file.errors.uploadUnavailable";
  if (apiError.status === 413) return "file.errors.uploadRefused";
  if (apiError.status === 400) return "file.errors.invalid";
  return apiError.kind === "network"
    ? "file.errors.network"
    : "file.errors.generic";
}
