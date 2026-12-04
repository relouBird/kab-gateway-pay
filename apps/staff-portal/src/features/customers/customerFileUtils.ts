import { toApiError } from "@kgpay/common";
import type { CustomerFileStatus } from "@kgpay/contracts/transport";

export const FILE_STATUSES: CustomerFileStatus[] = [
  "BROUILLON",
  "SOUMIS",
  "A_VERIFIER",
  "INCOMPLET",
  "VALIDE",
  "REJETE",
  "SUSPENDU",
  "CLOTURE",
];

export type StepUpOperation = {
  challengeId: string;
  complete: (proof: string) => Promise<void>;
};

export function errorText(error: unknown, t: (key: string) => string): string {
  const apiError = toApiError(error);
  if (apiError.kind === "http") {
    if (apiError.status === 409) return t("customerFiles.errors.conflict");
    if (apiError.status === 403) return t("customerFiles.errors.forbidden");
    if (apiError.status === 400) return t("customerFiles.errors.invalid");
  }
  return t("customerFiles.errors.generic");
}

export function labelFor(
  labels: { fr: string; en: string },
  language: string,
): string {
  return language.startsWith("fr") ? labels.fr : labels.en;
}

export type BadgeTone =
  "confirmed" | "pending" | "required" | "failed" | "action";

export function statusTone(status: CustomerFileStatus): BadgeTone {
  if (status === "VALIDE") return "confirmed";
  if (status === "REJETE" || status === "CLOTURE") return "failed";
  if (status === "SUSPENDU") return "action";
  if (status === "INCOMPLET") return "required";
  return "pending";
}

const badgeToneClasses: Record<BadgeTone, string> = {
  confirmed: "bg-status-confirmed-bg text-status-confirmed-fg",
  pending: "bg-status-pending-bg text-status-pending-fg",
  required: "bg-status-pending-bg text-status-pending-fg",
  failed: "bg-status-failed-bg text-status-failed-fg",
  action: "bg-status-action-bg text-status-action-fg",
};

export function statusBadgeClass(tone: BadgeTone): string {
  return `inline-flex min-h-[34px] items-center rounded-full px-3 py-1 font-semibold whitespace-nowrap forced-colors:border forced-colors:border-[CanvasText] ${badgeToneClasses[tone]}`;
}

const pageMotion =
  "motion-reduce:[&_*]:!scroll-auto motion-reduce:[&_*]:!transition-none";

export const opsPageClass = `mx-auto grid w-[min(100%,1440px)] gap-5 p-[clamp(20px,4vw,40px)] max-[720px]:px-3 max-[720px]:py-5 ${pageMotion}`;

export const opsTabsClass = "flex flex-wrap gap-2";

export const opsTabLinkClass =
  "inline-flex min-h-12 items-center rounded-md border border-line px-4 text-fg no-underline aria-[current=page]:bg-kg-green-900 aria-[current=page]:text-kg-sand-50 aria-[current=page]:forced-colors:border-[CanvasText]";

export const opsFiltersClass =
  "grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-3 rounded-lg border border-line bg-surface p-5 max-[840px]:grid-cols-2 max-[520px]:grid-cols-1";

export const opsCardClass =
  "min-w-0 rounded-lg border border-line bg-surface p-6 max-[520px]:p-4";

export const opsPanelClass = `${opsCardClass} grid gap-4`;

export const opsTableWrapClass =
  "overflow-x-auto rounded-lg border border-line bg-surface";

export const opsTableClass = "w-full border-collapse";

export const opsTableCellClass =
  "border-b border-line px-4 py-3.5 text-left align-middle";

export const opsTableHeadClass = `${opsTableCellClass} text-sm text-fg-muted`;

export const opsTableFirstCellClass = "min-w-60";

export const opsTableFirstCellContentClass = "block wrap-anywhere";

export const opsSecondaryClass = "text-fg-muted";

export const monoCodeClass =
  "font-mono text-[13px] leading-[1.5] wrap-anywhere";

export const opsTextareaClass =
  "w-full min-h-30 resize-y rounded-md border-[1.5px] border-input-line bg-page px-4 py-3 text-fg [font:inherit] transition-[border-color] duration-fast ease-kg forced-colors:border-[CanvasText] focus-visible:border-focus focus-visible:outline-offset-1";

export const opsAssignmentClass = (mine: boolean): string =>
  [
    "flex items-center justify-between gap-5 rounded-md border border-line border-s-4 p-4 max-[520px]:flex-col max-[520px]:items-stretch forced-colors:border forced-colors:border-[CanvasText]",
    mine
      ? "border-s-status-confirmed-fg bg-status-confirmed-bg"
      : "border-s-status-pending-fg bg-status-pending-bg",
  ].join(" ");

export const opsAssignmentIconClass = (mine: boolean): string =>
  `mt-[3px] shrink-0 ${mine ? "text-status-confirmed-fg" : "text-status-pending-fg"}`;

export const opsAssignmentLabelClass =
  "text-sm font-bold tracking-[0.06em] text-fg-muted uppercase";

export const opsFactsClass =
  "m-0 grid grid-cols-2 gap-x-6 gap-y-3 max-[840px]:grid-cols-1";

export const opsFactClass = "min-w-0";

export const opsFactLabelClass = "text-sm text-fg-muted";

export const opsFactValueClass = "mt-1 wrap-anywhere";

export const opsProfileClass = "grid gap-3 border-t border-line pt-4";

export const opsDocumentClass = "rounded-md border border-line p-4";

export const opsVersionClass =
  "flex flex-wrap items-center justify-between gap-3 border-t border-line py-2.5";

export const opsNoteClass = "rounded-md border border-line p-4";

export const opsNoteTextClass = "mt-0 whitespace-pre-wrap wrap-anywhere";

export const opsChoicesClass =
  "grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-line p-4 max-[840px]:grid-cols-1";

export const opsChoiceLegendClass = "px-2 font-semibold";

export const opsChoiceLabelClass = "flex min-h-12 items-center gap-2.5";

export const checkboxClass = "size-5 accent-kg-green-900";

export const opsRejectClass = "mt-4 grid max-w-[720px] gap-4";

export const opsTimelineClass = "m-0 grid gap-0 pl-6";

export const opsTimelineItemClass =
  "border-l border-line-strong pt-0 pr-0 pb-5 pl-3";

export const opsTimeClass = "mt-1 block text-sm text-fg-muted";

export const opsTimelineTextClass = "whitespace-pre-wrap wrap-anywhere";

export const catalogToolbarClass =
  "flex items-end gap-4 max-[520px]:flex-col max-[520px]:items-stretch";

export const catalogVersionStateClass = "mt-0 mb-3 text-fg-muted";

export const catalogVersionListClass =
  "grid gap-4 rounded-lg border border-line bg-surface p-5";

export const catalogVersionHeadingClass =
  "flex flex-wrap items-center justify-between gap-3 max-[520px]:flex-col max-[520px]:items-stretch";

export const catalogVersionTitleClass =
  "m-0 font-display text-[22px] leading-[1.2] font-medium";

export const catalogVersionListItemsClass = "m-0 grid list-none gap-2.5 p-0";

export const catalogVersionCardClass =
  "flex w-full min-h-19 flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-page px-4 py-3.5 text-left text-fg [font:inherit] cursor-pointer transition-[border-color,box-shadow] duration-fast ease-kg hover:not-disabled:border-kg-green-900 focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-[0.65] max-[520px]:flex-col max-[520px]:items-start forced-colors:border forced-colors:border-[CanvasText]";

export const catalogVersionMainClass = "grid gap-1";

export const catalogVersionMetaClass = "text-sm text-fg-muted";

export const catalogVersionOpenClass = "font-bold text-kg-green-900";

export const catalogSurfaceClass =
  "rounded-md border border-line bg-surface p-4";

export const catalogBuilderClass = "grid gap-4";

export const catalogUnsavedClass =
  "m-0 border-l-4 border-l-kg-ochre bg-status-pending-bg px-4 py-3 text-status-pending-fg";

export const catalogSectionClass =
  "grid min-w-0 gap-3.5 rounded-lg border border-line bg-surface p-5 max-[520px]:p-4";

export const catalogHeadingClass =
  "flex items-center justify-between gap-4 max-[520px]:flex-col max-[520px]:items-stretch";

export const catalogHeadingTitleClass = "m-0 text-[18px]";

export const catalogHeadingTextClass =
  "mt-1.5 mb-0 text-sm leading-[1.45] text-fg-muted";

export const catalogHelpClass = "m-0 text-sm leading-[1.45] text-fg-muted";

export const catalogRowsClass = "grid gap-3";

export const catalogRowClass =
  "m-0 grid min-w-0 gap-3 rounded-md border border-line p-4";

export const catalogSubsectionClass =
  "m-0 grid min-w-0 gap-3 rounded-md border border-line p-4";

export const catalogLegendClass = "max-w-full px-2 font-semibold wrap-anywhere";

export const catalogRowLegendClass = `${catalogLegendClass} text-base`;

export const catalogSubsectionLegendClass = `${catalogLegendClass} text-sm`;

export const catalogFieldClass = {
  root: "flex min-w-0 flex-col gap-1",
  label: "text-sm font-semibold",
  input:
    "w-full min-h-12 rounded-md border-[1.5px] border-input-line bg-surface px-3 text-[15px] text-fg [font:inherit] transition-[border-color] duration-fast ease-kg focus-visible:border-focus focus-visible:outline-offset-1 multiple:min-h-28 multiple:py-2",
} as const;

export const catalogRowGridClass =
  "grid grid-cols-2 items-start gap-3 max-[520px]:grid-cols-1";

export const catalogCheckClass =
  "flex min-h-12 items-center gap-2.5 font-medium";

export const catalogTranslationsClass =
  "grid grid-cols-2 gap-2.5 max-[520px]:grid-cols-1";

export const catalogTranslationStackClass = "grid gap-3";

export const catalogTranslationTitleClass = "mt-0 mb-2 text-sm";

export const catalogOptionClass =
  "grid grid-cols-[minmax(160px,1fr)_2fr_auto] items-end gap-2.5 border-b border-line py-2.5 max-[840px]:grid-cols-1";

export const catalogChecksClass = "flex flex-wrap gap-x-5 gap-y-2";

export const catalogActionsClass = "flex flex-wrap gap-3";

export const catalogPreviewFieldsClass =
  "grid grid-cols-2 gap-3 max-[520px]:grid-cols-1";

export const catalogPreviewDocumentsClass = "border-t border-line pt-4";

export const catalogPreviewDocumentsTitleClass = "m-0";

export const catalogFilePlaceholderClass =
  "m-0 min-h-12 rounded-md border border-dashed border-line-strong p-3 text-fg-muted";

export const opsBackdropClass =
  "fixed inset-0 z-20 grid place-items-center bg-[rgb(20_26_23/70%)] p-4";

export const opsPreviewClass =
  "grid h-[min(90svh,900px)] w-[min(100%,1000px)] grid-rows-[auto_minmax(0,1fr)] gap-3 rounded-lg bg-surface p-4";

export const opsPreviewHeaderClass =
  "flex min-w-0 items-center justify-between gap-3";

export const opsPreviewTitleClass = "m-0 overflow-hidden text-ellipsis";

export const opsPreviewFrameClass =
  "h-full min-h-0 w-full border-0 object-contain";
