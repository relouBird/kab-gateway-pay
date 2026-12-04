import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CustomerFileDocumentPreview } from "../components/customer-file/CustomerFileDocumentPreview";
import { labelFor } from "../components/customer-file/labels";
import { Button } from "@kgpay/ui";
import { buttonClass } from "@kgpay/ui/styles/recipes";
import { customerService } from "../services/customerService";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";
import {
  customerFileGridClass,
  customerFilePanelClass,
} from "../components/customer-file/customerFileClasses";

const customerFileDocumentClass =
  "flex min-w-0 flex-wrap items-start justify-between gap-3 rounded-lg border border-line p-4 [&_p]:my-1 [&_p]:text-fg-muted [&_p]:[overflow-wrap:anywhere]";

const customerFileFilePickerClass =
  "relative cursor-pointer overflow-hidden focus-within:outline-3 focus-within:outline-focus focus-within:outline-offset-2 [&>input]:absolute [&>input]:size-px [&>input]:opacity-0";

const customerFileHeadingClass =
  "mb-3 font-display text-lg leading-[1.35] font-medium";

const customerFileSubheadingClass = "mb-2 text-[17px] font-medium";

export function CustomerFileDocumentsPage() {
  const { t, i18n } = useTranslation();
  const {
    file,
    catalog,
    allowedItems,
    reload,
    reportError,
    showError,
    clearError,
    setNotice,
    setFilePickerOpen,
  } = useCustomerFileContext();
  const [pending, setPending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [preview, setPreview] = useState<{
    documentId: string;
    filename: string;
    mimeType: string;
  } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const deleteTimer = useRef<number | null>(null);

  useEffect(() => () => setFilePickerOpen(false), [setFilePickerOpen]);

  useEffect(() => {
    if (!preview) return;
    const controller = new AbortController();
    let active = true;
    let objectUrl: string | null = null;
    void customerService
      .readDocument(preview.documentId, controller.signal)
      .then(({ data }) => {
        if (active) {
          objectUrl = URL.createObjectURL(data);
          setPreviewUrl(objectUrl);
        }
      })
      .catch((error: unknown) => {
        if (active) reportError(error);
      });
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [preview, reportError]);

  useEffect(
    () => () => {
      if (deleteTimer.current !== null) {
        window.clearTimeout(deleteTimer.current);
      }
    },
    [],
  );

  async function upload(
    requirementCode: string,
    allowedMimeTypes: string[],
    selectedFile: File,
  ) {
    if (
      selectedFile.size < 1 ||
      selectedFile.size > 5 * 1024 * 1024 ||
      !allowedMimeTypes.some((mimeType) => mimeType === selectedFile.type)
    ) {
      showError("file.errors.uploadRefused");
      return;
    }
    setPending(true);
    clearError();
    setNotice(null);
    setUploadProgress(0);
    try {
      await customerService.uploadDocument(
        requirementCode,
        selectedFile,
        setUploadProgress,
      );
      await reload();
      setNotice(t("file.documentUploaded"));
    } catch (error) {
      reportError(error);
    } finally {
      setPending(false);
      setUploadProgress(null);
    }
  }

  function startDocumentDelete(documentId: string) {
    setPendingDelete(documentId);
    if (deleteTimer.current !== null) {
      window.clearTimeout(deleteTimer.current);
    }
    deleteTimer.current = window.setTimeout(() => {
      setPending(true);
      clearError();
      setNotice(null);
      void customerService
        .deleteDocument(documentId)
        .then(reload)
        .catch(reportError)
        .finally(() => {
          setPending(false);
          setPendingDelete(null);
        });
      deleteTimer.current = null;
    }, 2000);
  }

  function cancelDocumentDelete() {
    if (deleteTimer.current !== null) {
      window.clearTimeout(deleteTimer.current);
    }
    deleteTimer.current = null;
    setPendingDelete(null);
  }

  return (
    <section className={customerFilePanelClass}>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-lg leading-snug font-medium">
          {t("file.documentsTitle")}
        </h2>
        <p className="text-sm text-fg-muted">{t("file.syntheticOnly")}</p>
      </div>
      <div className={`${customerFileGridClass} border-t border-line pt-4`}>
        {catalog.documentRequirements.map((requirement) => {
          const document = file.documents.find(
            (item) =>
              item.requirementCode === requirement.code && !item.deletedAt,
          );
          const version = document?.versions.find(
            (item) => item.version === document.currentVersion,
          );
          const editable = allowedItems.has(`DOC:${requirement.code}`);

          return (
            <article
              className={customerFileDocumentClass}
              key={requirement.code}
            >
              <div>
                <h3 className={customerFileSubheadingClass}>
                  {labelFor(requirement.label, i18n.language)}
                </h3>
                <p>
                  {requirement.required
                    ? t("file.required")
                    : t("file.optional")}
                </p>
                {version ? (
                  <p>{version.originalName}</p>
                ) : (
                  <p>{t("file.noDocument")}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {version && document ? (
                  <Button
                    onClick={() =>
                      setPreview({
                        documentId: document.id,
                        filename: version.originalName,
                        mimeType: version.mimeType,
                      })
                    }
                    variant="secondary"
                  >
                    {t("file.preview")}
                  </Button>
                ) : null}
                {editable ? (
                  <label
                    className={`${buttonClass("secondary")} ${customerFileFilePickerClass}`}
                  >
                    {t("file.chooseFile")}
                    <input
                      accept={requirement.allowedMimeTypes.join(",")}
                      disabled={pending}
                      onClick={() => setFilePickerOpen(true)}
                      ref={(input) => {
                        if (!input) return;
                        const cancel = () => setFilePickerOpen(false);
                        input.addEventListener("cancel", cancel);
                        return () =>
                          input.removeEventListener("cancel", cancel);
                      }}
                      onChange={(event) => {
                        setFilePickerOpen(false);
                        const selectedFile = event.currentTarget.files?.[0];
                        if (selectedFile) {
                          void upload(
                            requirement.code,
                            requirement.allowedMimeTypes,
                            selectedFile,
                          );
                        }
                        event.currentTarget.value = "";
                      }}
                      type="file"
                    />
                  </label>
                ) : null}
                {file.status === "BROUILLON" && document ? (
                  pendingDelete === document.id ? (
                    <Button onClick={cancelDocumentDelete} variant="ghost">
                      {t("file.undoDelete")}
                    </Button>
                  ) : (
                    <Button
                      onClick={() => startDocumentDelete(document.id)}
                      variant="danger"
                    >
                      {t("file.removeDocument")}
                    </Button>
                  )
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
      {uploadProgress !== null ? (
        <p aria-live="polite" role="status">
          {t("file.uploading", { percent: uploadProgress })}
        </p>
      ) : null}
      {preview ? (
        <CustomerFileDocumentPreview
          closeLabel={t("file.closePreview")}
          fileName={preview.filename}
          loading={t("common.loading")}
          mimeType={preview.mimeType}
          onClose={() => {
            setPreviewUrl(null);
            setPreview(null);
          }}
          objectUrl={previewUrl}
          title={preview.filename}
        />
      ) : null}
    </section>
  );
}
