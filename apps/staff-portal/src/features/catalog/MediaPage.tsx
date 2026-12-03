import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PARTNER_MEDIA_MAX_BYTES,
  PARTNER_MEDIA_MIME_TYPES,
} from "@kgpay/contracts/transport";
import { Button, PageTitle, ToastNotice } from "@kgpay/ui";
import { ErrorNotice } from "../../components/ui/ErrorNotice";
import { correlationId } from "../../services/correlationId";
import {
  hasPartnerPermission,
  partnerMediaUrl,
  partnerService,
} from "../../services/partnerService";
import { catalogErrorKey, formatDate } from "./catalogUtils";
import { EmptyState, QueryBoundary } from "./components/QueryBoundary";
import { catalogKeys, useMedia } from "./queries";

export function MediaPage() {
  const { t, i18n } = useTranslation("catalog");
  const queryClient = useQueryClient();
  const media = useMedia();
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const canUpload = hasPartnerPermission("partner.method.manage");
  const [file, setFile] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{
    key: string;
    ref: string | null;
  } | null>(null);

  const upload = useMutation({
    mutationFn: (selected: File) => partnerService.uploadMedia(selected),
    onSuccess: async () => {
      setFile(null);
      if (fileInput.current) fileInput.current.value = "";
      setNotice(t("media.uploaded"));
      await queryClient.invalidateQueries({ queryKey: catalogKeys.media });
    },
    onError: (caught) =>
      setError({ key: catalogErrorKey(caught), ref: correlationId(caught) }),
  });

  const tooLarge = file !== null && file.size > PARTNER_MEDIA_MAX_BYTES;
  const empty = file !== null && file.size === 0;
  const badType =
    file !== null &&
    !(PARTNER_MEDIA_MIME_TYPES as readonly string[]).includes(file.type);

  return (
    <section className="page catalog-page">
      <PageTitle title={t("media.title")} subtitle={t("media.subtitle")} />
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      {canUpload ? (
        <form
          className="card catalog-create"
          onSubmit={(event) => {
            event.preventDefault();
            if (!file || tooLarge || empty || badType) return;
            setError(null);
            upload.mutate(file);
          }}
        >
          <div
            className={`field${tooLarge || empty || badType ? " field--invalid" : ""}`}
          >
            <label className="field__label" htmlFor={inputId}>
              {t("media.file")}
            </label>
            <input
              id={inputId}
              ref={fileInput}
              className="field__input catalog-media-file"
              type="file"
              accept={PARTNER_MEDIA_MIME_TYPES.join(",")}
              disabled={upload.isPending}
              aria-invalid={tooLarge || empty || badType}
              aria-describedby={`${inputId}-hint${tooLarge || empty || badType ? ` ${inputId}-error` : ""}`}
              onChange={(event) => {
                setError(null);
                setNotice(null);
                setFile(event.target.files?.[0] ?? null);
              }}
            />
            <p id={`${inputId}-hint`} className="field__hint">
              {t("media.hint", {
                size: Math.round(PARTNER_MEDIA_MAX_BYTES / 1000),
              })}
            </p>
            {tooLarge || empty || badType ? (
              <p id={`${inputId}-error`} className="field__error" role="alert">
                {t(
                  tooLarge
                    ? "media.tooLarge"
                    : empty
                      ? "media.emptyFile"
                      : "media.badType",
                )}
              </p>
            ) : null}
          </div>
          <Button
            variant="primary"
            type="submit"
            loading={upload.isPending}
            disabled={!file || tooLarge || empty || badType}
          >
            {t("media.upload")}
          </Button>
        </form>
      ) : null}
      <QueryBoundary query={media}>
        {media.data && media.data.length === 0 ? (
          <EmptyState message={t("media.empty")} />
        ) : (
          <ul className="catalog-grid">
            {media.data?.map((asset) => (
              <li key={asset.id} className="card catalog-media">
                <img
                  src={partnerMediaUrl(asset.url) ?? ""}
                  alt=""
                  loading="lazy"
                />
                <code>{asset.id}</code>
                <small>
                  {asset.mimeType} ·{" "}
                  {Math.max(1, Math.round(asset.sizeBytes / 1000))} ko ·{" "}
                  {formatDate(asset.createdAt, i18n.language)}
                </small>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </section>
  );
}
