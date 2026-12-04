import { useState } from "react";
import { Link } from "react-router";
import { ClipboardCheck, FolderOpen, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CustomerFileTimeline } from "../components/customer-file/CustomerFileTimeline";
import {
  customerFileItemLabel,
  labelFor,
} from "../components/customer-file/labels";
import { Button, ConfirmationDialog } from "@kgpay/ui";
import { customerService } from "../services/customerService";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";
import {
  customerFileCalloutClass,
  customerFilePanelClass,
} from "../components/customer-file/customerFileClasses";

const customerFileLinkClass =
  "inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-fg no-underline transition-[background-color,border-color] duration-fast ease-kg hover:border-line-strong hover:bg-hover";

const customerFileSubheadingClass = "mb-2 text-[17px] font-medium";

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
    <div className="grid gap-4">
      <section className={`${customerFilePanelClass} flex flex-col gap-4`}>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg leading-snug font-medium">
            {t("file.overviewTitle")}
          </h2>
          <p className="text-sm text-fg-muted">
            {t("file.overviewDescription")}
          </p>
        </div>
        {file.missingItems.length ? (
          <div
            className={`${customerFileCalloutClass} [&_li]:my-2`}
            role="status"
          >
            <h3 className={customerFileSubheadingClass}>
              {t("file.missingTitle")}
            </h3>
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
          <section className={customerFileCalloutClass}>
            <h3 className={customerFileSubheadingClass}>
              {t("file.rejectionTitle")}
            </h3>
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
          <p className={customerFileCalloutClass}>
            {t(`file.readOnly.${file.status}`)}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <Link className={customerFileLinkClass} to="/file/profile">
            <User aria-hidden="true" className="size-4" />
            {t("file.editProfile")}
          </Link>
          <Link className={customerFileLinkClass} to="/file/documents">
            <FolderOpen aria-hidden="true" className="size-4" />
            {t("file.manageDocuments")}
          </Link>
          <Link className={customerFileLinkClass} to="/file/review">
            <ClipboardCheck aria-hidden="true" className="size-4" />
            {t("file.history")}
          </Link>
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
