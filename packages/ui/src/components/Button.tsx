import type { ButtonHTMLAttributes, ReactNode } from "react";
import { buttonClass, type ButtonVariant } from "../styles/recipes";

type Variant = ButtonVariant;

const spinnerClass =
  "size-[18px] animate-kg-spin rounded-full border-[2.5px] border-current border-r-transparent";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
}

/** `primary` = CTA jaune sable : un seul par écran. */
export function ClassicButton({
  variant = "secondary",
  loading = false,
  loadingLabel,
  icon,
  fullWidth = false,
  disabled,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const classes = [buttonClass(variant, { fullWidth }), className]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className={spinnerClass} aria-hidden="true" /> : icon}
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
}

export function Button(props: ButtonProps) {
  return <ClassicButton className="text-base font-sans" {...props} />;
}
