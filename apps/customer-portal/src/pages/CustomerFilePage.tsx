import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { CustomerFileTimeline } from "../components/customer-file/CustomerFileTimeline";
import {
  customerFileItemLabel,
  labelFor,
} from "../components/customer-file/labels";
import { Button } from "../components/ui/Button";
import { ConfirmationDialog } from "../components/ui/ConfirmationDialog";
import { customerService } from "../services/customerService";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";

export function CustomerFilePage() {
  const { t, i18n } = useTranslation();
  const {
    file,
    catalog,
    timeline,
    reload,
    reportError,
    clearError,
    setNotice,
  } = useCustomerFileContext();
  const [pending, setPending] = useState(false);
  const [confirmingReapply, setConfirmingReapply] = useState(false);

  async function reapply() {
    setPending(true);
    clearError();
    setNotice(null);
    try {
      await customerService.reapply();
      await reload();
      setNotice(t("file.reapplied"));
    } catch (error) {
      reportError(error);
      setConfirmingReapply(false);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="customer-file__body">
      <section className="customer-file__panel">
        <h2>{t("file.overviewTitle")}</h2>
        <p>{t("file.overviewDescription")}</p>
        {file.missingItems.length ? (
          <div className="customer-file__missing" role="status">
            <h3>{t("file.missingTitle")}</h3>
            <ul>
              {file.missingItems.map((item) => (
                <li key={item}>
                  {customerFileItemLabel(
                    item,
                    catalog.formFields,
                    catalog.documentRequirements,
                    i18n.language,
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {file.status === "REJETE" ? (
          <section className="customer-file__reason">
            <h3>{t("file.rejectionTitle")}</h3>
            <p>
              {labelFor(
                catalog.rejectionReasons.find(
                  (reason) => reason.code === file.rejectionReasonCode,
                )?.label ?? {
                  fr: file.rejectionReasonCode ?? "",
                  en: file.rejectionReasonCode ?? "",
                },
                i18n.language,
              )}
            </p>
            {file.rejectionDetail ? <p>{file.rejectionDetail}</p> : null}
            <Button
              disabled={pending}
              onClick={() => setConfirmingReapply(true)}
              variant="primary"
            >
              {t("file.reapply")}
            </Button>
          </section>
        ) : null}
        {file.status === "SUSPENDU" || file.status === "CLOTURE" ? (
          <p className="customer-file__readonly">
            {t(`file.readOnly.${file.status}`)}
          </p>
        ) : null}
        <div className="customer-file__links">
          <Link to="/file/profile">{t("file.editProfile")}</Link>
          <Link to="/file/documents">{t("file.manageDocuments")}</Link>
          <Link to="/file/review">{t("file.history")}</Link>
        </div>
        <CustomerFileTimeline
          language={i18n.language}
          t={t}
          timeline={timeline}
        />
      </section>
      {confirmingReapply ? (
        <ConfirmationDialog
          title={t("file.confirmReapplyTitle")}
          description={t("file.reapplyConfirmation")}
          confirmLabel={t("file.reapply")}
          pending={pending}
          onCancel={() => setConfirmingReapply(false)}
          onConfirm={() => void reapply()}
        />
      ) : null}
    </div>
  );
}
