import { useTranslation } from "react-i18next";
import type { CustomerRejectionReason } from "@kgpay/contracts/transport";
import { CustomerCatalogTranslations } from "./CustomerCatalogTranslations";

function newReason(code: string): CustomerRejectionReason {
  return {
    code,
    label: { fr: "Nouveau motif", en: "New reason" },
    help: { fr: "Précision sur ce motif", en: "More about this reason" },
    detailRequired: false,
  };
}

function nextCode(prefix: string, codes: string[]): string {
  let index = 1;
  while (codes.includes(`${prefix}_${index}`)) index += 1;
  return `${prefix}_${index}`;
}

export function CustomerCatalogRejectionReasonsEditor({
  reasons,
  disabled,
  onChange,
}: {
  reasons: CustomerRejectionReason[];
  disabled: boolean;
  onChange: (reasons: CustomerRejectionReason[]) => void;
}) {
  const { t } = useTranslation();
  const updateReason = (
    index: number,
    patch: Partial<CustomerRejectionReason>,
  ) => {
    onChange(
      reasons.map((reason, reasonIndex) =>
        reasonIndex === index ? { ...reason, ...patch } : reason,
      ),
    );
  };

  return (
    <section
      aria-labelledby="customer-catalog-reasons-title"
      className="customer-catalog__section"
    >
      <header className="customer-catalog__section-heading">
        <div>
          <h2 id="customer-catalog-reasons-title">
            {t("customerFiles.rejectionReasons")}
          </h2>
          <p>{t("customerFiles.catalogReasonsHelp")}</p>
        </div>
        <button
          className="btn btn--secondary"
          disabled={disabled || reasons.length >= 50}
          onClick={() =>
            onChange([
              ...reasons,
              newReason(
                nextCode(
                  "REASON",
                  reasons.map((reason) => reason.code),
                ),
              ),
            ])
          }
          type="button"
        >
          {t("customerFiles.addReason")}
        </button>
      </header>
      {reasons.length === 0 ? (
        <p className="customer-catalog__empty">
          {t("customerFiles.noCatalogReasons")}
        </p>
      ) : null}
      <div className="customer-catalog__rows">
        {reasons.map((reason, index) => (
          <fieldset
            className="customer-catalog__row"
            disabled={disabled}
            key={`reason-${index}`}
          >
            <legend>
              {reason.label.fr || reason.code || t("customerFiles.newReason")}
            </legend>
            <label className="field">
              <span className="field__label">
                {t("customerFiles.reasonCode")}
              </span>
              <input
                className="field__input"
                maxLength={64}
                pattern="[A-Z][A-Z0-9_]{0,63}"
                placeholder="DOCUMENT_MISSING"
                readOnly={reason.code === "OTHER"}
                required
                title={t("customerFiles.catalogCodeHelp")}
                value={reason.code}
                onChange={(event) =>
                  updateReason(index, { code: event.currentTarget.value })
                }
              />
            </label>
            <p className="customer-catalog__help">
              {t("customerFiles.catalogCodeHelp")}
            </p>
            <div className="customer-catalog__translation-stack">
              <div>
                <h3>{t("customerFiles.reasonLabel")}</h3>
                <CustomerCatalogTranslations
                  value={reason.label}
                  disabled={disabled}
                  onChange={(label) => updateReason(index, { label })}
                />
              </div>
              <div>
                <h3>{t("customerFiles.reasonHelp")}</h3>
                <CustomerCatalogTranslations
                  value={reason.help}
                  disabled={disabled}
                  onChange={(help) => updateReason(index, { help })}
                />
              </div>
            </div>
            <label className="customer-catalog__check">
              <input
                checked={reason.detailRequired}
                onChange={(event) =>
                  updateReason(index, {
                    detailRequired: event.currentTarget.checked,
                  })
                }
                type="checkbox"
              />
              <span>{t("customerFiles.detailRequired")}</span>
            </label>
            {reason.code !== "OTHER" ? (
              <button
                className="btn btn--secondary"
                onClick={() =>
                  onChange(
                    reasons.filter((_, reasonIndex) => reasonIndex !== index),
                  )
                }
                type="button"
              >
                {t("customerFiles.removeReason")}
              </button>
            ) : (
              <p className="customer-catalog__help">
                {t("customerFiles.otherReasonRequired")}
              </p>
            )}
          </fieldset>
        ))}
      </div>
    </section>
  );
}
