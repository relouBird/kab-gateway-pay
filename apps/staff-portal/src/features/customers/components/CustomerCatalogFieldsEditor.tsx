import { useTranslation } from "react-i18next";
import type {
  CustomerFieldType,
  CustomerFormField,
} from "@kgpay/contracts/transport";
import { CustomerCatalogTranslations } from "./CustomerCatalogTranslations";
import { buttonClass } from "@kgpay/ui/styles/recipes";
import {
  catalogCheckClass,
  catalogFieldClass,
  catalogHeadingClass,
  catalogHeadingTextClass,
  catalogHeadingTitleClass,
  catalogHelpClass,
  catalogOptionClass,
  catalogRowClass,
  catalogRowGridClass,
  catalogRowLegendClass,
  catalogRowsClass,
  catalogSectionClass,
  catalogSubsectionClass,
  catalogSubsectionLegendClass,
  checkboxClass,
} from "../customerFileUtils";

const FIELD_TYPES: CustomerFieldType[] = [
  "TEXT",
  "DATE",
  "COUNTRY",
  "SINGLE_SELECT",
  "MULTI_SELECT",
  "BOOLEAN",
  "FILE",
];

function newField(code: string): CustomerFormField {
  return {
    code,
    type: "TEXT",
    label: { fr: "Nouveau champ", en: "New field" },
    required: false,
    archived: false,
  };
}

function nextCode(prefix: string, codes: string[]): string {
  let index = 1;
  while (codes.includes(`${prefix}_${index}`)) index += 1;
  return `${prefix}_${index}`;
}

export function CustomerCatalogFieldsEditor({
  fields,
  disabled,
  onChange,
}: {
  fields: CustomerFormField[];
  disabled: boolean;
  onChange: (fields: CustomerFormField[]) => void;
}) {
  const { t } = useTranslation();
  const updateField = (index: number, patch: Partial<CustomerFormField>) => {
    onChange(
      fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    );
  };

  return (
    <section
      aria-labelledby="customer-catalog-fields-title"
      className={catalogSectionClass}
    >
      <header className={catalogHeadingClass}>
        <div>
          <h2
            className={catalogHeadingTitleClass}
            id="customer-catalog-fields-title"
          >
            {t("customerFiles.fields")}
          </h2>
          <p className={catalogHeadingTextClass}>
            {t("customerFiles.catalogFieldsHelp")}
          </p>
        </div>
        <button
          className={buttonClass("secondary")}
          disabled={disabled || fields.length >= 200}
          onClick={() =>
            onChange([
              ...fields,
              newField(
                nextCode(
                  "NEW_FIELD",
                  fields.map((field) => field.code),
                ),
              ),
            ])
          }
          type="button"
        >
          {t("customerFiles.addField")}
        </button>
      </header>
      {fields.length === 0 ? (
        <p className={catalogHelpClass}>{t("customerFiles.noCatalogFields")}</p>
      ) : null}
      <div className={catalogRowsClass}>
        {fields.map((field, index) => (
          <fieldset
            className={catalogRowClass}
            disabled={disabled}
            key={`field-${index}`}
          >
            <legend className={catalogRowLegendClass}>
              {field.label.fr || field.code || t("customerFiles.newField")}
            </legend>
            <div className={catalogRowGridClass}>
              <label className={catalogFieldClass.root}>
                <span className={catalogFieldClass.label}>
                  {t("customerFiles.fieldCode")}
                </span>
                <input
                  className={catalogFieldClass.input}
                  maxLength={64}
                  pattern="[A-Z][A-Z0-9_]{0,63}"
                  placeholder="FULL_NAME"
                  required
                  title={t("customerFiles.catalogCodeHelp")}
                  value={field.code}
                  onChange={(event) =>
                    updateField(index, { code: event.currentTarget.value })
                  }
                />
                <span className={catalogHelpClass}>
                  {t("customerFiles.catalogCodeHelp")}
                </span>
              </label>
              <label className={catalogFieldClass.root}>
                <span className={catalogFieldClass.label}>
                  {t("customerFiles.fieldType")}
                </span>
                <select
                  className={catalogFieldClass.input}
                  value={field.type}
                  onChange={(event) => {
                    const type = FIELD_TYPES.find(
                      (candidate) => candidate === event.currentTarget.value,
                    );
                    if (!type) return;
                    updateField(index, {
                      type,
                      ...(type === "SINGLE_SELECT" || type === "MULTI_SELECT"
                        ? {
                            options: field.options?.length
                              ? field.options
                              : [
                                  {
                                    code: "OPTION_1",
                                    label: {
                                      fr: "Option",
                                      en: "Option",
                                    },
                                  },
                                ],
                          }
                        : { options: undefined }),
                      ...(type === "TEXT"
                        ? { validation: field.validation }
                        : { validation: undefined }),
                    });
                  }}
                >
                  {FIELD_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {t(`customerFiles.fieldTypes.${type}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className={catalogCheckClass}>
                <input
                  checked={field.required}
                  className={checkboxClass}
                  onChange={(event) =>
                    updateField(index, {
                      required: event.currentTarget.checked,
                    })
                  }
                  type="checkbox"
                />
                <span>{t("customerFiles.required")}</span>
              </label>
              <label className={catalogCheckClass}>
                <input
                  checked={field.archived}
                  className={checkboxClass}
                  onChange={(event) =>
                    updateField(index, {
                      archived: event.currentTarget.checked,
                    })
                  }
                  type="checkbox"
                />
                <span>{t("customerFiles.archiveField")}</span>
              </label>
            </div>
            <CustomerCatalogTranslations
              value={field.label}
              disabled={disabled}
              onChange={(label) => updateField(index, { label })}
            />
            {field.type === "TEXT" ? (
              <div className={catalogRowGridClass}>
                <label className={catalogFieldClass.root}>
                  <span className={catalogFieldClass.label}>
                    {t("customerFiles.minLength")}
                  </span>
                  <input
                    className={catalogFieldClass.input}
                    max={2000}
                    min={0}
                    type="number"
                    value={field.validation?.minLength ?? ""}
                    onChange={(event) =>
                      updateField(index, {
                        validation: {
                          ...field.validation,
                          ...(event.currentTarget.value === ""
                            ? { minLength: undefined }
                            : { minLength: Number(event.currentTarget.value) }),
                        },
                      })
                    }
                  />
                </label>
                <label className={catalogFieldClass.root}>
                  <span className={catalogFieldClass.label}>
                    {t("customerFiles.maxLength")}
                  </span>
                  <input
                    className={catalogFieldClass.input}
                    max={2000}
                    min={1}
                    type="number"
                    value={field.validation?.maxLength ?? ""}
                    onChange={(event) =>
                      updateField(index, {
                        validation: {
                          ...field.validation,
                          ...(event.currentTarget.value === ""
                            ? { maxLength: undefined }
                            : { maxLength: Number(event.currentTarget.value) }),
                        },
                      })
                    }
                  />
                </label>
              </div>
            ) : null}
            {field.type === "SINGLE_SELECT" || field.type === "MULTI_SELECT" ? (
              <CatalogFieldOptions
                field={field}
                onChange={(options) => updateField(index, { options })}
              />
            ) : null}
            {field.type === "FILE" ? (
              <p className={catalogHelpClass}>
                {t("customerFiles.fileFieldHelp")}
              </p>
            ) : null}
          </fieldset>
        ))}
      </div>
    </section>
  );
}

function CatalogFieldOptions({
  field,
  onChange,
}: {
  field: CustomerFormField;
  onChange: (options: NonNullable<CustomerFormField["options"]>) => void;
}) {
  const { t } = useTranslation();
  const options = field.options ?? [];

  return (
    <fieldset className={catalogSubsectionClass}>
      <legend className={catalogSubsectionLegendClass}>
        {t("customerFiles.fieldOptions")}
      </legend>
      {options.map((option, index) => (
        <div className={catalogOptionClass} key={`option-${index}`}>
          <label className={catalogFieldClass.root}>
            <span className={catalogFieldClass.label}>
              {t("customerFiles.optionCode")}
            </span>
            <input
              className={catalogFieldClass.input}
              maxLength={64}
              pattern="[A-Z][A-Z0-9_]{0,63}"
              placeholder="OPTION_1"
              required
              title={t("customerFiles.catalogCodeHelp")}
              value={option.code}
              onChange={(event) =>
                onChange(
                  options.map((item, itemIndex) =>
                    itemIndex === index
                      ? { ...item, code: event.currentTarget.value }
                      : item,
                  ),
                )
              }
            />
          </label>
          <CustomerCatalogTranslations
            value={option.label}
            disabled={false}
            onChange={(label) =>
              onChange(
                options.map((item, itemIndex) =>
                  itemIndex === index ? { ...item, label } : item,
                ),
              )
            }
          />
          <button
            aria-label={t("customerFiles.removeOption")}
            className={buttonClass("secondary")}
            disabled={options.length <= 1}
            onClick={() =>
              onChange(options.filter((_, itemIndex) => itemIndex !== index))
            }
            type="button"
          >
            {t("customerFiles.remove")}
          </button>
        </div>
      ))}
      <button
        className={buttonClass("secondary")}
        disabled={options.length >= 100}
        onClick={() =>
          onChange([
            ...options,
            {
              code: nextCode(
                "OPTION",
                options.map((option) => option.code),
              ),
              label: { fr: "Nouvelle option", en: "New option" },
            },
          ])
        }
        type="button"
      >
        {t("customerFiles.addOption")}
      </button>
    </fieldset>
  );
}
