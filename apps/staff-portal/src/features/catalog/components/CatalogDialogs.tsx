import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { emergencySuspensionRequestSchema } from "@kgpay/contracts/transport";
import { Button } from "@kgpay/ui";
import {
  actionsClass,
  cardClass,
  fieldClass,
  stackClass,
} from "@kgpay/ui/styles/recipes";

const backdropClass =
  "fixed inset-0 z-20 grid place-items-center overflow-auto bg-[rgba(20,26,23,0.64)] p-4";
const modalClass = `${cardClass} forced-colors:border-[CanvasText] w-[min(100%,560px)] max-h-[min(90vh,800px)] overflow-auto shadow-[0_16px_48px_rgba(0,0,0,0.2)]`;

function escapeHandler(onClose: () => void, disabled: boolean) {
  return (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && !disabled) onClose();
  };
}

/** Saisie du motif d'une suspension immédiate ; l'envoi déclenche ensuite le step-up. */
export function SuspendDialog({
  title,
  description,
  pending,
  onCancel,
  onSubmit,
}: {
  title: string;
  description: string;
  pending: boolean;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}) {
  const { t } = useTranslation("catalog");
  const id = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    try {
      const valid = await emergencySuspensionRequestSchema.validateAt(
        "reason",
        {
          reason,
          stepUpProof: "x",
        },
      );
      setError(null);
      onSubmit(String(valid).trim());
    } catch {
      setError(t("suspend.reasonInvalid"));
    }
  }

  return (
    <div className={backdropClass}>
      <section
        className={modalClass}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        onKeyDown={escapeHandler(onCancel, pending)}
      >
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-description`}>{description}</p>
        <form
          className={stackClass.md}
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className={fieldClass.root}>
            <label className={fieldClass.label} htmlFor={`${id}-reason`}>
              {t("suspend.reason")}
            </label>
            <textarea
              id={`${id}-reason`}
              className={`${fieldClass.input} forced-colors:border-[CanvasText]${error ? ` ${fieldClass.inputInvalid}` : ""}`}
              rows={4}
              maxLength={1000}
              autoFocus
              value={reason}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
              onChange={(event) => setReason(event.target.value)}
            />
            <p id={`${id}-hint`} className={fieldClass.hint}>
              {t("suspend.reasonHint")}
            </p>
            {error ? (
              <p id={`${id}-error`} className={fieldClass.error} role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <div className={actionsClass}>
            <Button variant="danger" type="submit" loading={pending}>
              {t("suspend.confirm")}
            </Button>
            <Button onClick={onCancel} disabled={pending}>
              {t("actions.cancel")}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

/** Confirmation d'une action destructive : le code exact doit être retapé. */
export function TypedConfirmDialog({
  title,
  description,
  expected,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  expected: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation("catalog");
  const id = useId();
  const [value, setValue] = useState("");
  return (
    <div className={backdropClass}>
      <section
        className={modalClass}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        onKeyDown={escapeHandler(onCancel, false)}
      >
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{description}</p>
        <form
          className={stackClass.md}
          onSubmit={(event) => {
            event.preventDefault();
            if (value === expected) onConfirm();
          }}
        >
          <div className={fieldClass.root}>
            <label className={fieldClass.label} htmlFor={`${id}-code`}>
              {t("typedConfirm.label", { code: expected })}
            </label>
            <input
              id={`${id}-code`}
              className={`${fieldClass.input} forced-colors:border-[CanvasText]`}
              autoComplete="off"
              autoFocus
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </div>
          <div className={actionsClass}>
            <Button
              variant="danger"
              type="submit"
              disabled={value !== expected}
            >
              {confirmLabel}
            </Button>
            <Button onClick={onCancel}>{t("actions.cancel")}</Button>
          </div>
        </form>
      </section>
    </div>
  );
}
