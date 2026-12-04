/* Recettes Tailwind partagées : remplacent les anciennes classes globales (btn, field, card, notice, stack…). */

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const buttonBase =
  "inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-lg border-[1.5px] border-transparent px-6 text-center leading-[1.2] font-semibold transition-[background-color,border-color,filter] duration-fast ease-kg forced-colors:border-[CanvasText] disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[busy=true]:cursor-progress";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-kg-sand-yellow text-kg-ink hover:not-disabled:brightness-[0.94]",
  secondary: "border-fg bg-transparent text-fg hover:not-disabled:bg-line",
  ghost:
    "bg-transparent text-fg underline underline-offset-4 hover:not-disabled:bg-line",
  danger:
    "bg-kg-status-failed-fg text-kg-sand-50 hover:not-disabled:brightness-[1.12] dark:bg-kg-status-failed-bg dark:text-kg-status-failed-fg",
};

export function buttonClass(
  variant: ButtonVariant = "secondary",
  options: { fullWidth?: boolean; dialogAction?: boolean } = {},
): string {
  return [
    buttonBase,
    options.dialogAction ? "min-w-[120px] max-[480px]:w-full" : "min-w-12",
    buttonVariants[variant],
    options.fullWidth ? "w-full" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export const fieldClass = {
  root: "flex flex-col gap-[6px]",
  label: "font-semibold",
  control: "relative",
  input:
    "w-full min-h-13 rounded-md border-[1.5px] border-input-line bg-page px-4 text-fg [font:inherit] transition-[border-color] duration-fast ease-kg forced-colors:border-[CanvasText] focus-visible:border-focus focus-visible:outline-offset-1",
  inputInvalid: "aria-invalid:border-2 aria-invalid:border-error-text",
  inputCode: "font-mono text-xl tracking-[0.2em]",
  inputWithReveal: "pr-14",
  reveal:
    "absolute top-0 right-0 inline-flex size-13 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-fg",
  hint: "text-sm text-fg-muted",
  error:
    "flex items-start gap-[6px] text-sm font-medium text-error-text [&>svg]:mt-0.5 [&>svg]:shrink-0",
} as const;

export const cardClass = "rounded-lg border border-line bg-surface p-6";

export const cardSectionClass =
  "flex flex-col items-start gap-4 [&>form]:self-stretch [&>.stepup]:self-stretch";

export type NoticeTone = "success" | "error" | "info" | "warning";

const noticeTones: Record<NoticeTone, string> = {
  success: "bg-status-confirmed-bg text-status-confirmed-fg",
  error: "bg-status-failed-bg text-status-failed-fg",
  info: "bg-status-unknown-bg text-status-unknown-fg",
  warning: "bg-status-pending-bg text-status-pending-fg",
};

export function noticeClass(tone: NoticeTone): string {
  return `flex items-start gap-2 self-stretch rounded-md border border-transparent px-4 py-3 forced-colors:border-[CanvasText] ${noticeTones[tone]}`;
}

export const stackClass = {
  sm: "flex flex-col gap-2",
  md: "flex flex-col gap-4",
  lg: "flex flex-col gap-6",
} as const;

export const actionsClass = "flex flex-wrap gap-2";

export const tileClass =
  "flex flex-col gap-1 rounded-lg border border-line bg-surface p-6 text-fg no-underline transition-[border-color] duration-fast ease-kg hover:border-line-strong";

export const splashClass =
  "flex min-h-[40vh] flex-col items-center justify-center gap-4 text-fg-muted";
