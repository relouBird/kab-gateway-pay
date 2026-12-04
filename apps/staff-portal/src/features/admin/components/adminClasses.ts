import { cardClass } from "@kgpay/ui/styles/recipes";

export const forcedBorderClass = "forced-colors:border-[CanvasText]";

export const controlClass = `min-w-0 rounded-md border border-input-line bg-page px-3 py-0 text-fg [font-family:inherit] [line-height:inherit] ${forcedBorderClass}`;

export const buttonBaseClass = `inline-flex items-center justify-center gap-2 border text-center font-semibold [font-family:inherit] [line-height:inherit] ${forcedBorderClass}`;

export const pageClass =
  "mx-auto w-[min(100%,1440px)] p-[clamp(20px,4vw,40px)] max-[720px]:px-3 max-[720px]:py-5";

export const pageHeadingClass =
  "mb-3 flex flex-wrap items-center justify-between gap-4";

export const mutedClass = "text-fg-muted";

export const monoClass = "font-mono text-[0.8rem] [overflow-wrap:anywhere]";

export const emptyClass = "p-8 text-center text-fg-muted";

export const fieldInputClass = `${controlClass} min-h-13 w-full [font-size:inherit]`;

export const primaryButtonClass = `${buttonBaseClass} min-h-12 rounded-lg bg-kg-sand-yellow px-4 py-2 text-kg-ink [font-size:inherit] border-kg-sand-yellow`;

export const secondaryButtonClass = `${buttonBaseClass} min-h-12 rounded-lg bg-transparent px-4 py-2 text-fg [font-size:inherit] border-line-strong hover:bg-line`;

export const iconButtonClass =
  "inline-flex min-h-12 w-12 items-center justify-center rounded-full border-0 bg-transparent text-xl [color:inherit]";

export const actionsClass = "flex flex-wrap items-center gap-2";

export const statusPillClass =
  "inline-flex min-h-7 items-center rounded-full px-2.5 py-[3px] text-sm font-bold whitespace-nowrap forced-colors:border forced-colors:border-[CanvasText]";

export const tableScrollClass =
  "max-w-full overflow-auto rounded-lg border border-line bg-surface max-[720px]:-mx-1";

export const tableClass = "w-full border-collapse text-left";

export const thClass =
  "border-b border-line p-3 align-top text-sm whitespace-nowrap text-fg-muted";

export const tdClass = "border-b border-line p-3 align-top";

export const tilesClass =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-4";

export const tileCardClass = `${cardClass} grid content-start gap-4 [overflow-wrap:anywhere] ${forcedBorderClass}`;

export const modalBackdropClass =
  "fixed inset-0 z-20 grid place-items-center overflow-auto bg-[rgba(20,26,23,0.64)] p-4";

export const modalClass = `${cardClass} w-[min(100%,560px)] max-h-[min(90vh,800px)] overflow-auto shadow-[0_16px_48px_rgba(0,0,0,0.2)] ${forcedBorderClass}`;

export const modalHeadingClass = "mb-4 flex items-start justify-between gap-4";
