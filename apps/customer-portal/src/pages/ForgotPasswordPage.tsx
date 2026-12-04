import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { forgotPasswordSchema } from "@kgpay/contracts/transport";
import { Button, Notice, PageTitle, TextField } from "@kgpay/ui";
import { stackClass } from "@kgpay/ui/styles/recipes";
import { env } from "../config/env";
import { useSubmit } from "../composables/useSubmit";
import { useYupForm } from "../composables/useYupForm";
import { currentLanguage } from "@kgpay/common";
import { authService } from "../services/authService";
import { useOtpFlowStore } from "../stores/otpFlowStore";

const formFooterClass = "text-center text-fg-muted";

const initialValues = { email: "" };

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const startFlow = useOtpFlowStore((state) => state.startFlow);
  const form = useYupForm({
    formId: "forgot",
    schema: forgotPasswordSchema,
    initialValues,
  });
  const { pending, error, run } = useSubmit();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = await form.validate();
    if (!values) return;
    const result = await run(() =>
      authService.forgotPassword({
        email: values.email,
        locale: currentLanguage(),
      }),
    );
    if (!result) return;
    startFlow(
      {
        purpose: "reset",
        challengeId: result.challengeId,
        email: values.email,
      },
      env.otpResendCooldownSeconds,
    );
    void navigate("/reset-password");
  }

  return (
    <div className={stackClass.md}>
      <PageTitle title={t("forgot.title")} subtitle={t("forgot.subtitle")} />
      <form
        className={stackClass.md}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        {error ? (
          <Notice tone="error" correlationId={error.correlationId}>
            {t(error.key)}
          </Notice>
        ) : null}
        <TextField
          {...form.field("email")}
          label={t("fields.email")}
          type="email"
          autoComplete="email"
          inputMode="email"
        />
        <Button
          type="submit"
          className="text-base font-black font-sans"
          variant="primary"
          fullWidth
          loading={pending}
          loadingLabel={t("common.sending")}
        >
          {t("forgot.submit")}
        </Button>
      </form>
      <p className={formFooterClass}>
        <Link to="/login">{t("forgot.back")}</Link>
      </p>
      <Notice tone="info">{t("forgot.lostEmail")}</Notice>
    </div>
  );
}
