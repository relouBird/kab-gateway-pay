import axios from "axios";
import type { CustomerFileStatus } from "@kgpay/contracts/transport";

export const FILE_STATUSES: CustomerFileStatus[] = [
  "BROUILLON",
  "SOUMIS",
  "A_VERIFIER",
  "INCOMPLET",
  "VALIDE",
  "REJETE",
  "SUSPENDU",
  "CLOTURE",
];

export type StepUpOperation = {
  challengeId: string;
  complete: (proof: string) => Promise<void>;
};

export function errorText(error: unknown, t: (key: string) => string): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 409)
      return t("customerFiles.errors.conflict");
    if (error.response?.status === 403)
      return t("customerFiles.errors.forbidden");
    if (error.response?.status === 400)
      return t("customerFiles.errors.invalid");
  }
  return t("customerFiles.errors.generic");
}

export function labelFor(
  labels: { fr: string; en: string },
  language: string,
): string {
  return language.startsWith("fr") ? labels.fr : labels.en;
}

export function statusTone(status: CustomerFileStatus): string {
  if (status === "VALIDE") return "confirmed";
  if (status === "REJETE" || status === "CLOTURE") return "failed";
  if (status === "SUSPENDU") return "action";
  if (status === "INCOMPLET") return "required";
  return "pending";
}
