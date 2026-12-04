export const spinnerClass =
  "inline-block size-[18px] animate-spin rounded-full border-[2.5px] border-current border-r-transparent [animation-duration:0.8s]";

export const spinnerLargeClass =
  "inline-block size-8 animate-spin rounded-full border-[2.5px] border-current border-r-transparent [animation-duration:0.8s]";

export const customerFileStateClass =
  "min-w-0 rounded-lg border border-line bg-surface p-5 max-[480px]:p-4";

export const customerFilePanelClass = `${customerFileStateClass} [&>p]:leading-[1.6] [&>p]:text-fg-muted`;

export const customerFileHeadingClass =
  "mb-3 font-display text-lg leading-[1.35] font-medium";

export const customerFileSubheadingClass = "mb-2 text-[17px] font-medium";

export const customerFileTabsClass =
  "flex flex-wrap items-center gap-2 max-[480px]:grid max-[480px]:grid-cols-2";

export const customerFileLinkClass =
  "inline-flex min-h-12 items-center rounded-md border border-line px-4 font-semibold text-fg no-underline aria-[current=page]:border-kg-green-900 aria-[current=page]:bg-kg-green-900 aria-[current=page]:text-kg-sand-50 forced-colors:aria-[current=page]:border-[CanvasText]";

export const customerFileTabClass = `${customerFileLinkClass} max-[480px]:justify-center max-[480px]:px-2`;

export const customerFileGridClass =
  "my-4 grid grid-cols-2 gap-3 max-[840px]:grid-cols-1";

export const customerFileCheckClass =
  "flex min-h-12 items-center gap-2.5 [&_input]:size-5 [&_input]:accent-kg-green-900";

export const customerFileDocumentClass =
  "flex min-w-0 flex-wrap items-start justify-between gap-3 rounded-lg border border-line p-4 [&_p]:my-1 [&_p]:text-fg-muted [&_p]:[overflow-wrap:anywhere]";

export const customerFileFilePickerClass =
  "relative cursor-pointer overflow-hidden focus-within:outline-3 focus-within:outline-focus focus-within:outline-offset-2 [&>input]:absolute [&>input]:size-px [&>input]:opacity-0";

export const customerFileCalloutClass =
  "my-5 rounded-lg border border-line border-s-4 border-s-kg-ochre bg-[color-mix(in_srgb,var(--text)_5%,var(--surface))] px-5 py-4 text-fg";

export const customerFileSubmitClass =
  "flex flex-wrap items-center justify-between gap-x-5 gap-y-3 [&>p]:m-0 [&>p]:text-fg-muted";

export const customerFileTimelineListClass = "m-0 grid gap-0 py-0 pl-6";

export const customerFileTimelineItemClass =
  "border-l border-line-strong pb-5 pl-3 marker:text-kg-ochre";

export const customerFileTimeClass = "mt-1.5 block text-sm text-fg-muted";

export const customerFileBackdropClass =
  "fixed inset-0 z-20 grid place-items-center bg-[rgb(20_26_23/0.7)] p-4";

export const customerFileFieldClass = "flex flex-col gap-1";

export const customerFileFieldLabelClass = "text-sm font-semibold";

export const customerFileFieldInputClass =
  "w-full min-h-12 rounded-md border-[1.5px] border-input-line bg-page px-3 text-[15px] text-fg [font:inherit] transition-[border-color] duration-fast ease-kg focus-visible:border-focus focus-visible:outline-offset-1 aria-invalid:border-2 aria-invalid:border-error-text";

export const customerFilePreviewClass =
  "grid h-[min(90svh,900px)] w-[min(100%,1000px)] grid-rows-[auto_minmax(0,1fr)] gap-3 rounded-lg bg-surface p-4";

export const sessionListClass = "m-0 flex list-none flex-col gap-4 p-0";

export const sessionHeadClass =
  "flex flex-wrap items-center justify-between gap-2";

export const sessionDeviceClass =
  "flex min-w-0 items-center gap-2 font-semibold [overflow-wrap:anywhere] [&>svg]:shrink-0";

export const sessionMetaClass =
  "m-0 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-x-6 gap-y-2";

export const stepUpClass =
  "rounded-md border border-dashed border-line-strong p-4";

export const stepUpTitleClass = "flex items-center gap-2 font-semibold";

export const formFooterClass = "text-center text-fg-muted";
