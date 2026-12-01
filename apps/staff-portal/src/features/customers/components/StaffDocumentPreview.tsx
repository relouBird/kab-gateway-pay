export function StaffDocumentPreview({
  filename,
  mimeType,
  objectUrl,
  onClose,
  t,
}: {
  filename: string;
  mimeType: string;
  objectUrl: string | null;
  onClose: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className="customer-ops__backdrop">
      <section
        aria-labelledby="staff-document-title"
        aria-modal="true"
        className="customer-ops__preview"
        role="dialog"
      >
        <header>
          <h2 id="staff-document-title">{filename}</h2>
          <button
            className="button button--secondary"
            onClick={onClose}
            type="button"
          >
            {t("customerFiles.closePreview")}
          </button>
        </header>
        {objectUrl ? (
          mimeType.startsWith("image/") ? (
            <img alt={filename} src={objectUrl} />
          ) : (
            <iframe
              sandbox="allow-same-origin"
              src={objectUrl}
              title={filename}
            />
          )
        ) : (
          <p role="status">{t("loading")}</p>
        )}
      </section>
    </div>
  );
}
