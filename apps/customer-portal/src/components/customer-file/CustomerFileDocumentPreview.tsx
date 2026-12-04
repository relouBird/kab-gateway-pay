import { Button } from "@kgpay/ui";
import { FileText } from "lucide-react";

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm sm:p-6">
      <section
        aria-labelledby="customer-document-title"
        aria-modal="true"
        className="flex h-full max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-2xl"
        role="dialog"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 border border-accent/50 text-accent">
              <FileText className="h-4 w-4" />
            </span>

            <div className="min-w-0">
              <h2
                className="m-0 truncate text-sm font-semibold text-fg sm:text-base"
                id="customer-document-title"
              >
                {fileName}
              </h2>

              <p className="m-0 truncate text-xs text-fg-muted">{title}</p>
            </div>
          </div>

          <Button onClick={onClose} variant="secondary">
            {closeLabel}
          </Button>
        </header>

        <div className="relative min-h-0 flex-1 bg-surface-sunken p-3 sm:p-4">
          {objectUrl ? (
            isImage ? (
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-surface">
                <img
                  alt={title}
                  className="h-full w-full object-contain"
                  src={objectUrl}
                />
              </div>
            ) : (
              <iframe
                className="h-full w-full rounded-xl border border-line bg-surface"
                sandbox="allow-same-origin"
                src={objectUrl}
                title={title}
              />
            )
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface">
              <div className="flex flex-col items-center gap-3 text-center">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent" />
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
