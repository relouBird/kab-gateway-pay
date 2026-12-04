import { Button } from "@kgpay/ui";
import {
  customerFileBackdropClass,
  customerFilePreviewClass,
} from "../../styles/classes";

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
  return (
    <div className={customerFileBackdropClass}>
      <section
        aria-labelledby="customer-document-title"
        aria-modal="true"
        className={customerFilePreviewClass}
        role="dialog"
      >
        <header className="flex min-w-0 items-center justify-between gap-3">
          <h2
            className="m-0 overflow-hidden text-ellipsis"
            id="customer-document-title"
          >
            {fileName}
          </h2>
          <Button onClick={onClose} variant="secondary">
            {closeLabel}
          </Button>
        </header>
        {objectUrl ? (
          mimeType.startsWith("image/") ? (
            <img
              alt={title}
              className="h-full w-full min-h-0 border-0 object-contain"
              src={objectUrl}
            />
          ) : (
            <iframe
              className="h-full w-full min-h-0 border-0"
              sandbox="allow-same-origin"
              src={objectUrl}
              title={title}
            />
          )
        ) : (
          <p role="status">{loading}</p>
        )}
      </section>
    </div>
  );
}
