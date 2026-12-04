import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CustomerFileTimeline } from "../components/customer-file/CustomerFileTimeline";
import { Button, ConfirmationDialog } from "@kgpay/ui";
import {
  customerFileCalloutClass,
  customerFileHeadingClass,
  customerFilePanelClass,
  customerFileSubmitClass,
} from "../styles/classes";
import { customerService } from "../services/customerService";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";

export function CustomerFileReviewPage() {
  const { t, i18n } = useTranslation();
  const {
    file,
    timeline,
    dirtyValues,
    reload,
    reportError,
    clearError,
    setNotice,
  } = useCustomerFileContext();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  const canSubmit = file.status === "BROUILLON" || file.status === "INCOMPLET";

  async function submitFile() {
    setPending(true);
    clearError();
    setNotice(null);
    try {
      await customerService.submit();
      await reload();
      setNotice(t("file.submitted"));
      setConfirming(false);
    } catch (error) {
      reportError(error);
      setConfirming(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={customerFilePanelClass}>
      <h2 className={customerFileHeadingClass}>{t("file.reviewTitle")}</h2>
      <p>{t("file.reviewDescription")}</p>
      {canSubmit ? (
        <div
          className={`${customerFileCalloutClass} ${customerFileSubmitClass}`}
        >
          {Object.keys(dirtyValues).length ? (
            <p>{t("file.unsavedChanges")}</p>
          ) : null}
          <Button
            disabled={Object.keys(dirtyValues).length > 0}
            onClick={() => setConfirming(true)}
            variant="primary"
          >
            {t("file.submit")}
          </Button>
        </div>
      ) : null}
      <CustomerFileTimeline
        language={i18n.language}
        t={t}
        timeline={timeline}
      />
      {confirming ? (
        <ConfirmationDialog
          title={t("file.confirmSubmitTitle")}
          description={t("file.submitConfirmation")}
          confirmLabel={t("file.submit")}
          pending={pending}
          onCancel={() => setConfirming(false)}
          onConfirm={() => void submitFile()}
        />
      ) : null}
    </section>
  );
}
