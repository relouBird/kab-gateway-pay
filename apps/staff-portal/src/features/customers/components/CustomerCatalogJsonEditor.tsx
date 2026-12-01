export function CustomerCatalogJsonEditor({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field customer-ops__catalog-editor">
      <span className="field__label">{label}</span>
      <textarea
        aria-label={label}
        className="field__input customer-ops__textarea customer-ops__json"
        disabled={disabled}
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </label>
  );
}
