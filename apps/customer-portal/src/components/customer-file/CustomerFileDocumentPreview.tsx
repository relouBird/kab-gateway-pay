import { Button } from "../ui/Button";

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
    <div className="customer-file__backdrop">
      <section
        aria-labelledby="customer-document-title"
        aria-modal="true"
        className="customer-file__preview"
        role="dialog"
      >
        <header>
          <h2 id="customer-document-title">{fileName}</h2>
          <Button onClick={onClose} variant="secondary">
            {closeLabel}
          </Button>
        </header>
        {objectUrl ? (
          mimeType.startsWith("image/") ? (
            <img alt={title} src={objectUrl} />
          ) : (
            <iframe sandbox="allow-same-origin" src={objectUrl} title={title} />
          )
        ) : (
          <p role="status">{loading}</p>
        )}
      </section>
    </div>
  );
}
