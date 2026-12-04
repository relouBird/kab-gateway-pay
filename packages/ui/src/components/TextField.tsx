import { useState, type InputHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "./Icon";
import { fieldClass } from "../styles/recipes";

interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id"
> {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  revealable?: boolean;
}

export function TextField({
  id,
  label,
  error,
  hint,
  revealable = false,
  type = "text",
  className,
  ...rest
}: TextFieldProps) {
  const { t } = useTranslation("ui");
  const [revealed, setRevealed] = useState(false);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");
  const effectiveType = revealable && revealed ? "text" : type;

  return (
    <div className={[fieldClass.root, className].filter(Boolean).join(" ")}>
      <label className={fieldClass.label} htmlFor={id}>
        {label}
      </label>
      <div className={fieldClass.control}>
        <input
          id={id}
          className={[
            fieldClass.input,
            revealable ? fieldClass.inputWithReveal : "",
          ]
            .filter(Boolean)
            .join(" ")}
          type={effectiveType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          {...rest}
        />
        {revealable ? (
          <button
            type="button"
            className={fieldClass.reveal}
            onClick={() => setRevealed((value) => !value)}
            aria-pressed={revealed}
            aria-label={
              revealed ? t("common.hidePassword") : t("common.showPassword")
            }
          >
            <Icon name={revealed ? "eyeOff" : "eye"} />
          </button>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className={fieldClass.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={fieldClass.error}>
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
