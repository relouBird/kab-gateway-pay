import { useYupForm as useSharedYupForm } from "@kgpay/common";
import { env } from "../config/env";

type SharedOptions = Parameters<typeof useSharedYupForm>[0];

/** Formulaire Yup partagé, avec la longueur minimale de mot de passe de l'environnement. */
export function useYupForm<T extends Record<string, string>>(
  options: Omit<SharedOptions, "initialValues" | "passwordMinLength"> & {
    initialValues: T;
  },
) {
  return useSharedYupForm<T>({
    passwordMinLength: env.passwordMinLength,
    ...options,
  });
}
