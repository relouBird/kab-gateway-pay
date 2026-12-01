import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CustomerCatalogVersion } from "@kgpay/contracts/transport";

type PreviewLocale = "fr" | "en";

export function CustomerCatalogPreview({
  catalog,
}: {
  catalog: CustomerCatalogVersion;
}) {
  const { t } = useTranslation();
  const [locale, setLocale] = useState<PreviewLocale>("fr");
  const fields = catalog.formFields.filter((field) => !field.archived);

  return (
    <section
      aria-labelledby="customer-catalog-preview-title"
      className="customer-catalog__preview"
    >
      <header className="customer-catalog__section-heading">
        <div>
          <h2 id="customer-catalog-preview-title">
            {t("customerFiles.catalogPreview")}
          </h2>
          <p>{t("customerFiles.catalogPreviewHelp")}</p>
        </div>
        <div
          aria-label={t("customerFiles.previewLanguage")}
          className="customer-ops__tabs"
          role="group"
        >
          {(["fr", "en"] as const).map((language) => (
            <button
              aria-pressed={locale === language}
              className="btn btn--secondary"
              key={language}
              onClick={() => setLocale(language)}
              type="button"
            >
              {t(`customerFiles.catalogLanguage.${language}`)}
            </button>
          ))}
        </div>
      </header>
      {fields.length === 0 ? (
        <p className="customer-catalog__empty">
          {t("customerFiles.noPreviewFields")}
        </p>
      ) : (
        <div className="customer-catalog__preview-fields">
          {fields.map((field) => (
            <div className="field" key={field.code}>
              <span className="field__label">
                {field.label[locale]}
                {field.required ? " *" : ""}
              </span>
              <PreviewInput field={field} locale={locale} />
            </div>
          ))}
        </div>
      )}
      {catalog.documentRequirements.length > 0 ? (
        <div className="customer-catalog__preview-documents">
          <h3>{t("customerFiles.documents")}</h3>
          <ul>
            {catalog.documentRequirements.map((requirement) => (
              <li key={requirement.code}>
                {requirement.label[locale]}
                {requirement.required ? " *" : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function PreviewInput({
  field,
  locale,
}: {
  field: CustomerCatalogVersion["formFields"][number];
  locale: PreviewLocale;
}) {
  const label = field.label[locale];
  switch (field.type) {
    case "DATE":
      return (
        <input
          aria-label={label}
          className="field__input"
          disabled
          type="date"
        />
      );
    case "COUNTRY":
      return (
        <input
          aria-label={label}
          className="field__input"
          disabled
          placeholder="XX"
          readOnly
        />
      );
    case "SINGLE_SELECT":
    case "MULTI_SELECT":
      return (
        <select
          aria-label={label}
          className="field__input"
          disabled
          multiple={field.type === "MULTI_SELECT"}
        >
          <option value="">{label}</option>
          {(field.options ?? []).map((option) => (
            <option key={option.code} value={option.code}>
              {option.label[locale]}
            </option>
          ))}
        </select>
      );
    case "BOOLEAN":
      return (
        <input
          aria-label={label}
          className="field__input"
          disabled
          type="checkbox"
        />
      );
    case "FILE":
      return <p className="customer-catalog__file-placeholder">{label}</p>;
    case "TEXT":
    default:
      return (
        <input
          aria-label={label}
          className="field__input"
          maxLength={field.validation?.maxLength}
          minLength={field.validation?.minLength}
          readOnly
          type="text"
        />
      );
  }
}
