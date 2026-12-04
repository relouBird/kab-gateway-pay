import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { buttonClass } from "../styles/recipes";

const backdropClass =
  "fixed inset-0 z-60 grid place-items-center overflow-y-auto overscroll-contain bg-[rgb(20_26_23/58%)] p-5 backdrop-blur-[6px] animate-confirmation-fade motion-reduce:animate-none max-[480px]:p-3 max-[480px]:[place-items:end_center]";

const dialogClass =
  "relative w-[min(100%,460px)] overflow-hidden rounded-lg border border-line-strong bg-surface px-7 pt-8 pb-6 text-fg shadow-[inset_0_1px_0_rgb(255_255_255/35%),0_32px_80px_rgb(20_26_23/30%),0_4px_12px_rgb(20_26_23/10%)] [--dialog-accent-bg:color-mix(in_srgb,var(--dialog-accent)_14%,var(--surface))] animate-confirmation-enter motion-reduce:animate-none before:absolute before:inset-x-0 before:top-0 before:h-1 before:content-[''] before:bg-[linear-gradient(90deg,var(--dialog-accent),color-mix(in_srgb,var(--dialog-accent)_35%,var(--kg-ochre)))] forced-colors:border-[CanvasText] forced-colors:before:bg-[CanvasText] max-[480px]:px-[22px] max-[480px]:pt-7 max-[480px]:pb-[22px]";

const dialogAccentClass = "[--dialog-accent:var(--primary)]";

const dialogDangerAccentClass = "[--dialog-accent:var(--error-text)]";

const iconBoxClass =
  "grid size-[52px] place-items-center mb-[18px] rounded-2xl [background-color:var(--dialog-accent-bg)] [color:var(--dialog-accent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--dialog-accent)_18%,transparent)] forced-colors:border forced-colors:border-[CanvasText]";

const eyebrowClass =
  "mb-2 text-sm font-bold tracking-[0.08em] uppercase [color:var(--dialog-accent)]";

const titleClass =
  "m-0 font-display text-[24px] leading-[1.2] font-medium tracking-[-0.01em]";

const descriptionClass = "mt-[10px] mb-7 leading-[1.55] text-fg-muted";

const actionsClass =
  "flex flex-wrap justify-end gap-2.5 max-[480px]:flex-col-reverse";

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
  const { t } = useTranslation("ui");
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
      className={backdropClass}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <section
        aria-describedby="confirmation-description"
        aria-labelledby="confirmation-title"
        aria-modal="true"
        className={`${dialogClass} ${destructive ? dialogDangerAccentClass : dialogAccentClass}`}
        role="dialog"
      >
        <div className={iconBoxClass} aria-hidden="true">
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
        <div className={eyebrowClass}>{t("confirmationEyebrow")}</div>
        <h2 id="confirmation-title" className={titleClass}>
          {title}
        </h2>
        <p id="confirmation-description" className={descriptionClass}>
          {description}
        </p>
        <div className={actionsClass}>
          <button
            ref={cancelRef}
            className={buttonClass("secondary", { dialogAction: true })}
            disabled={pending}
            onClick={onCancel}
            type="button"
          >
            {t("common.cancel")}
          </button>
          <button
            ref={confirmRef}
            className={buttonClass(destructive ? "danger" : "primary", {
              dialogAction: true,
            })}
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
