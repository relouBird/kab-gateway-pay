import { useTranslation } from "react-i18next";

export function LoadingState() {
  const { t } = useTranslation();
  return (
    <div
      className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-fg-muted"
      role="status"
    >
      <span
        className="size-9 animate-kg-spin rounded-full border-[3px] border-current border-r-transparent"
        aria-hidden="true"
      />
      <p>{t("common.loading")}</p>
    </div>
  );
}
