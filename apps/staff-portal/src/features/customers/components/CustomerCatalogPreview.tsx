import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { CustomerCatalogVersion } from "@kgpay/contracts/transport";
import { buttonClass, fieldClass } from "@kgpay/ui/styles/recipes";
import {
  catalogFilePlaceholderClass,
  catalogHeadingClass,
  catalogHeadingTextClass,
  catalogHeadingTitleClass,
  catalogHelpClass,
  catalogPreviewDocumentsClass,
  catalogPreviewDocumentsTitleClass,
  catalogPreviewFieldsClass,
  catalogSectionClass,
  opsTabsClass,
} from "../customerFileUtils";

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
      className={catalogSectionClass}
    >
      <header className={catalogHeadingClass}>
        <div>
          <h2
            className={catalogHeadingTitleClass}
            id="customer-catalog-preview-title"
          >
            {t("customerFiles.catalogPreview")}
          </h2>
          <p className={catalogHeadingTextClass}>
            {t("customerFiles.catalogPreviewHelp")}
          </p>
        </div>
        <div
          aria-label={t("customerFiles.previewLanguage")}
          className={opsTabsClass}
          role="group"
        >
          {(["fr", "en"] as const).map((language) => (
            <button
              aria-pressed={locale === language}
              className={buttonClass("secondary")}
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
        <p className={catalogHelpClass}>{t("customerFiles.noPreviewFields")}</p>
      ) : (
        <div className={catalogPreviewFieldsClass}>
          {fields.map((field) => (
            <div className={fieldClass.root} key={field.code}>
              <span className={fieldClass.label}>
                {field.label[locale]}
                {field.required ? " *" : ""}
              </span>
              <PreviewInput field={field} locale={locale} />
            </div>
          ))}
        </div>
      )}
      {catalog.documentRequirements.length > 0 ? (
        <div className={catalogPreviewDocumentsClass}>
          <h3 className={catalogPreviewDocumentsTitleClass}>
            {t("customerFiles.documents")}
          </h3>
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
          className={fieldClass.input}
          disabled
          type="date"
        />
      );
    case "COUNTRY":
      return (
        <input
          aria-label={label}
          className={fieldClass.input}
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
          className={fieldClass.input}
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
          className={fieldClass.input}
          disabled
          type="checkbox"
        />
      );
    case "FILE":
      return <p className={catalogFilePlaceholderClass}>{label}</p>;
    case "TEXT":
    default:
      return (
        <input
          aria-label={label}
          className={fieldClass.input}
          maxLength={field.validation?.maxLength}
          minLength={field.validation?.minLength}
          readOnly
          type="text"
        />
      );
  }
}
