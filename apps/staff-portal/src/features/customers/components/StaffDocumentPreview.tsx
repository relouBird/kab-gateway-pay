import { buttonClass } from "@kgpay/ui/styles/recipes";
import {
  opsBackdropClass,
  opsPreviewClass,
  opsPreviewFrameClass,
  opsPreviewHeaderClass,
  opsPreviewTitleClass,
} from "../customerFileUtils";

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
    <div className={opsBackdropClass}>
      <section
        aria-labelledby="staff-document-title"
        aria-modal="true"
        className={opsPreviewClass}
        role="dialog"
      >
        <header className={opsPreviewHeaderClass}>
          <h2 className={opsPreviewTitleClass} id="staff-document-title">
            {filename}
          </h2>
          <button
            className={buttonClass("secondary")}
            onClick={onClose}
            type="button"
          >
            {t("customerFiles.closePreview")}
          </button>
        </header>
        {objectUrl ? (
          mimeType.startsWith("image/") ? (
            <img
              alt={filename}
              className={opsPreviewFrameClass}
              src={objectUrl}
            />
          ) : (
            <iframe
              className={opsPreviewFrameClass}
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
