import { useTranslation } from "react-i18next";
import type {
  CustomerDocumentRequirement,
  CustomerFormField,
} from "@kgpay/contracts/transport";
import { CustomerCatalogTranslations } from "./CustomerCatalogTranslations";

const MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const satisfies readonly CustomerDocumentRequirement["allowedMimeTypes"][number][];

function newRequirement(code: string): CustomerDocumentRequirement {
  return {
    code,
    label: { fr: "Nouvelle pièce", en: "New document" },
    required: false,
    allowedMimeTypes: ["application/pdf"],
  };
}

function nextCode(prefix: string, codes: string[]): string {
  let index = 1;
  while (codes.includes(`${prefix}_${index}`)) index += 1;
  return `${prefix}_${index}`;
}

export function CustomerCatalogDocumentsEditor({
  requirements,
  fields,
  disabled,
  onChange,
}: {
  requirements: CustomerDocumentRequirement[];
  fields: CustomerFormField[];
  disabled: boolean;
  onChange: (requirements: CustomerDocumentRequirement[]) => void;
}) {
  const { t } = useTranslation();
  const updateRequirement = (
    index: number,
    patch: Partial<CustomerDocumentRequirement>,
  ) => {
    onChange(
      requirements.map((requirement, requirementIndex) =>
        requirementIndex === index ? { ...requirement, ...patch } : requirement,
      ),
    );
  };

  return (
    <section
      aria-labelledby="customer-catalog-documents-title"
      className="customer-catalog__section"
    >
      <header className="customer-catalog__section-heading">
        <div>
          <h2 id="customer-catalog-documents-title">
            {t("customerFiles.documentRequirements")}
          </h2>
          <p>{t("customerFiles.catalogDocumentsHelp")}</p>
        </div>
        <button
          className="btn btn--secondary"
          disabled={disabled || requirements.length >= 50}
          onClick={() =>
            onChange([
              ...requirements,
              newRequirement(
                nextCode(
                  "DOCUMENT",
                  requirements.map((requirement) => requirement.code),
                ),
              ),
            ])
          }
          type="button"
        >
          {t("customerFiles.addDocument")}
        </button>
      </header>
      {requirements.length === 0 ? (
        <p className="customer-catalog__empty">
          {t("customerFiles.noCatalogDocuments")}
        </p>
      ) : null}
      <div className="customer-catalog__rows">
        {requirements.map((requirement, index) => {
          const referenced = fields.some(
            (field) => field.type === "FILE" && field.code === requirement.code,
          );
          return (
            <fieldset
              className="customer-catalog__row"
              disabled={disabled}
              key={`document-${index}`}
            >
              <legend>
                {requirement.label.fr ||
                  requirement.code ||
                  t("customerFiles.newDocument")}
              </legend>
              <div className="customer-catalog__row-grid">
                <label className="field">
                  <span className="field__label">
                    {t("customerFiles.documentCode")}
                  </span>
                  <input
                    className="field__input"
                    maxLength={64}
                    pattern="[A-Z][A-Z0-9_]{0,63}"
                    placeholder="IDENTITY_DOCUMENT"
                    required
                    title={t("customerFiles.catalogCodeHelp")}
                    value={requirement.code}
                    onChange={(event) =>
                      updateRequirement(index, {
                        code: event.currentTarget.value,
                      })
                    }
                  />
                  <span className="customer-catalog__help">
                    {t("customerFiles.catalogCodeHelp")}
                  </span>
                </label>
                <label className="customer-catalog__check">
                  <input
                    checked={requirement.required}
                    onChange={(event) =>
                      updateRequirement(index, {
                        required: event.currentTarget.checked,
                      })
                    }
                    type="checkbox"
                  />
                  <span>{t("customerFiles.required")}</span>
                </label>
              </div>
              <CustomerCatalogTranslations
                value={requirement.label}
                disabled={disabled}
                onChange={(label) => updateRequirement(index, { label })}
              />
              <fieldset className="customer-catalog__subsection">
                <legend>{t("customerFiles.allowedFileTypes")}</legend>
                <p className="customer-catalog__help">
                  {t("customerFiles.atLeastOneFileType")}
                </p>
                <div className="customer-catalog__checks">
                  {MIME_TYPES.map((mimeType) => {
                    const checked =
                      requirement.allowedMimeTypes.includes(mimeType);
                    return (
                      <label className="customer-catalog__check" key={mimeType}>
                        <input
                          checked={checked}
                          disabled={
                            checked && requirement.allowedMimeTypes.length === 1
                          }
                          onChange={(event) => {
                            const selected = event.currentTarget.checked
                              ? [...requirement.allowedMimeTypes, mimeType]
                              : requirement.allowedMimeTypes.filter(
                                  (item) => item !== mimeType,
                                );
                            updateRequirement(index, {
                              allowedMimeTypes: selected,
                            });
                          }}
                          type="checkbox"
                        />
                        <span>{t(`customerFiles.mimeTypes.${mimeType}`)}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <button
                className="btn btn--secondary"
                disabled={referenced}
                onClick={() =>
                  onChange(
                    requirements.filter(
                      (_, requirementIndex) => requirementIndex !== index,
                    ),
                  )
                }
                type="button"
              >
                {t("customerFiles.removeDocument")}
              </button>
              {referenced ? (
                <p className="customer-catalog__help">
                  {t("customerFiles.documentInUse")}
                </p>
              ) : null}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}
