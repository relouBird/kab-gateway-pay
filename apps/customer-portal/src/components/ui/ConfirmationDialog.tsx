import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import "./ConfirmationDialog.css";

interface ConfirmationDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  pending?: boolean;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

const iconProps = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function ConfirmationDialog({
  title,
  description,
  confirmLabel,
  pending = false,
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmationDialogProps) {
  const { t } = useTranslation();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const cancelHandler = useRef(onCancel);
  const pendingRef = useRef(pending);

  useEffect(() => {
    cancelHandler.current = onCancel;
    pendingRef.current = pending;
  }, [onCancel, pending]);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    cancelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pendingRef.current) {
        event.preventDefault();
        cancelHandler.current();
      }
      if (event.key === "Tab") {
        const first = cancelRef.current;
        const last = confirmRef.current;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, []);

  return (
    <div
      className="confirmation-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <section
        aria-describedby="confirmation-description"
        aria-labelledby="confirmation-title"
        aria-modal="true"
        className={`confirmation-dialog${
          destructive ? " confirmation-dialog--danger" : ""
        }`}
        role="dialog"
      >
        <div className="confirmation-dialog__icon" aria-hidden="true">
          {destructive ? (
            <svg {...iconProps}>
              <path d="M12 4l9 16H3z" />
              <path d="M12 10v4M12 17.2v.1" />
            </svg>
          ) : (
            <svg {...iconProps}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 7.9v.1" />
            </svg>
          )}
        </div>
        <div className="confirmation-dialog__eyebrow">
          {t("file.confirmationEyebrow")}
        </div>
        <h2 id="confirmation-title">{title}</h2>
        <p id="confirmation-description">{description}</p>
        <div className="confirmation-dialog__actions">
          <button
            ref={cancelRef}
            className="btn btn--secondary"
            disabled={pending}
            onClick={onCancel}
            type="button"
          >
            {t("common.cancel")}
          </button>
          <button
            ref={confirmRef}
            className={destructive ? "btn btn--danger" : "btn btn--primary"}
            disabled={pending}
            onClick={onConfirm}
            type="button"
          >
            {pending ? t("common.loading") : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
