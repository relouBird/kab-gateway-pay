import type { CustomerTranslation } from "@kgpay/contracts/transport";
import { useTranslation } from "react-i18next";

export function CustomerCatalogTranslations({
  value,
  disabled,
  onChange,
}: {
  value: CustomerTranslation;
  disabled: boolean;
  onChange: (value: CustomerTranslation) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="customer-catalog__translations">
      {(["fr", "en"] as const).map((locale) => (
        <label className="field" key={locale}>
          <span className="field__label">
            {t(`customerFiles.catalogLanguage.${locale}`)}
          </span>
          <input
            className="field__input"
            disabled={disabled}
            maxLength={200}
            required
            value={value[locale]}
            onChange={(event) =>
              onChange({ ...value, [locale]: event.currentTarget.value })
            }
          />
        </label>
      ))}
    </div>
  );
}
