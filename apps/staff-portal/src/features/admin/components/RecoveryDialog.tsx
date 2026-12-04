import { useState } from "react";
import { useTranslation } from "react-i18next";
import { maskEmail } from "../../../stores/otpFlowStore";
import { OtpInput } from "@kgpay/ui";
import { fieldClass, stackClass } from "@kgpay/ui/styles/recipes";
import {
  actionsClass,
  fieldInputClass,
  iconButtonClass,
  modalBackdropClass,
  modalClass,
  modalHeadingClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./adminClasses";

// Icon...
import { XIcon } from "lucide-react";

export function RecoveryDialog({
  challengeId,
  email,
  onClose,
  onRequest,
  onVerify,
}: {
  challengeId?: string;
  email?: string;
  onClose: () => void;
  onRequest: (email: string) => void;
  onVerify: (code: string) => void;
}) {
  const { t } = useTranslation();
  const [newEmail, setNewEmail] = useState(email ?? "");
  const [code, setCode] = useState("");
  return (
    <div className={modalBackdropClass}>
      <section
        aria-labelledby="recovery-title"
        aria-modal="true"
        className={modalClass}
        role="dialog"
      >
        <div className={modalHeadingClass}>
          <h2 id="recovery-title">{t("recoverEmail")}</h2>
          <button
            aria-label={t("close")}
            className={iconButtonClass}
            onClick={onClose}
            type="button"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        {!challengeId ? (
          <form
            className={stackClass.md}
            onSubmit={(event) => {
              event.preventDefault();
              onRequest(newEmail);
            }}
          >
            <label className={fieldClass.root}>
              <span>{t("newEmail")}</span>
              <input
                className={fieldInputClass}
                autoComplete="email"
                onChange={(e) => setNewEmail(e.target.value)}
                required
                type="email"
                value={newEmail}
              />
            </label>
            <div className={actionsClass}>
              <button className={primaryButtonClass} type="submit">
                {t("sendCode")}
              </button>
              <button
                className={secondaryButtonClass}
                onClick={onClose}
                type="button"
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        ) : (
          <form
            className={stackClass.md}
            onSubmit={(event) => {
              event.preventDefault();
              if (code.length !== 6) return;
              onVerify(code);
            }}
          >
            <p>{t("otpDescription", { email: maskEmail(email ?? "") })}</p>
            <OtpInput
              id="recovery-code"
              label={t("otp")}
              value={code}
              onChange={setCode}
              hint={t("otpHint")}
            />
            <div className={actionsClass}>
              <button
                className={primaryButtonClass}
                disabled={code.length !== 6}
                type="submit"
              >
                {t("verify")}
              </button>
              <button
                className={secondaryButtonClass}
                onClick={onClose}
                type="button"
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
