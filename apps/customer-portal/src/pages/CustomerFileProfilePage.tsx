import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CatalogFieldInput } from "../components/customer-file/CatalogFieldInput";
import { Button } from "@kgpay/ui";
import {
  customerFileGridClass,
  customerFileHeadingClass,
  customerFilePanelClass,
} from "../styles/classes";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";
import { customerService } from "../services/customerService";

export function CustomerFileProfilePage() {
  const { t, i18n } = useTranslation();
  const {
    file,
    catalog,
    allowedItems,
    dirtyValues,
    profile,
    setProfileValue,
    reload,
    reportError,
    clearError,
    setNotice,
  } = useCustomerFileContext();
  const [pending, setPending] = useState(false);

  async function saveProfile() {
    setPending(true);
    clearError();
    setNotice(null);
    try {
      await customerService.saveProfile(file.profileVersion, dirtyValues);
      await reload();
      setNotice(t("file.saved"));
    } catch (error) {
      reportError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={customerFilePanelClass}>
      <h2 className={customerFileHeadingClass}>{t("file.profileTitle")}</h2>
      <p>{t("file.profileDescription")}</p>
      <div className={customerFileGridClass}>
        {catalog.formFields
          .filter((field) => !field.archived && field.type !== "FILE")
          .map((field) => (
            <CatalogFieldInput
              key={field.code}
              countryCodeHint={t("file.countryCodeHint")}
              disabled={!allowedItems.has(field.code) || pending}
              field={field}
              language={i18n.language}
              onChange={(value) => setProfileValue(field.code, value)}
              required={t("file.required")}
              selectOption={t("file.selectOption")}
              value={profile[field.code]}
            />
          ))}
      </div>
      {Object.keys(dirtyValues).length ? (
        <Button
          loading={pending}
          loadingLabel={t("common.sending")}
          onClick={() => void saveProfile()}
          variant="primary"
        >
          {t("file.save")}
        </Button>
      ) : null}
    </section>
  );
}
