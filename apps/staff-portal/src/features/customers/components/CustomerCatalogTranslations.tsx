import type { CustomerTranslation } from "@kgpay/contracts/transport";
import { useTranslation } from "react-i18next";
import {
  catalogFieldClass,
  catalogTranslationsClass,
} from "../customerFileUtils";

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
    <div className={catalogTranslationsClass}>
      {(["fr", "en"] as const).map((locale) => (
        <label className={catalogFieldClass.root} key={locale}>
          <span className={catalogFieldClass.label}>
            {t(`customerFiles.catalogLanguage.${locale}`)}
          </span>
          <input
            className={catalogFieldClass.input}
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
