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
    <section className="page grid gap-[var(--space-3)]">
      <PageTitle title={t("media.title")} subtitle={t("media.subtitle")} />
      {error ? (
        <ErrorNotice message={t(error.key)} reference={error.ref} />
      ) : null}
      <ToastNotice message={notice} onDismiss={() => setNotice(null)} />
      {canUpload ? (
        <form
          className="card grid gap-[var(--space-2)]"
          onSubmit={(event) => {
            event.preventDefault();
            if (!file || tooLarge || empty || badType) return;
            setError(null);
            upload.mutate(file);
          }}
        >
          <div className="flex flex-col gap-[6px]">
            <label className="font-semibold" htmlFor={inputId}>
              {t("media.file")}
            </label>
            <input
              id={inputId}
              ref={fileInput}
              className={`h-auto min-h-[var(--control-height)] w-full min-w-0 cursor-pointer rounded-[var(--radius-md)] border bg-[var(--bg)] p-2 text-[color:var(--text)] [font:inherit] file:me-3 file:min-h-12 file:cursor-pointer file:rounded-[var(--radius-md)] file:border file:border-[color:var(--text)] file:bg-[var(--surface)] file:px-4 file:text-[color:var(--text)] file:[font-family:inherit] file:[font-size:inherit] file:font-semibold disabled:cursor-not-allowed disabled:file:cursor-not-allowed ${tooLarge || empty || badType ? "border-2 border-[color:var(--error-text)]" : "border-[color:var(--kg-input-border)]"}`}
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
            <p
              id={`${inputId}-hint`}
              className="text-sm text-[color:var(--text-muted)]"
            >
              {t("media.hint", {
                size: Math.round(PARTNER_MEDIA_MAX_BYTES / 1000),
              })}
            </p>
            {tooLarge || empty || badType ? (
              <p
                id={`${inputId}-error`}
                className="flex items-start gap-[6px] text-sm font-medium text-[color:var(--error-text)]"
                role="alert"
              >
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
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[var(--space-2)] p-0">
            {media.data?.map((asset) => (
              <li
                key={asset.id}
                className="card grid gap-2 [overflow-wrap:anywhere]"
              >
                <img
                  src={partnerMediaUrl(asset.url) ?? ""}
                  alt=""
                  loading="lazy"
                  className="max-h-[140px] w-full bg-[var(--bg)] object-contain"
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
