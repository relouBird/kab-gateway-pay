import type { CustomerFormField } from "@kgpay/contracts/transport";

/* Toutes les classes sont locales à ce fichier et n'utilisent que les rôles sémantiques du thème
   (field, line-field, focus, danger, primary…) : le rendu suit automatiquement clair / sombre. */

const fieldClass = "flex flex-col gap-2";

const labelClass = "text-sm font-semibold text-fg";

const requiredClass = "ml-1 font-semibold text-danger";

const controlClass =
  "w-full min-h-control rounded-lg border-[1.5px] border-line-field bg-field px-4 py-0 text-[15px] text-fg [font:inherit] " +
  "transition-[border-color,background-color] duration-fast ease-kg " +
  "placeholder:text-fg-muted hover:not-disabled:border-fg-muted " +
  "focus-visible:border-focus focus-visible:outline-offset-1 " +
  "aria-invalid:border-2 aria-invalid:border-danger " +
  "disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-[0.75] " +
  "forced-colors:border-[CanvasText]";

/* Select simple : flèche personnalisée, appearance native retirée */
const selectWrapClass = "relative";
const selectClass = `${controlClass} cursor-pointer appearance-none pr-12`;
const selectChevronClass =
  "pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-fg-muted";

/* Select multiple : liste ouverte */
const selectMultipleClass = `${controlClass} min-h-40 py-2 [&>option]:rounded-sm [&>option]:px-2 [&>option]:py-1.5 [&>option:checked]:bg-selected`;

/* Case à cocher : ligne cliquable en « carte », case dessinée avec une coche SVG */
const checkRowClass =
  "group flex min-h-control cursor-pointer items-center gap-3 rounded-md border-[1.5px] border-line bg-field px-4 py-2 text-fg " +
  "transition-[border-color,background-color] duration-fast ease-kg " +
  "hover:not-has-disabled:border-fg-muted has-checked:border-primary has-checked:bg-selected " +
  "has-disabled:cursor-not-allowed has-disabled:opacity-[0.75] forced-colors:border-[CanvasText]";
const checkBoxWrapClass = "relative grid size-5 shrink-0 place-items-center";
const checkInputClass =
  "peer size-5 cursor-pointer appearance-none rounded-sm border-[1.5px] border-line-field bg-field " +
  "transition-[border-color,background-color] duration-fast ease-kg " +
  "checked:border-primary checked:bg-primary disabled:cursor-not-allowed forced-colors:border-[CanvasText]";
const checkMarkClass =
  "pointer-events-none absolute size-3.5 text-on-primary opacity-0 transition-opacity duration-fast ease-kg peer-checked:opacity-100";

function labelFor(
  labels: { fr: string; en: string },
  language: string,
): string {
  return language.startsWith("fr") ? labels.fr : labels.en;
}

function Label({
  text,
  isRequired,
  requiredText,
}: {
  text: string;
  isRequired: boolean;
  requiredText: string;
}) {
  return (
    <span className={labelClass}>
      {text}
      {isRequired ? (
        <span className={requiredClass}>{requiredText}</span>
      ) : null}
    </span>
  );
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
      <label className={checkRowClass}>
        <span className={checkBoxWrapClass}>
          <input
            className={checkInputClass}
            checked={value === true}
            disabled={disabled}
            onChange={(event) => onChange(event.currentTarget.checked)}
            type="checkbox"
          />
          <svg
            className={checkMarkClass}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3.5 8.5l3 3 6-7" />
          </svg>
        </span>
        <Label
          text={label}
          isRequired={field.required}
          requiredText={required}
        />
      </label>
    );
  }

  if (field.type === "SINGLE_SELECT" || field.type === "MULTI_SELECT") {
    const isMulti = field.type === "MULTI_SELECT";
    const selected = Array.isArray(value) ? value : [];
    return (
      <label className={fieldClass}>
        <Label
          text={label}
          isRequired={field.required}
          requiredText={required}
        />
        <span className={selectWrapClass}>
          <select
            className={isMulti ? selectMultipleClass : selectClass}
            disabled={disabled}
            multiple={isMulti}
            onChange={(event) => {
              const selection = Array.from(
                event.currentTarget.selectedOptions,
                (option) => option.value,
              );
              onChange(isMulti ? selection : (selection[0] ?? ""));
            }}
            required={field.required}
            value={
              isMulti
                ? selected.filter(
                    (item): item is string => typeof item === "string",
                  )
                : typeof value === "string"
                  ? value
                  : ""
            }
          >
            {!isMulti ? <option value="">{selectOption}</option> : null}
            {(field.options ?? []).map((option) => (
              <option key={option.code} value={option.code}>
                {labelFor(option.label, language)}
              </option>
            ))}
          </select>
          {!isMulti ? (
            <svg
              className={selectChevronClass}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          ) : null}
        </span>
      </label>
    );
  }

  const inputType = field.type === "DATE" ? "date" : "text";
  const isCountry = field.type === "COUNTRY";
  return (
    <label className={fieldClass}>
      <Label text={label} isRequired={field.required} requiredText={required} />
      <input
        className={`${controlClass}${isCountry ? " font-mono tracking-[0.2em] uppercase" : ""}`}
        disabled={disabled}
        maxLength={field.validation?.maxLength ?? 2000}
        minLength={field.validation?.minLength}
        onChange={(event) => onChange(event.currentTarget.value)}
        pattern={isCountry ? "[A-Z]{2}" : undefined}
        placeholder={isCountry ? countryCodeHint : undefined}
        required={field.required}
        type={inputType}
        value={typeof value === "string" ? value : ""}
      />
    </label>
  );
}
