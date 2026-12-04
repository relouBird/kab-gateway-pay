/* recipes.ts — recettes Tailwind partagées, alignées sur tokens.css / tailwind-theme.css.
 * Aucune couleur brute, aucun `dark:` : tout passe par les rôles sémantiques. */

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const buttonBase =
  "inline-flex min-h-control cursor-pointer items-center justify-center gap-2 rounded-lg border-[1.5px] border-transparent px-6 text-center leading-[1.2] font-semibold transition-[background-color,border-color,filter] duration-fast ease-kg forced-colors:border-[CanvasText] disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[busy=true]:cursor-progress";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:not-disabled:brightness-[0.94]",
  secondary: "border-fg bg-transparent text-fg hover:not-disabled:bg-hover",
  ghost:
    "bg-transparent text-fg underline underline-offset-4 hover:not-disabled:bg-hover",
  danger:
    "bg-danger-solid text-on-danger-solid hover:not-disabled:brightness-[1.12]",
};

export function buttonClass(
  variant: ButtonVariant = "secondary",
  options: { fullWidth?: boolean; dialogAction?: boolean } = {},
): string {
  return [
    buttonBase,
    options.dialogAction ? "min-w-[120px] max-[480px]:w-full" : "min-w-target",
    buttonVariants[variant],
    options.fullWidth ? "w-full" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/* Bouton d'action secondaire dangereux (« Désactiver définitivement ») */
export const dangerOutlineClass =
  "inline-flex min-h-control items-center justify-center rounded-lg border-[1.5px] border-danger bg-transparent px-6 font-semibold text-danger transition-[background-color] duration-fast ease-kg hover:bg-status-failed-bg";

export const fieldClass = {
  root: "flex flex-col gap-1.5",
  label: "font-semibold",
  control: "relative",
  input:
    "w-full min-h-control rounded-md border-[1.5px] border-line-field bg-field px-4 text-fg [font:inherit] transition-[border-color] duration-fast ease-kg forced-colors:border-[CanvasText] focus-visible:border-focus focus-visible:outline-offset-1",
  inputInvalid: "aria-invalid:border-2 aria-invalid:border-danger",
  inputCode: "font-mono text-xl tracking-[0.2em]",
  inputWithReveal: "pr-14",
  reveal:
    "absolute top-0 right-0 inline-flex size-control cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-fg",
  hint: "text-caption text-fg-muted",
  error:
    "flex items-start gap-1.5 text-caption font-medium text-danger [&>svg]:mt-0.5 [&>svg]:shrink-0",
} as const;

/* ───────── Dropdown / Select ─────────
 * Les classes sont indépendantes de la bibliothèque (Radix, Base UI, Headless UI, React Aria).
 * Adapte uniquement l'attribut d'état : data-[highlighted] (Radix/Base UI) ou data-[focus] (Headless UI),
 * data-[state=checked] / data-[selected]. Le trigger doit porter aria-expanded.
 */
export const selectClass = {
  trigger:
    "group flex w-full min-h-control items-center justify-between gap-3 rounded-md border-[1.5px] border-line-field bg-field px-4 text-left text-fg [font:inherit] transition-[border-color] duration-fast ease-kg forced-colors:border-[CanvasText] aria-expanded:border-focus data-[placeholder]:text-fg-muted disabled:cursor-not-allowed disabled:opacity-[0.55]",
  chevron:
    "ml-auto size-5 shrink-0 text-fg-muted transition-transform duration-fast ease-kg group-aria-expanded:rotate-180",
  menu: "z-50 max-h-72 min-w-(--trigger-width) overflow-y-auto rounded-lg border border-line bg-surface-raised p-1 shadow-menu animate-menu-enter forced-colors:border-[CanvasText]",
  group: "py-1",
  groupLabel:
    "px-3 py-2 font-mono text-label uppercase tracking-(--text-label--letter-spacing) text-fg-muted",
  option:
    "flex min-h-target cursor-pointer items-center gap-3 rounded-md px-3 text-fg outline-none data-[highlighted]:bg-hover data-[focus]:bg-hover data-[state=checked]:bg-selected data-[selected]:bg-selected data-[state=checked]:font-semibold data-[selected]:font-semibold data-[disabled]:cursor-not-allowed data-[disabled]:opacity-[0.55]",
  optionCheck: "ml-auto size-4 shrink-0 text-fg",
  separator: "my-1 h-px bg-line",
} as const;

/* ───────── Onglets (Identités / Rôles / Journal…) ───────── */
export const tabClass = {
  list: "flex flex-wrap gap-2 border-b border-line pb-4",
  tab: "inline-flex min-h-target items-center rounded-md border border-line bg-transparent px-4 font-semibold text-fg transition-[background-color,border-color] duration-fast ease-kg hover:bg-hover aria-selected:border-primary aria-selected:bg-primary aria-selected:text-on-primary",
} as const;

/* ───────── Navigation latérale (sidebar toujours verte) ─────────
 * Le conteneur doit porter data-surface="inverse" pour que l'anneau de focus reste jaune. */
export const sidebarClass = {
  root: "flex h-svh flex-col gap-8 bg-sidebar px-4 py-8 text-sidebar-fg",
  item: "flex min-h-12 items-center gap-3.5 rounded-lg px-3 font-medium text-sidebar-fg-muted transition-[background-color] duration-fast ease-kg hover:bg-sidebar-hover aria-[current=page]:bg-sidebar-active aria-[current=page]:text-sidebar-fg aria-[current=page]:shadow-[inset_3px_0_0_var(--sidebar-indicator)]",
  footer: "mt-auto border-t border-sidebar-line pt-4",
} as const;

export const cardClass =
  "rounded-lg border border-line bg-surface p-6 shadow-card";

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

/* ───────── Tableau de bord (page d'accueil) ───────── */

/* Petite légende mono en capitales (« DISPONIBLE », « SUIVI DU PAIEMENT »…) */
export const labelClass = "font-mono text-label uppercase text-fg-muted";

export const amountClass = {
  hero: "font-mono text-[clamp(2.125rem,5vw,3.25rem)] leading-[1.1] font-medium tabular-nums",
  stat: "font-mono text-[1.375rem] leading-[1.35] font-medium tabular-nums whitespace-nowrap",
  panel: "font-mono text-[1.75rem] leading-9 font-medium tabular-nums",
  cell: "font-mono tabular-nums whitespace-nowrap",
} as const;

export const dashboardClass = {
  grid: "grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6 max-[1180px]:grid-cols-1",
  column: "flex min-w-0 flex-col gap-6",
  sectionHead: "flex items-baseline justify-between gap-4",
} as const;

/* Carte solde : fond vert dans les deux thèmes (surface inversée) */
export const balanceCardClass = {
  root: "relative isolate overflow-hidden rounded-lg bg-sidebar p-8 text-sidebar-fg max-[960px]:p-6",
  art: "pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-[38%] opacity-90 max-[960px]:opacity-50",
  actions: "mt-6 flex flex-wrap gap-3",
} as const;

export const statTileClass =
  "flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-5 shadow-card max-[960px]:flex-row max-[960px]:items-center max-[960px]:justify-between";

/* Teintes d'avatar (opérations, moyens de paiement) */
export type Tint = "yellow" | "ochre" | "sky" | "rose" | "sand" | "blue";
export const tintClass: Record<Tint, string> = {
  yellow: "bg-tint-yellow text-ink",
  ochre: "bg-tint-ochre text-ink",
  sky: "bg-tint-sky text-ink",
  rose: "bg-tint-rose text-ink",
  sand: "bg-tint-sand text-ink",
  blue: "bg-tint-blue text-sand",
};
export const avatarClass =
  "grid size-10 shrink-0 place-items-center rounded-full text-caption font-semibold";

/* Liste des opérations : <ul> de boutons (clavier + lecteurs d'écran), en-têtes purement visuels */
const opsColumns =
  "grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)]";
export const opsClass = {
  card: "overflow-hidden rounded-lg border border-line bg-surface shadow-card",
  head: `grid ${opsColumns} items-center gap-4 px-4 pt-4 pb-3 max-[960px]:hidden`,
  list: "m-0 list-none p-0",
  row: `grid w-full cursor-pointer ${opsColumns} items-center gap-4 border-0 border-t border-line bg-transparent px-4 py-3 text-left text-fg transition-[background-color] duration-fast ease-kg hover:bg-hover aria-pressed:bg-selected max-[960px]:grid-cols-[minmax(0,1fr)_auto] max-[960px]:gap-y-2`,
  status: "max-[960px]:col-span-2",
} as const;

/* Panneau de suivi + frise */
export const trackingPanelClass =
  "sticky top-6 rounded-lg border border-line bg-surface p-6 shadow-card max-[1180px]:static";

export type StepState = "done" | "now" | "todo" | "fail" | "action";
export const timelineClass = {
  list: "my-5 flex flex-col",
  step: "relative flex items-start gap-3.5 pb-5 last:pb-0 not-last:before:absolute not-last:before:top-[30px] not-last:before:bottom-0.5 not-last:before:left-[13px] not-last:before:w-0.5 not-last:before:bg-line",
  point: "grid size-7 shrink-0 place-items-center rounded-full",
  title: "block font-semibold leading-5",
  hint: "text-caption text-fg-muted",
} as const;
export const stepPointClass: Record<StepState, string> = {
  done: "bg-success text-page",
  now: "border-2 border-status-pending-fg bg-status-pending-bg text-status-pending-fg",
  todo: "border-2 border-dashed border-line-strong",
  fail: "bg-danger-solid text-on-danger-solid",
  action: "bg-status-action-bg text-status-action-fg",
};

export const detailsClass = {
  list: "m-0 border-t border-line pt-2",
  row: "flex justify-between gap-4 py-1.5 text-caption",
  term: "text-fg-muted",
  value: "m-0 text-right font-medium",
} as const;

export const hintBoxClass =
  "mt-4 rounded-md bg-hover px-4 py-3 text-caption text-fg-muted";

export const methodRowClass =
  "flex items-center gap-3 border-t border-line py-3 first:border-0";

/* ───────── Carte héro (identité, solde…) et tuiles d'accès ───────── */

/* À utiliser DANS balanceCardClass.root (surface inversée verte) */
export const heroClass = {
  content: "flex max-w-[58%] flex-col items-start gap-4 max-[960px]:max-w-none",
  title:
    "font-display text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.1] font-light tracking-[-0.025em]",
  text: "text-sidebar-fg-muted",
  footer:
    "mt-2 flex flex-wrap items-center gap-x-4 gap-y-3 self-stretch border-t border-sidebar-line pt-5",
} as const;

export const featureTileClass = {
  root: "group flex flex-col gap-3 rounded-lg border border-line bg-surface p-6 text-fg no-underline shadow-card transition-[border-color,transform] duration-fast ease-kg hover:-translate-y-0.5 hover:border-line-strong motion-reduce:transition-[border-color] motion-reduce:hover:translate-y-0",
  head: "flex items-center justify-between",
  icon: "grid size-12 place-items-center rounded-xl border border-sidebar/50 bg-selected text-sidebar",
  arrow:
    "size-5 text-fg-muted transition-transform duration-fast ease-kg group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0",
  title: "font-display text-lg font-medium",
  text: "text-fg-muted",
} as const;

/* Lien d'action dans une carte héro (surface inversée) : texte jaune + flèche qui glisse au survol.
 * Le lien doit porter la classe `group` (incluse dans root). */
export const heroLinkClass = {
  root: "group inline-flex min-h-target items-center gap-2 rounded-md font-semibold text-sidebar-indicator no-underline decoration-2 underline-offset-4 hover:underline",
  arrow:
    "size-5 shrink-0 transition-transform duration-fast ease-kg group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0",
} as const;
