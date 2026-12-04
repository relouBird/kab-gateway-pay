import { cardClass } from "@kgpay/ui/styles/recipes";

const forcedBorder = "forced-colors:border-[CanvasText]";
const control = `min-w-0 rounded-md border border-input-line bg-page px-3 py-0 text-fg [font-family:inherit] [line-height:inherit] ${forcedBorder}`;
const buttonBase = `inline-flex items-center justify-center gap-2 border text-center font-semibold [font-family:inherit] [line-height:inherit] ${forcedBorder}`;

export const adminClasses = {
  page: "mx-auto w-[min(100%,1440px)] p-[clamp(20px,4vw,40px)] max-[720px]:px-3 max-[720px]:py-5",
  pageHeading: "mb-3 flex flex-wrap items-center justify-between gap-4",
  muted: "text-fg-muted",
  mutedBelowHeading: "mb-6 text-fg-muted",
  mono: "font-mono text-[0.8rem] [overflow-wrap:anywhere]",
  empty: "p-8 text-center text-fg-muted",
  filters:
    "grid grid-cols-[minmax(200px,1fr)_minmax(160px,240px)_auto] items-end gap-3 max-[720px]:grid-cols-1",
  tabs: "mb-6 flex flex-wrap gap-2 border-b border-line pb-3",
  tab: "min-h-12 rounded-md border border-line bg-transparent px-3.5 py-2 font-semibold text-fg [font-family:inherit] [font-size:inherit] aria-[current=page]:border-kg-green-900 aria-[current=page]:bg-kg-green-900 aria-[current=page]:text-kg-sand-50",
  fieldInput: `${control} min-h-13 w-full [font-size:inherit]`,
  inlineSelect: `${control} mt-2 min-h-10 w-auto max-w-[220px] text-sm`,
  primaryButton: `${buttonBase} min-h-12 rounded-lg bg-kg-sand-yellow px-4 py-2 text-kg-ink [font-size:inherit] border-kg-sand-yellow`,
  secondaryButton: `${buttonBase} min-h-12 rounded-lg bg-transparent px-4 py-2 text-fg [font-size:inherit] border-line-strong hover:bg-line`,
  dangerButton: `${buttonBase} min-h-12 rounded-lg bg-transparent px-4 py-2 text-status-failed-fg [font-size:inherit] border-status-failed-fg`,
  smallButton: `${buttonBase} min-h-12 rounded-md bg-transparent px-2.5 py-1.5 text-sm text-fg border-line-strong hover:bg-line`,
  dangerSmallButton: `${buttonBase} min-h-12 rounded-md bg-transparent px-2.5 py-1.5 text-sm text-status-failed-fg border-status-failed-fg hover:bg-line`,

  iconButton:
    "inline-flex min-h-12 w-12 items-center justify-center rounded-full border-0 bg-transparent text-xl [color:inherit]",
  actions: "flex flex-wrap items-center gap-2",
  roleTags: "flex max-w-[280px] flex-wrap items-center gap-2",
  roleTag:
    "inline-flex items-center gap-1 rounded-full border border-line py-[3px] pr-1.5 pl-2.5 text-[0.8rem] [overflow-wrap:anywhere]",
  inlineForm: "mt-2 flex flex-wrap items-center gap-2",
  pagination: "my-2 flex flex-wrap items-center justify-center gap-2",
  status:
    "inline-flex min-h-7 items-center rounded-full px-2.5 py-[3px] text-sm font-bold whitespace-nowrap forced-colors:border forced-colors:border-[CanvasText]",
  tableScroll:
    "max-w-full overflow-auto rounded-lg border border-line bg-surface max-[720px]:-mx-1",
  table: "w-full border-collapse text-left",
  th: "border-b border-line p-3 align-top text-sm whitespace-nowrap text-fg-muted",
  td: "border-b border-line p-3 align-top",
  tdSmall: "mt-1 block [overflow-wrap:anywhere]",
  tiles: "grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-4",
  tileCard: `${cardClass} grid content-start gap-4 [overflow-wrap:anywhere] ${forcedBorder}`,
  tileList: "pl-5",
  sessionMeta:
    "m-0 grid grid-cols-[minmax(110px,1fr)_minmax(0,2fr)] gap-x-4 gap-y-2",
  sessionMetaTerm: "text-fg-muted",
  sessionMetaValue: "m-0",
  modalBackdrop:
    "fixed inset-0 z-20 grid place-items-center overflow-auto bg-[rgba(20,26,23,0.64)] p-4",
  modal: `${cardClass} w-[min(100%,560px)] max-h-[min(90vh,800px)] overflow-auto shadow-[0_16px_48px_rgba(0,0,0,0.2)] ${forcedBorder}`,
  modalHeading: "mb-4 flex items-start justify-between gap-4",
  fieldset: "grid gap-2 rounded-md border border-line p-3",
  legend: "px-1.5 font-semibold",
  checkOption: "flex min-h-12 items-center gap-2 [overflow-wrap:anywhere]",
  checkInput: "w-5 min-h-5 accent-primary",
} as const;
