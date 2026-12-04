import { useEffect, useRef } from "react";
import { FileImage, FileText, X } from "lucide-react";

/* Classes locales : rôles sémantiques uniquement (scrim, surface-raised, surface-sunken, line, accent…). */

const overlayClass =
  "fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm animate-confirmation-fade sm:p-6";

const dialogClass =
  "flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-menu animate-confirmation-enter";

const headerClass =
  "flex shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 sm:px-6 sm:py-4";

const chipClass =
  "grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-selected text-fg";

const mimeClass =
  "inline-flex shrink-0 items-center rounded-full bg-hover px-2.5 py-0.5 font-mono text-label uppercase text-fg-muted";

const closeButtonClass =
  "inline-flex min-h-target shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border-[1.5px] border-line-strong bg-transparent px-3 font-semibold text-fg " +
  "transition-[background-color,border-color] duration-fast ease-kg hover:bg-hover hover:border-fg sm:px-4";

const stageClass = "relative min-h-0 flex-1 bg-surface-sunken p-3 sm:p-5";

const frameClass =
  "h-full w-full overflow-hidden rounded-xl border border-line bg-surface";

const loadingClass =
  "flex h-full w-full items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface";

const spinnerClass =
  "size-9 animate-kg-spin rounded-full border-[3px] border-line border-t-accent";

export function CustomerFileDocumentPreview({
  fileName,
  mimeType,
  objectUrl,
  onClose,
  title,
  loading,
  closeLabel,
}: {
  fileName: string;
  mimeType: string;
  objectUrl: string | null;
  onClose: () => void;
  title: string;
  loading: string;
  closeLabel: string;
}) {
  const isImage = mimeType.startsWith("image/");
  const closeRef = useRef<HTMLButtonElement>(null);
  const FileIcon = isImage ? FileImage : FileText;
  const shortType = mimeType.split("/")[1] ?? mimeType;

  // Boîte de dialogue modale : focus initial sur « Fermer », Échap pour quitter,
  // pas de défilement de la page derrière.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className={overlayClass}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="customer-document-title"
        aria-modal="true"
        className={dialogClass}
        role="dialog"
      >
        <header className={headerClass}>
          <div className="flex min-w-0 items-center gap-3">
            <span className={chipClass} aria-hidden="true">
              <FileIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <h2
                className="m-0 truncate font-display text-base leading-snug font-medium text-fg sm:text-lg"
                id="customer-document-title"
              >
                {fileName}
              </h2>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <span className={mimeClass}>{shortType}</span>
                <p className="m-0 truncate text-caption text-fg-muted">
                  {title}
                </p>
              </div>
            </div>
          </div>

          <button
            className={closeButtonClass}
            onClick={onClose}
            ref={closeRef}
            type="button"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="max-sm:sr-only">{closeLabel}</span>
          </button>
        </header>

        <div className={stageClass}>
          {objectUrl ? (
            isImage ? (
              <div className={`${frameClass} flex items-center justify-center`}>
                <img
                  alt={title}
                  className="h-full w-full object-contain"
                  src={objectUrl}
                />
              </div>
            ) : (
              <iframe
                className={frameClass}
                sandbox="allow-same-origin"
                src={objectUrl}
                title={title}
              />
            )
          ) : (
            <div className={loadingClass} role="status" aria-live="polite">
              <div className="flex flex-col items-center gap-3 text-center">
                <span className={spinnerClass} aria-hidden="true" />
                <p className="m-0 text-sm font-medium text-fg-muted">
                  {loading}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
