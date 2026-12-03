import i18n, { type Resource } from "i18next";
import { initReactI18next } from "react-i18next";

export const SUPPORTED_LANGUAGES = ["fr", "en"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const STORAGE_KEY = "kgpay.locale";
const FALLBACK_LANGUAGE: SupportedLanguage = "fr";

function toSupported(
  value: string | null | undefined,
): SupportedLanguage | null {
  const prefix = value?.toLowerCase().split("-")[0];
  return SUPPORTED_LANGUAGES.find((language) => language === prefix) ?? null;
}

/** Préférence enregistrée, sinon langue du navigateur, sinon français. */
export function detectLanguage(): SupportedLanguage {
  try {
    const stored = toSupported(window.localStorage.getItem(STORAGE_KEY));
    if (stored) return stored;
  } catch {
    // Stockage indisponible : on retombe sur la langue du navigateur.
  }
  for (const candidate of navigator.languages ?? [navigator.language]) {
    const supported = toSupported(candidate);
    if (supported) return supported;
  }
  return FALLBACK_LANGUAGE;
}

/** Langue active, bornée à celles que le backend accepte pour les e-mails (`fr` | `en`). */
export function currentLanguage(): SupportedLanguage {
  return toSupported(i18n.language) ?? FALLBACK_LANGUAGE;
}

export function setLanguage(language: SupportedLanguage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // La préférence de langue n'est pas essentielle.
  }
  void i18n.changeLanguage(language);
}

function syncDocumentLanguage(language: string): void {
  document.documentElement.lang = toSupported(language) ?? FALLBACK_LANGUAGE;
}

/** Initialise l'instance i18next unique du portail ; `ui` est l'espace de noms de `@kgpay/ui`. */
export function initI18n(resources: Resource): typeof i18n {
  void i18n.use(initReactI18next).init({
    resources,
    lng: detectLanguage(),
    fallbackLng: FALLBACK_LANGUAGE,
    supportedLngs: [...SUPPORTED_LANGUAGES],
    interpolation: { escapeValue: false },
  });
  syncDocumentLanguage(i18n.language);
  i18n.on("languageChanged", syncDocumentLanguage);
  return i18n;
}

export { i18n };
