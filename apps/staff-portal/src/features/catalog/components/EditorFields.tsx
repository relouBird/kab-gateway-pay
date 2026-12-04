import { useId, type ReactNode } from "react";
import { cardClass, fieldClass } from "@kgpay/ui/styles/recipes";

const controlClass = `${fieldClass.input} forced-colors:border-[CanvasText]`;
export const formGridClass =
  "grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] items-end gap-4";
export const fieldsetClass = "m-0 grid gap-2 rounded-md border border-line p-4";
export const inlineClass = "flex flex-wrap items-end gap-4";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  type?: string;
  maxLength?: number;
  placeholder?: string;
  disabled?: boolean;
}

export function TextInput({
  label,
  value,
  onChange,
  hint,
  type = "text",
  maxLength,
  placeholder,
  disabled,
}: FieldProps) {
  const id = useId();
  return (
    <div className={fieldClass.root}>
      <label className={fieldClass.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={controlClass}
        type={type}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? (
        <p id={`${id}-hint`} className={fieldClass.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  hint,
  maxLength,
}: Omit<FieldProps, "type" | "placeholder" | "disabled">) {
  const id = useId();
  return (
    <div className={fieldClass.root}>
      <label className={fieldClass.label} htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={controlClass}
        rows={3}
        value={value}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint ? (
        <p id={`${id}-hint`} className={fieldClass.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SelectInput({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className={fieldClass.root}>
      <label className={fieldClass.label} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={controlClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CheckboxInput({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex min-h-11 items-center gap-2">
      <input
        className="size-5"
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function CheckGroup<T extends string>({
  legend,
  options,
  selected,
  onToggle,
}: {
  legend: string;
  options: readonly T[];
  selected: readonly T[];
  onToggle: (value: T) => void;
}) {
  return (
    <fieldset className={fieldsetClass}>
      <legend>{legend}</legend>
      <div className={inlineClass}>
        {options.map((option) => (
          <CheckboxInput
            key={option}
            label={option}
            checked={selected.includes(option)}
            onChange={() => onToggle(option)}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function Section({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={`${cardClass} forced-colors:border-[CanvasText] grid gap-4`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3>{title}</h3>
        {actions}
      </header>
      {children}
    </section>
  );
}
