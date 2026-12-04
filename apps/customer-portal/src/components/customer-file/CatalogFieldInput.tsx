import type { CustomerFormField } from "@kgpay/contracts/transport";

const customerFileCheckClass =
  "flex min-h-12 items-center gap-2.5 [&_input]:size-5 [&_input]:accent-kg-green-900";

const customerFileFieldClass = "flex flex-col gap-1";

const customerFileFieldInputClass =
  "w-full min-h-12 rounded-md border-[1.5px] border-input-line bg-page px-3 text-[15px] text-fg [font:inherit] transition-[border-color] duration-fast ease-kg focus-visible:border-focus focus-visible:outline-offset-1 aria-invalid:border-2 aria-invalid:border-error-text";

const customerFileFieldLabelClass = "text-sm font-semibold";

function labelFor(
  labels: { fr: string; en: string },
  language: string,
): string {
  return language.startsWith("fr") ? labels.fr : labels.en;
}

export function CatalogFieldInput({
  field,
  value,
  disabled,
  language,
  onChange,
  required,
  selectOption,
  countryCodeHint,
}: {
  field: CustomerFormField;
  value: unknown;
  disabled: boolean;
  language: string;
  onChange: (value: unknown) => void;
  required: string;
  selectOption: string;
  countryCodeHint: string;
}) {
  const label = labelFor(field.label, language);
  if (field.type === "BOOLEAN") {
    return (
      <label className={customerFileCheckClass}>
        <input
          checked={value === true}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.checked)}
          type="checkbox"
        />
        <span>
          {label}
          {field.required ? ` ${required}` : ""}
        </span>
      </label>
    );
  }

  if (field.type === "SINGLE_SELECT" || field.type === "MULTI_SELECT") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <label className={customerFileFieldClass}>
        <span className={customerFileFieldLabelClass}>
          {label}
          {field.required ? ` ${required}` : ""}
        </span>
        <select
          className={customerFileFieldInputClass}
          disabled={disabled}
          multiple={field.type === "MULTI_SELECT"}
          onChange={(event) => {
            const selection = Array.from(
              event.currentTarget.selectedOptions,
              (option) => option.value,
            );
            onChange(
              field.type === "MULTI_SELECT" ? selection : (selection[0] ?? ""),
            );
          }}
          required={field.required}
          value={
            field.type === "MULTI_SELECT"
              ? selected.filter(
                  (item): item is string => typeof item === "string",
                )
              : typeof value === "string"
                ? value
                : ""
          }
        >
          {field.type === "SINGLE_SELECT" ? (
            <option value="">{selectOption}</option>
          ) : null}
          {(field.options ?? []).map((option) => (
            <option key={option.code} value={option.code}>
              {labelFor(option.label, language)}
            </option>
          ))}
        </select>
      </label>
    );
  }

  const inputType = field.type === "DATE" ? "date" : "text";
  return (
    <label className={customerFileFieldClass}>
      <span className={customerFileFieldLabelClass}>
        {label}
        {field.required ? ` ${required}` : ""}
      </span>
      <input
        className={customerFileFieldInputClass}
        disabled={disabled}
        maxLength={field.validation?.maxLength ?? 2000}
        minLength={field.validation?.minLength}
        onChange={(event) => onChange(event.currentTarget.value)}
        pattern={field.type === "COUNTRY" ? "[A-Z]{2}" : undefined}
        placeholder={field.type === "COUNTRY" ? countryCodeHint : undefined}
        required={field.required}
        type={inputType}
        value={typeof value === "string" ? value : ""}
      />
    </label>
  );
}
