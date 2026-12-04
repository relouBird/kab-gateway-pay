import { useTranslation } from "react-i18next";
import {
  SUPPORTED_LANGUAGES,
  setLanguage,
  type SupportedLanguage,
} from "@kgpay/common";

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation("ui");
  const current = (SUPPORTED_LANGUAGES.find(
    (language) => language === i18n.language,
  ) ?? "fr") as SupportedLanguage;

  return (
    <div
      className="inline-flex overflow-hidden rounded-md border-[1.5px] border-input-line"
      role="group"
      aria-label={t("common.language")}
    >
      {SUPPORTED_LANGUAGES.map((language) => (
        <button
          key={language}
          type="button"
          className="min-h-12 min-w-12 cursor-pointer border-0 bg-transparent font-semibold text-fg [font-family:inherit] aria-pressed:bg-fg aria-pressed:text-page"
          lang={language}
          aria-pressed={language === current}
          onClick={() => setLanguage(language)}
        >
          {language.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
