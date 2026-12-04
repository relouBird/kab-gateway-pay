import { useTranslation } from "react-i18next";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { StatusPageLayout } from "../layout/StatusPageLayout";
import { NotFoundPage } from "./NotFoundPage";

/** À brancher en `errorElement`. N'affiche jamais le message technique de l'erreur. */
export function ErrorPage() {
  const { t } = useTranslation("ui");
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }

  return (
    <StatusPageLayout
      state="error"
      eyebrow={t("connection.error.eyebrow")}
      title={t("connection.error.title")}
      message={t("connection.error.message")}
    >
      <div className="status-page__actions">
        <button
          className="btn btn--primary"
          type="button"
          onClick={() => window.location.reload()}
        >
          {t("connection.error.reload")}
        </button>
        <a className="btn" href="/">
          {t("connection.error.home")}
        </a>
      </div>
    </StatusPageLayout>
  );
}
