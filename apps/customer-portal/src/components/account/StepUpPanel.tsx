import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { otpFormSchema } from "@kgpay/contracts/transport";
import { env } from "../../config/env";
import { useSubmit } from "../../composables/useSubmit";
import { useYupForm } from "../../composables/useYupForm";
import { currentLanguage } from "@kgpay/common";
import { authService } from "../../services/authService";
import { OtpResend } from "../auth/OtpResend";
import { Button, Icon, Notice, OtpInput } from "@kgpay/ui";
import { actionsClass, stackClass } from "@kgpay/ui/styles/recipes";
import { compactButtonClass } from "./accountClasses";

const stepUpClass = "rounded-md border border-dashed border-line-strong p-4";

const stepUpTitleClass = "flex items-center gap-2 font-semibold";

interface StepUpPanelProps {
  action: string;
  formId: string;
  onProof: (proof: string) => void;
  onCancel: () => void;
}

const initialValues = { code: "" };

/** Confirmation renforcée : un code envoyé à l'e-mail actuel produit une preuve valable quelques minutes. */
export function StepUpPanel({
  action,
  formId,
  onProof,
  onCancel,
}: StepUpPanelProps) {
  const { t } = useTranslation();
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const form = useYupForm({ formId, schema: otpFormSchema, initialValues });
  const codeField = form.field("code");
  const request = useSubmit();
  const confirm = useSubmit("code");

  async function sendCode() {
    const result = await request.run(() =>
      authService.requestStepUp(action, currentLanguage()),
    );
    if (!result) return;
    setChallengeId(result.challengeId);
    setResendAvailableAt(Date.now() + env.otpResendCooldownSeconds * 1000);
  }

  async function resend() {
    const result = await authService.requestStepUp(action, currentLanguage());
    setChallengeId(result.challengeId);
    setResendAvailableAt(Date.now() + env.otpResendCooldownSeconds * 1000);
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = await form.validate();
    if (!values || !challengeId) return;
    const result = await confirm.run(() =>
      authService.confirmStepUp(action, challengeId, values.code),
    );
    if (result) onProof(result.proof);
  }

  return (
    <div
      className={`${stackClass.md} ${stepUpClass}`}
      role="group"
      aria-label={t("stepUp.title")}
    >
      <p className={stepUpTitleClass}>
        <Icon name="shield" /> {t("stepUp.title")}
      </p>
      {challengeId === null ? (
        <>
          <p className="text-sm text-fg-muted">{t("stepUp.intro")}</p>
          {request.error ? (
            <Notice tone="error" correlationId={request.error.correlationId}>
              {t(request.error.key)}
            </Notice>
          ) : null}
          <div className={actionsClass}>
            <Button
              variant="primary"
              className={compactButtonClass}
              loading={request.pending}
              loadingLabel={t("common.sending")}
              onClick={() => void sendCode()}
            >
              {t("stepUp.send")}
            </Button>
            <Button
              variant="ghost"
              onClick={onCancel}
              className={compactButtonClass}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </>
      ) : (
        <>
          <form
            className={stackClass.md}
            onSubmit={(event) => void handleConfirm(event)}
            noValidate
          >
            {confirm.error ? (
              <Notice tone="error" correlationId={confirm.error.correlationId}>
                {t(confirm.error.key)}
              </Notice>
            ) : null}
            <OtpInput
              id={codeField.id}
              label={t("otp.code")}
              value={codeField.value}
              onChange={(value) => form.setFieldValue("code", value)}
              hint={t("stepUp.codeHint")}
              error={codeField.error}
              disabled={confirm.pending}
            />
            <div className={actionsClass}>
              <Button
                type="submit"
                variant="primary"
                className={compactButtonClass}
                loading={confirm.pending}
                loadingLabel={t("common.verifying")}
              >
                {t("stepUp.confirm")}
              </Button>
              <Button
                variant="ghost"
                onClick={onCancel}
                className={compactButtonClass}
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
          <OtpResend availableAt={resendAvailableAt} onResend={resend} />
        </>
      )}
    </div>
  );
}
