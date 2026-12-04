import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import {
  createResetPasswordSchema,
  forgotPasswordSchema,
} from "@kgpay/contracts/transport";
import { Button, Notice, OtpInput, PageTitle, TextField } from "@kgpay/ui";
import { env } from "../../config/env";
import { useYupForm } from "../../composables/useYupForm";
import { authService } from "../../services/authService";
import { maskEmail } from "../../stores/otpFlowStore";
import { i18nLanguage } from "../../i18n/language";
import { ErrorNotice } from "../../components/ui/ErrorNotice";

const initialForgotValues = { email: "" };

const initialResetValues = { code: "", newPassword: "" };

const resetPasswordSchema = createResetPasswordSchema(env.passwordMinLength);

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const emailForm = useYupForm({
    formId: "staff-forgot",
    schema: forgotPasswordSchema,
    initialValues: initialForgotValues,
  });
  const resetForm = useYupForm({
    formId: "staff-reset-password",
    schema: resetPasswordSchema,
    initialValues: initialResetValues,
  });
  const codeField = resetForm.field("code");
  const [challengeId, setChallengeId] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    const values = await emailForm.validate();
    if (!values) return;
    setPending(true);
    setError(null);
    try {
      const result = await authService.forgotPassword({
        email: values.email,
        locale: i18nLanguage(),
      });
      setChallengeId(result.challengeId);
      setMessage(t("otpDescription", { email: maskEmail(values.email) }));
    } catch {
      setMessage(t("otpRequestError"));
    } finally {
      setPending(false);
    }
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = await resetForm.validate();
    if (!values) return;
    setPending(true);
    setError(null);
    try {
      await authService.resetPassword({
        challengeId,
        code: values.code,
        newPassword: values.newPassword,
      });
      void navigate("/login", {
        replace: true,
        state: { passwordReset: true },
      });
    } catch {
      setError(t("genericError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageTitle title={t("forgotPassword")} />
      {message ? <Notice tone="info">{message}</Notice> : null}
      {error ? <ErrorNotice message={error} /> : null}
      {!challengeId ? (
        <form
          className="flex flex-col gap-4 self-stretch"
          onSubmit={(event) => {
            event.preventDefault();
            void sendCode();
          }}
          noValidate
        >
          <TextField
            {...emailForm.field("email")}
            label={t("email")}
            type="email"
            autoComplete="username"
            inputMode="email"
          />
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={pending}
            loadingLabel={t("loading")}
          >
            {t("sendCode")}
          </Button>
        </form>
      ) : (
        <form
          className="flex flex-col gap-4 self-stretch"
          onSubmit={(event) => void reset(event)}
          noValidate
        >
          <OtpInput
            id={codeField.id}
            label={t("otp")}
            value={codeField.value}
            onChange={(value) => resetForm.setFieldValue("code", value)}
            hint={t("otpHint")}
            error={codeField.error}
            disabled={pending}
          />
          <TextField
            {...resetForm.field("newPassword")}
            label={t("newPassword")}
            autoComplete="new-password"
            type="password"
            minLength={env.passwordMinLength}
            revealable
          />
          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={pending}
            loadingLabel={t("loading")}
          >
            {t("resetPassword")}
          </Button>
        </form>
      )}
      <Link to="/login">{t("login")}</Link>
    </div>
  );
}
