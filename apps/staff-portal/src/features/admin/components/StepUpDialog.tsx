import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorNotice } from "../../../components/ui/ErrorNotice";
import { OtpInput } from "@kgpay/ui";
import { stackClass } from "@kgpay/ui/styles/recipes";
import {
  actionsClass,
  iconButtonClass,
  modalBackdropClass,
  modalClass,
  modalHeadingClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./adminClasses";

// ICONS
import { XIcon } from "lucide-react";

export function StepUpDialog({
  pending,
  error,
  reference,
  onCancel,
  onConfirm,
}: {
  pending: boolean;
  error: string | null;
  reference: string | null;
  onCancel: () => void;
  onConfirm: (code: string) => void;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  return (
    <div className={modalBackdropClass}>
      <section
        aria-labelledby="stepup-title"
        aria-modal="true"
        className={modalClass}
        role="dialog"
      >
        <div className={modalHeadingClass}>
          <h2 id="stepup-title">{t("stepUpTitle")}</h2>
          <button
            aria-label={t("close")}
            className={iconButtonClass}
            onClick={onCancel}
            type="button"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        <p>{t("stepUpDescription")}</p>
        {error ? <ErrorNotice message={error} reference={reference} /> : null}
        <form
          className={stackClass.md}
          onSubmit={(event) => {
            event.preventDefault();
            if (code.length !== 6) return;
            onConfirm(code);
          }}
        >
          <OtpInput
            id="step-up-code"
            label={t("otp")}
            value={code}
            onChange={setCode}
            hint={t("otpHint")}
            disabled={pending}
          />
          <div className={actionsClass}>
            <button
              className={primaryButtonClass}
              disabled={pending || code.length !== 6}
              type="submit"
            >
              {pending ? t("loading") : t("confirm")}
            </button>
            <button
              className={secondaryButtonClass}
              onClick={onCancel}
              type="button"
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
