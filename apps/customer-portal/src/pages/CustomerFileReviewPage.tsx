import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CustomerFileTimeline } from "../components/customer-file/CustomerFileTimeline";
import { Button, ConfirmationDialog } from "@kgpay/ui";
import { customerService } from "../services/customerService";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";
import {
  customerFileCalloutClass,
  customerFilePanelClass,
} from "../components/customer-file/customerFileClasses";

const customerFileHeadingClass =
  "mb-3 font-display text-lg leading-[1.35] font-medium";

const customerFileSubmitClass =
  "flex flex-wrap items-center justify-between gap-x-5 gap-y-3 [&>p]:m-0 [&>p]:text-fg-muted";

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
      <div className="flex flex-col gap-1 pb-4">
        <h2 className="font-display text-lg leading-snug font-medium">
          {t("file.reviewTitle")}
        </h2>
        <p className="text-sm text-fg-muted">{t("file.reviewDescription")}</p>
      </div>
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

      <div className={`border-t border-line pt-0`}></div>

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
