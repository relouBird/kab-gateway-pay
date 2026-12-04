import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, FileText, Info, Upload } from "lucide-react";
import { CustomerFileDocumentPreview } from "../components/customer-file/CustomerFileDocumentPreview";
import { labelFor } from "../components/customer-file/labels";
import { Button } from "@kgpay/ui";
import { customerService } from "../services/customerService";
import { useCustomerFileContext } from "../components/layout/CustomerFileLayout";

/* Classes locales : uniquement les rôles sémantiques du thème (surface, line, status-*, accent…). */

const panelClass =
  "flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 shadow-card max-[960px]:p-4";

const gridClass =
  "grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-4";

const noticeClass =
  "flex items-start gap-2.5 rounded-md bg-status-unknown-bg px-4 py-3 text-caption text-status-unknown-fg";

const cardBaseClass =
  "flex min-w-0 flex-col gap-4 rounded-xl border bg-surface-raised p-5 transition-[border-color] duration-fast ease-kg";
const cardFilledClass = "border-line hover:border-line-strong";
const cardEmptyClass = "border-dashed border-line-strong";

const chipBaseClass = "grid size-11 shrink-0 place-items-center rounded-lg";
const chipFilledClass = "bg-status-confirmed-bg text-status-confirmed-fg";
const chipEmptyClass = "bg-hover text-fg-muted";

const pillBaseClass =
  "mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-semibold";
const pillRequiredClass = "bg-status-pending-bg text-status-pending-fg";
const pillOptionalClass = "bg-hover text-fg-muted";

const fileLineClass =
  "flex min-h-10 min-w-0 items-center gap-2 rounded-md bg-hover px-3 text-caption text-fg [overflow-wrap:anywhere]";

/* Bouton « Choisir un fichier » : mêmes proportions que le bouton secondaire du design system,
   l'input réel reste dans le label (invisible) pour garder le focus et le clavier natifs. */
const pickerClass =
  "relative inline-flex min-h-control min-w-target cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-lg border-[1.5px] border-fg px-6 text-center font-semibold text-fg " +
  "transition-[background-color] duration-fast ease-kg hover:not-has-disabled:bg-hover " +
  "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus " +
  "has-disabled:cursor-not-allowed has-disabled:opacity-[0.55] " +
  "forced-colors:border-[CanvasText] [&>input]:absolute [&>input]:size-px [&>input]:opacity-0";

const progressWrapClass = "flex flex-col gap-2 rounded-md bg-hover px-4 py-3";
const progressTrackClass = "h-2 overflow-hidden rounded-full bg-line";
const progressBarClass =
  "h-full rounded-full bg-accent transition-[width] duration-base ease-kg";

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
    <section className={panelClass}>
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-xl leading-snug font-medium">
          {t("file.documentsTitle")}
        </h2>
        <p className={noticeClass}>
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t("file.syntheticOnly")}</span>
        </p>
      </div>

      <div className={gridClass}>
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
              className={`${cardBaseClass} ${version ? cardFilledClass : cardEmptyClass}`}
              key={requirement.code}
            >
              <div className="flex justify-between">
                <div className="flex items-start gap-3">
                  <span
                    className={`${chipBaseClass} ${version ? chipFilledClass : chipEmptyClass}`}
                    aria-hidden="true"
                  >
                    <FileText className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="m-0 font-display leading-snug font-medium">
                      {labelFor(requirement.label, i18n.language)}
                    </h3>
                    <span
                      className={`${pillBaseClass} ${requirement.required ? pillRequiredClass : pillOptionalClass}`}
                    >
                      {requirement.required
                        ? t("file.required")
                        : t("file.optional")}
                    </span>
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap items-center gap-2">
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
                      className=""
                    >
                      {t("file.preview")}
                    </Button>
                  ) : null}
                  {editable ? (
                    <label className={pickerClass}>
                      <Upload className="size-4" aria-hidden="true" />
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
              </div>

              <div className={fileLineClass}>
                {version ? (
                  <>
                    <Check
                      className="size-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span className="min-w-0" title={version.originalName}>
                      {version.originalName}
                    </span>
                  </>
                ) : (
                  <span className="text-fg-muted">{t("file.noDocument")}</span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {uploadProgress !== null ? (
        <div aria-live="polite" role="status" className={progressWrapClass}>
          <p className="text-caption font-medium">
            {t("file.uploading", { percent: uploadProgress })}
          </p>
          <div className={progressTrackClass} aria-hidden="true">
            <div
              className={progressBarClass}
              style={{
                width: `${Math.min(100, Math.max(0, uploadProgress))}%`,
              }}
            />
          </div>
        </div>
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
