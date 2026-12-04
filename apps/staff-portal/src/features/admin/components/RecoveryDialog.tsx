import { useState } from "react";
import { useTranslation } from "react-i18next";
import { maskEmail } from "../../../stores/otpFlowStore";
import { OtpInput } from "@kgpay/ui";
import { fieldClass, stackClass } from "@kgpay/ui/styles/recipes";
import { adminClasses } from "../adminClasses";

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
    <div className={adminClasses.modalBackdrop}>
      <section
        aria-labelledby="recovery-title"
        aria-modal="true"
        className={adminClasses.modal}
        role="dialog"
      >
        <div className={adminClasses.modalHeading}>
          <h2 id="recovery-title">{t("recoverEmail")}</h2>
          <button
            aria-label={t("close")}
            className={adminClasses.iconButton}
            onClick={onClose}
            type="button"
          >
            ×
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
                className={adminClasses.fieldInput}
                autoComplete="email"
                onChange={(e) => setNewEmail(e.target.value)}
                required
                type="email"
                value={newEmail}
              />
            </label>
            <div className={adminClasses.actions}>
              <button className={adminClasses.primaryButton} type="submit">
                {t("sendCode")}
              </button>
              <button
                className={adminClasses.secondaryButton}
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
            <div className={adminClasses.actions}>
              <button
                className={adminClasses.primaryButton}
                disabled={code.length !== 6}
                type="submit"
              >
                {t("verify")}
              </button>
              <button
                className={adminClasses.secondaryButton}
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
